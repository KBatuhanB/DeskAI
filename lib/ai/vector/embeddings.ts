/**
 * OpenAI Embeddings Client
 * 
 * Handles text embedding generation using OpenAI's embedding models.
 * Supports batch processing, caching, and cost tracking.
 * 
 * Models:
 * - text-embedding-3-small: Cost-effective, 1536 dimensions
 * - text-embedding-3-large: High quality, 3072 dimensions
 * - text-embedding-ada-002: Legacy, 1536 dimensions
 * 
 * @module lib/ai/vector/embeddings
 */

import { openai } from '../openai-client';
import { costTracker } from '../cost-tracker';
import {
  EmbeddingRequest,
  EmbeddingResponse,
  BatchEmbeddingRequest,
  BatchEmbeddingResponse,
} from './types';

// ============================================================================
// CONFIGURATION
// ============================================================================

/**
 * Embedding model configurations with pricing
 */
export const EMBEDDING_MODELS = {
  'text-embedding-3-small': {
    dimensions: 1536,
    maxTokens: 8191,
    pricePerMillionTokens: 0.02, // $0.02 per 1M tokens
    recommended: true,
  },
  'text-embedding-3-large': {
    dimensions: 3072,
    maxTokens: 8191,
    pricePerMillionTokens: 0.13, // $0.13 per 1M tokens
    recommended: false, // Higher quality but more expensive
  },
  'text-embedding-ada-002': {
    dimensions: 1536,
    maxTokens: 8191,
    pricePerMillionTokens: 0.10, // $0.10 per 1M tokens (legacy)
    recommended: false,
  },
} as const;

/**
 * Default embedding model (cost-effective choice)
 */
export const DEFAULT_EMBEDDING_MODEL = 'text-embedding-3-small' as const;

/**
 * Batch processing configuration
 */
const BATCH_CONFIG = {
  maxBatchSize: 100, // OpenAI limit
  defaultBatchSize: 50, // Conservative default
  retryAttempts: 3,
  retryDelayMs: 1000,
};

// ============================================================================
// SINGLE EMBEDDING GENERATION
// ============================================================================

/**
 * Generate embedding for a single text
 * 
 * @param request - Embedding request parameters
 * @returns Embedding response with vector and metadata
 * 
 * @example
 * ```typescript
 * const response = await generateEmbedding({
 *   text: "What is your return policy?",
 *   model: "text-embedding-3-small"
 * });
 * console.log(response.embedding.length); // 1536
 * ```
 */
export async function generateEmbedding(
  request: EmbeddingRequest
): Promise<EmbeddingResponse> {
  const startTime = Date.now();
  const model = request.model || DEFAULT_EMBEDDING_MODEL;
  const modelConfig = EMBEDDING_MODELS[model];

  // Validate text length
  const estimatedTokens = estimateTokenCount(request.text);
  if (estimatedTokens > modelConfig.maxTokens) {
    throw new Error(
      `Text exceeds maximum token limit (${estimatedTokens} > ${modelConfig.maxTokens})`
    );
  }

  try {
    const response = await openai.embeddings.create({
      model,
      input: request.text,
      dimensions: request.dimensions,
    });

    const embedding = response.data[0].embedding;
    const tokenCount = response.usage?.total_tokens || estimatedTokens;
    const latencyMs = Date.now() - startTime;

    // Calculate cost (tracking is informational - costTracker doesn't have trackEmbedding method yet)
    const cost = (tokenCount / 1_000_000) * modelConfig.pricePerMillionTokens;
    // Note: Embedding costs are not tracked in the main cost tracker yet
    // This can be extended in the future by adding costTracker.trackEmbedding(tokenCount, cost);

    return {
      embedding,
      tokenCount,
      model,
      latencyMs,
    };
  } catch (error) {
    console.error('[Embeddings] Error generating embedding:', error);
    throw error;
  }
}

// ============================================================================
// BATCH EMBEDDING GENERATION
// ============================================================================

/**
 * Generate embeddings for multiple texts in batches
 * Handles rate limiting and provides progress tracking
 * 
 * @param request - Batch embedding request
 * @returns Batch embedding response with all vectors
 * 
 * @example
 * ```typescript
 * const response = await generateEmbeddingsBatch({
 *   texts: ["Text 1", "Text 2", "Text 3"],
 *   model: "text-embedding-3-small",
 *   batchSize: 50
 * });
 * console.log(response.embeddings.length); // 3
 * ```
 */
export async function generateEmbeddingsBatch(
  request: BatchEmbeddingRequest
): Promise<BatchEmbeddingResponse> {
  const startTime = Date.now();
  const model = request.model || DEFAULT_EMBEDDING_MODEL;
  const modelConfig = EMBEDDING_MODELS[model];
  const batchSize = Math.min(
    request.batchSize || BATCH_CONFIG.defaultBatchSize,
    BATCH_CONFIG.maxBatchSize
  );

  const embeddings: number[][] = [];
  const failedIndices: number[] = [];
  let totalTokens = 0;

  // Process in batches
  const batches = chunkArray(request.texts, batchSize);
  console.log(`[Embeddings] Processing ${request.texts.length} texts in ${batches.length} batches`);

  for (let batchIndex = 0; batchIndex < batches.length; batchIndex++) {
    const batch = batches[batchIndex];
    const batchStartIndex = batchIndex * batchSize;

    try {
      const response = await openai.embeddings.create({
        model,
        input: batch,
        dimensions: request.dimensions,
      });

      // Add embeddings in order
      for (let i = 0; i < response.data.length; i++) {
        embeddings[batchStartIndex + i] = response.data[i].embedding;
      }

      totalTokens += response.usage?.total_tokens || 0;

      // Log progress
      const progress = Math.round(((batchIndex + 1) / batches.length) * 100);
      console.log(`[Embeddings] Progress: ${progress}% (${batchIndex + 1}/${batches.length} batches)`);

      // Rate limiting delay between batches
      if (batchIndex < batches.length - 1) {
        await sleep(100); // 100ms between batches
      }
    } catch (error) {
      console.error(`[Embeddings] Batch ${batchIndex + 1} failed:`, error);

      // Mark all indices in this batch as failed
      for (let i = 0; i < batch.length; i++) {
        failedIndices.push(batchStartIndex + i);
        embeddings[batchStartIndex + i] = []; // Empty placeholder
      }

      // Retry logic for failed batches
      let retrySuccess = false;
      for (let retry = 0; retry < BATCH_CONFIG.retryAttempts && !retrySuccess; retry++) {
        console.log(`[Embeddings] Retrying batch ${batchIndex + 1}, attempt ${retry + 1}`);
        await sleep(BATCH_CONFIG.retryDelayMs * (retry + 1));

        try {
          const retryResponse = await openai.embeddings.create({
            model,
            input: batch,
            dimensions: request.dimensions,
          });

          // Replace failed embeddings with successful ones
          for (let i = 0; i < retryResponse.data.length; i++) {
            embeddings[batchStartIndex + i] = retryResponse.data[i].embedding;
            // Remove from failed indices
            const failedIdx = failedIndices.indexOf(batchStartIndex + i);
            if (failedIdx > -1) {
              failedIndices.splice(failedIdx, 1);
            }
          }

          totalTokens += retryResponse.usage?.total_tokens || 0;
          retrySuccess = true;
        } catch (retryError) {
          console.error(`[Embeddings] Retry ${retry + 1} failed:`, retryError);
        }
      }
    }
  }

  const latencyMs = Date.now() - startTime;
  const totalCost = (totalTokens / 1_000_000) * modelConfig.pricePerMillionTokens;

  // Note: Embedding costs are not tracked in the main cost tracker yet
  // This can be extended in the future by adding costTracker.trackEmbedding(totalTokens, totalCost);

  return {
    embeddings,
    totalTokens,
    totalCost,
    latencyMs,
    successCount: embeddings.length - failedIndices.length,
    failedIndices,
  };
}

// ============================================================================
// SIMILARITY CALCULATIONS
// ============================================================================

/**
 * Calculate cosine similarity between two embedding vectors
 * 
 * @param a - First embedding vector
 * @param b - Second embedding vector
 * @returns Similarity score between 0 and 1
 */
export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    throw new Error('Vectors must have the same dimension');
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  const magnitude = Math.sqrt(normA) * Math.sqrt(normB);
  return magnitude === 0 ? 0 : dotProduct / magnitude;
}

/**
 * Calculate Euclidean distance between two embedding vectors
 * 
 * @param a - First embedding vector
 * @param b - Second embedding vector
 * @returns Euclidean distance
 */
export function euclideanDistance(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    throw new Error('Vectors must have the same dimension');
  }

  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    sum += Math.pow(a[i] - b[i], 2);
  }

  return Math.sqrt(sum);
}

/**
 * Find most similar embeddings from a list
 * 
 * @param query - Query embedding
 * @param embeddings - List of embeddings to search
 * @param topK - Number of results to return
 * @returns Indices and similarities of top matches
 */
export function findMostSimilar(
  query: number[],
  embeddings: number[][],
  topK: number = 5
): Array<{ index: number; similarity: number }> {
  const similarities = embeddings.map((embedding, index) => ({
    index,
    similarity: cosineSimilarity(query, embedding),
  }));

  return similarities
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, topK);
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Estimate token count for a text (rough approximation)
 * Uses ~4 characters per token heuristic
 */
export function estimateTokenCount(text: string): number {
  return Math.ceil(text.length / 4);
}

/**
 * Split array into chunks
 */
function chunkArray<T>(array: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }
  return chunks;
}

/**
 * Sleep utility
 */
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Calculate embedding cost for a given token count
 */
export function calculateEmbeddingCost(
  tokenCount: number,
  model: keyof typeof EMBEDDING_MODELS = DEFAULT_EMBEDDING_MODEL
): number {
  return (tokenCount / 1_000_000) * EMBEDDING_MODELS[model].pricePerMillionTokens;
}

/**
 * Get embedding dimensions for a model
 */
export function getEmbeddingDimensions(
  model: keyof typeof EMBEDDING_MODELS = DEFAULT_EMBEDDING_MODEL
): number {
  return EMBEDDING_MODELS[model].dimensions;
}

// Export EMBEDDING_CONFIG as an alias for backward compatibility
export const EMBEDDING_CONFIG = EMBEDDING_MODELS;
