/**
 * Semantic Search Module
 * 
 * Orchestrates the complete semantic search pipeline:
 * 1. Query preprocessing and enhancement
 * 2. Vector similarity search
 * 3. Result ranking and reranking
 * 4. Context assembly for LLM
 * 5. Brand masking application
 * 
 * This module acts as the high-level interface for all vector-based search
 * operations in the hybrid RAG system.
 * 
 * @module lib/ai/vector/semantic-search
 */

import { 
  VectorSearchQuery, 
  VectorSearchResult, 
  HybridRAGContext,
  QueryIntent,
  DocumentChunk,
  ChunkContentType,
} from './types';
import { vectorSearch, getChunksByDocumentId, VECTOR_STORE_CONFIG } from './vector-store';
import { applyBrandMasking, DEFAULT_BRAND_CONFIG } from './brand-masking';
import { generateEmbedding, cosineSimilarity } from './embeddings';

// ============================================================================
// CONFIGURATION
// ============================================================================

/**
 * Semantic search configuration
 * Updated for FedEx Service Guide 2024 content (Pages 171-183)
 */
export const SEMANTIC_SEARCH_CONFIG = {
  // Similarity thresholds by intent type
  // OPTIMIZED: Based on test data showing real similarity scores ~40-66%
  // Higher precision = fewer but more relevant results
  similarityThresholds: {
    POLICY_INQUIRY: 0.40,       // Optimized: 75% precision, avg 6 relevant results
    PRICING_INQUIRY: 0.35,     // Lower: duties/taxes queries have high similarity (55-60%)
    ZONE_INQUIRY: 0.40,        // International/domestic zones
    SERVICE_INQUIRY: 0.40,     // Specific service questions
    COMPLAINT: 0.35,           // Lower: emotional language varies more
    GENERAL_SUPPORT: 0.38,     // Balanced for varied queries
    TRACKING_LOOKUP: 0.50,     // Higher: structured data
    UNKNOWN: 0.35,             // Conservative for uncertain intent
  } as Record<QueryIntent, number>,

  // Result limits by intent
  // OPTIMIZED: Reduced limits to minimize context tokens and cost
  resultLimits: {
    POLICY_INQUIRY: 4,         // 4 results = ~2000 tokens, optimal coverage
    PRICING_INQUIRY: 4,        // Pricing info is usually concise
    ZONE_INQUIRY: 3,           // Zone info is straightforward
    SERVICE_INQUIRY: 4,        // Service descriptions
    COMPLAINT: 3,              // Focus on top relevant solutions
    GENERAL_SUPPORT: 4,        // Balanced
    TRACKING_LOOKUP: 2,        // Minimal (usually structured data)
    UNKNOWN: 5,                // Slightly more for exploration
  } as Record<QueryIntent, number>,

  // Content type preferences by intent
  // Order matters: first types are preferred
  preferredContentTypes: {
    POLICY_INQUIRY: ['TEXT', 'LIST', 'PROCEDURE', 'FAQ'],      // Service Guide is mostly TEXT
    PRICING_INQUIRY: ['TABLE', 'LIST', 'TEXT'],
    ZONE_INQUIRY: ['TABLE', 'LIST', 'TEXT'],
    SERVICE_INQUIRY: ['TEXT', 'LIST', 'FAQ', 'HEADING'],
    COMPLAINT: ['PROCEDURE', 'FAQ', 'TEXT', 'LIST'],
    GENERAL_SUPPORT: ['FAQ', 'TEXT', 'LIST', 'PROCEDURE'],
    TRACKING_LOOKUP: ['PROCEDURE', 'FAQ', 'TEXT'],
    UNKNOWN: ['TEXT', 'LIST', 'TABLE', 'FAQ', 'PROCEDURE'],    // Accept all types
  } as Record<QueryIntent, string[]>,

  // Context assembly settings
  // OPTIMIZED: Reduced token limit for cost efficiency
  maxContextTokens: 3000,      // Reduced: 3000 tokens = ~$0.0075 per query vs 4500 = ~$0.011
  contextSeparator: '\n\n---\n\n',
  includeMetadata: true,       // Keep metadata for LLM context
};

// ============================================================================
// MAIN SEARCH INTERFACE
// ============================================================================

/**
 * Perform semantic search with intent-aware configuration
 * 
 * @param query - User query text
 * @param intent - Detected query intent
 * @param options - Additional search options
 * @returns Semantic search results with context
 * 
 * @example
 * ```typescript
 * const results = await semanticSearch(
 *   "What is the return policy for damaged packages?",
 *   "POLICY_INQUIRY",
 *   { applyBrandMasking: true }
 * );
 * ```
 */
export async function semanticSearch(
  query: string,
  intent: QueryIntent,
  options?: {
    applyBrandMasking?: boolean;
    additionalFilters?: VectorSearchQuery['filters'];
    includeAdjacentChunks?: boolean;
    rerank?: boolean;
  }
): Promise<SemanticSearchResponse> {
  const startTime = Date.now();

  // Get intent-specific configuration
  const threshold = SEMANTIC_SEARCH_CONFIG.similarityThresholds[intent];
  const limit = SEMANTIC_SEARCH_CONFIG.resultLimits[intent];
  const preferredTypes = SEMANTIC_SEARCH_CONFIG.preferredContentTypes[intent];

  // Enhance query for better semantic matching
  const enhancedQuery = enhanceQueryForIntent(query, intent);

  // Build search query
  const searchQuery: VectorSearchQuery = {
    query: enhancedQuery,
    limit: limit * 2, // Fetch more for reranking
    similarityThreshold: threshold,
    applyBrandMasking: options?.applyBrandMasking ?? true,
    includeParentChunks: false,
    filters: {
      ...options?.additionalFilters,
      contentTypes: preferredTypes as ChunkContentType[],
    },
  };

  // Execute vector search
  let results = await vectorSearch(searchQuery);

  // Remove duplicates from vector search results (same chunk ID)
  const seenChunkIds = new Set<string>();
  results = results.filter(result => {
    if (seenChunkIds.has(result.chunk.id)) {
      return false;
    }
    seenChunkIds.add(result.chunk.id);
    return true;
  });

  // Apply brand masking to results if requested
  if (options?.applyBrandMasking ?? true) {
    results = results.map(result => ({
      ...result,
      maskedContent: applyBrandMasking(result.chunk.content, DEFAULT_BRAND_CONFIG),
    }));
  }

  // Optional: Include adjacent chunks for better context
  if (options?.includeAdjacentChunks && results.length > 0) {
    results = await expandWithAdjacentChunks(results, 1);
  }

  // Optional: Rerank results using cross-encoder-like approach
  if (options?.rerank && results.length > limit) {
    results = await rerankResults(query, results, limit);
  } else {
    results = results.slice(0, limit);
  }

  // Assemble context
  const context = assembleContext(results, intent);

  const latencyMs = Date.now() - startTime;

  return {
    results,
    context,
    intent,
    totalFound: results.length,
    latencyMs,
    queryEnhanced: enhancedQuery,
  };
}

/**
 * Response type for semantic search
 */
export interface SemanticSearchResponse {
  results: VectorSearchResult[];
  context: AssembledContext;
  intent: QueryIntent;
  totalFound: number;
  latencyMs: number;
  queryEnhanced: string;
}

// ============================================================================
// QUERY ENHANCEMENT
// ============================================================================

/**
 * Enhance query based on intent for better semantic matching
 * OPTIMIZED: Simplified to reduce embedding token usage
 * Only adds 1 term for short queries, none for long queries
 */
function enhanceQueryForIntent(query: string, intent: QueryIntent): string {
  // Skip enhancement for long queries (they're already descriptive)
  if (query.length > 50) {
    return query;
  }
  
  // Minimal keyword additions - just the most impactful term
  const primaryKeyword: Record<QueryIntent, string> = {
    POLICY_INQUIRY: 'policy',
    PRICING_INQUIRY: 'cost',
    ZONE_INQUIRY: 'zone',
    SERVICE_INQUIRY: 'service',
    COMPLAINT: 'issue',
    GENERAL_SUPPORT: 'help',
    TRACKING_LOOKUP: 'status',
    UNKNOWN: '',
  };

  const keyword = primaryKeyword[intent];
  const queryLower = query.toLowerCase();
  
  // Only add if not already present and query is short
  if (keyword && !queryLower.includes(keyword) && query.length < 30) {
    return `${query} ${keyword}`;
  }

  return query;
}

// ============================================================================
// CONTEXT ASSEMBLY
// ============================================================================

/**
 * Assembled context for LLM consumption
 */
export interface AssembledContext {
  text: string;
  sources: ContextSource[];
  totalTokens: number;
  hasPricingInfo: boolean;
  hasZoneInfo: boolean;
  hasLegalInfo: boolean;
}

interface ContextSource {
  documentName: string;
  sectionName: string;
  pageNumber: number;
  contentType: string;
  similarity: number;
}

/**
 * Assemble search results into a coherent context for LLM
 */
function assembleContext(
  results: VectorSearchResult[],
  intent: QueryIntent
): AssembledContext {
  if (results.length === 0) {
    return {
      text: '',
      sources: [],
      totalTokens: 0,
      hasPricingInfo: false,
      hasZoneInfo: false,
      hasLegalInfo: false,
    };
  }

  const sources: ContextSource[] = [];
  const contextParts: string[] = [];
  const addedChunkIds = new Set<string>(); // Track to avoid duplicates
  let totalTokens = 0;
  let hasPricingInfo = false;
  let hasZoneInfo = false;
  let hasLegalInfo = false;

  // Sort results by relevance and then by sequence for coherent narrative
  const sortedResults = [...results].sort((a, b) => {
    // Primary sort by similarity
    if (Math.abs(a.similarity - b.similarity) > 0.05) {
      return b.similarity - a.similarity;
    }
    // Secondary sort by document and sequence for coherence
    if (a.chunk.documentId === b.chunk.documentId) {
      return a.chunk.sequenceNumber - b.chunk.sequenceNumber;
    }
    return b.similarity - a.similarity;
  });

  for (const result of sortedResults) {
    const chunk = result.chunk;
    
    // Skip duplicates
    if (addedChunkIds.has(chunk.id)) {
      continue;
    }
    
    const content = result.maskedContent || chunk.content;

    // Check if adding this chunk would exceed token limit
    const chunkTokens = chunk.tokenCount || estimateTokens(content);
    if (totalTokens + chunkTokens > SEMANTIC_SEARCH_CONFIG.maxContextTokens) {
      break;
    }

    // Format chunk with optional metadata header
    let formattedChunk = content;
    if (SEMANTIC_SEARCH_CONFIG.includeMetadata) {
      formattedChunk = formatChunkWithMetadata(chunk, content, result.similarity);
    }

    contextParts.push(formattedChunk);
    totalTokens += chunkTokens;
    addedChunkIds.add(chunk.id); // Mark as added

    // Track sources (also check for duplicate sources)
    const sourceKey = `${chunk.documentName}-${chunk.sectionName}-${chunk.pageNumber}`;
    if (!sources.some(s => `${s.documentName}-${s.sectionName}-${s.pageNumber}` === sourceKey)) {
      sources.push({
        documentName: chunk.documentName,
        sectionName: chunk.sectionName || '',
        pageNumber: chunk.pageNumber || 0,
        contentType: chunk.contentType,
        similarity: result.similarity,
      });
    }

    // Track content flags
    if (chunk.metadata.hasPricingInfo) hasPricingInfo = true;
    if (chunk.metadata.hasZoneInfo) hasZoneInfo = true;
    if (chunk.metadata.hasLegalInfo) hasLegalInfo = true;
  }

  const text = contextParts.join(SEMANTIC_SEARCH_CONFIG.contextSeparator);

  return {
    text,
    sources,
    totalTokens,
    hasPricingInfo,
    hasZoneInfo,
    hasLegalInfo,
  };
}

/**
 * Format chunk with metadata header for LLM context
 */
function formatChunkWithMetadata(
  chunk: DocumentChunk,
  content: string,
  similarity: number
): string {
  const header = [
    `[Source: ${chunk.documentName}`,
    chunk.sectionName ? `, Section: ${chunk.sectionName}` : '',
    chunk.pageNumber ? `, Page: ${chunk.pageNumber}` : '',
    `]`,
  ].join('');

  return `${header}\n${content}`;
}

/**
 * Estimate token count (rough approximation)
 */
function estimateTokens(text: string): number {
  // Rough estimate: 1 token ≈ 4 characters
  return Math.ceil(text.length / 4);
}

// ============================================================================
// RESULT EXPANSION & RERANKING
// ============================================================================

/**
 * Expand results with adjacent chunks for better context
 */
async function expandWithAdjacentChunks(
  results: VectorSearchResult[],
  adjacentCount: number
): Promise<VectorSearchResult[]> {
  const expandedResults: VectorSearchResult[] = [];
  const addedChunkIds = new Set<string>();

  for (const result of results) {
    const chunk = result.chunk;
    
    if (!addedChunkIds.has(chunk.id)) {
      expandedResults.push(result);
      addedChunkIds.add(chunk.id);
    }

    // Fetch adjacent chunks from same document
    try {
      const documentChunks = await getChunksByDocumentId(chunk.documentId, {
        orderBy: 'sequence_number',
      });

      const currentIndex = documentChunks.findIndex(c => c.id === chunk.id);
      if (currentIndex === -1) continue;

      // Add previous chunks
      for (let i = Math.max(0, currentIndex - adjacentCount); i < currentIndex; i++) {
        const adjacentChunk = documentChunks[i];
        if (!addedChunkIds.has(adjacentChunk.id)) {
          expandedResults.push({
            chunk: adjacentChunk,
            similarity: result.similarity * 0.9, // Slightly lower similarity for adjacent
            rank: expandedResults.length + 1,
            maskedContent: applyBrandMasking(adjacentChunk.content, DEFAULT_BRAND_CONFIG),
          });
          addedChunkIds.add(adjacentChunk.id);
        }
      }

      // Add next chunks
      for (let i = currentIndex + 1; i <= Math.min(documentChunks.length - 1, currentIndex + adjacentCount); i++) {
        const adjacentChunk = documentChunks[i];
        if (!addedChunkIds.has(adjacentChunk.id)) {
          expandedResults.push({
            chunk: adjacentChunk,
            similarity: result.similarity * 0.9,
            rank: expandedResults.length + 1,
            maskedContent: applyBrandMasking(adjacentChunk.content, DEFAULT_BRAND_CONFIG),
          });
          addedChunkIds.add(adjacentChunk.id);
        }
      }
    } catch (error) {
      console.warn('[SemanticSearch] Failed to expand with adjacent chunks:', error);
    }
  }

  return expandedResults;
}

/**
 * Rerank results using query-document relevance scoring
 * This is a simplified version of cross-encoder reranking
 */
async function rerankResults(
  originalQuery: string,
  results: VectorSearchResult[],
  topK: number
): Promise<VectorSearchResult[]> {
  // Score each result based on multiple factors
  const scoredResults = results.map(result => {
    const chunk = result.chunk;
    let score = result.similarity;

    // Boost for keyword matches in content
    const queryTerms = originalQuery.toLowerCase().split(/\s+/).filter(t => t.length > 2);
    const contentLower = chunk.content.toLowerCase();
    const keywordMatches = queryTerms.filter(term => contentLower.includes(term)).length;
    score += (keywordMatches / queryTerms.length) * 0.1;

    // Boost for metadata relevance
    if (chunk.metadata.keywords && chunk.metadata.keywords.length > 0) {
      const metadataMatches = chunk.metadata.keywords.filter(
        kw => queryTerms.some(qt => kw.toLowerCase().includes(qt))
      ).length;
      score += Math.min(metadataMatches * 0.02, 0.1);
    }

    // Slight boost for certain content types depending on query
    if (chunk.contentType === 'TABLE' && originalQuery.toLowerCase().includes('price')) {
      score += 0.05;
    }
    if (chunk.contentType === 'PROCEDURE' && /how|what|when|where/i.test(originalQuery)) {
      score += 0.05;
    }

    return { result, score };
  });

  // Sort by score and return top K
  return scoredResults
    .sort((a, b) => b.score - a.score)
    .slice(0, topK)
    .map(({ result }, index) => ({
      ...result,
      rank: index + 1,
    }));
}

// ============================================================================
// HYBRID CONTEXT BUILDING
// ============================================================================

/**
 * Build complete hybrid RAG context combining structured and semantic data
 * 
 * @param semanticResults - Results from semantic search
 * @param structuredData - Data from structured sources (orders, etc.)
 * @param intent - Detected query intent
 * @returns Complete hybrid context for LLM
 */
export function buildHybridContext(
  semanticResults: SemanticSearchResponse | null,
  structuredData: {
    orderInfo?: any;
    customerInfo?: any;
    trackingHistory?: any[];
  },
  intent: QueryIntent
): HybridRAGContext {
  const context: HybridRAGContext = {
    query: semanticResults?.queryEnhanced || '',
    intent,
    structuredData: null,
    semanticData: null,
    combinedContext: '',
    sources: [],
  };

  const contextParts: string[] = [];

  // Add structured data context
  if (structuredData.orderInfo || structuredData.customerInfo || structuredData.trackingHistory) {
    context.structuredData = structuredData;
    
    const structuredText = formatStructuredDataContext(structuredData);
    if (structuredText) {
      contextParts.push('## Customer/Order Information\n' + structuredText);
      context.sources.push({
        type: 'structured',
        name: 'Customer Database',
      });
    }
  }

  // Add semantic search context
  if (semanticResults && semanticResults.results.length > 0) {
    context.semanticData = {
      results: semanticResults.results,
      context: semanticResults.context,
    };
    
    if (semanticResults.context.text) {
      contextParts.push('## Knowledge Base Information\n' + semanticResults.context.text);
      
      // Add sources from semantic search
      semanticResults.context.sources.forEach(source => {
        context.sources.push({
          type: 'semantic',
          name: source.documentName,
          section: source.sectionName,
          page: source.pageNumber,
        });
      });
    }
  }

  context.combinedContext = contextParts.join('\n\n---\n\n');

  return context;
}

/**
 * Format structured data into readable context
 */
function formatStructuredDataContext(data: {
  orderInfo?: any;
  customerInfo?: any;
  trackingHistory?: any[];
}): string {
  const parts: string[] = [];

  if (data.customerInfo) {
    parts.push(`Customer: ${data.customerInfo.name || 'Unknown'}`);
    if (data.customerInfo.email) parts.push(`Email: ${data.customerInfo.email}`);
  }

  if (data.orderInfo) {
    // Not: OrderData tipinde orderId kullanılıyor, orderNumber değil
    const orderNumber = data.orderInfo.orderId || data.orderInfo.orderNumber || data.orderInfo.id || 'Unknown';
    parts.push(`\nOrder: ${orderNumber}`);
    if (data.orderInfo.status) parts.push(`Status: ${data.orderInfo.status}`);
    if (data.orderInfo.statusDescription) parts.push(`Details: ${data.orderInfo.statusDescription}`);
    if (data.orderInfo.trackingNumber) parts.push(`Tracking: ${data.orderInfo.trackingNumber}`);
    if (data.orderInfo.estimatedDelivery) parts.push(`Est. Delivery: ${data.orderInfo.estimatedDelivery}`);
    if (data.orderInfo.customerName) parts.push(`Customer: ${data.orderInfo.customerName}`);
    if (data.orderInfo.isDelayed) parts.push(`\n⚠️ DELAYED: ${data.orderInfo.delayReason || 'Reason not specified'}`);
    if (data.orderInfo.createdAt || data.orderInfo.orderDate) {
      parts.push(`Order Date: ${data.orderInfo.orderDate || data.orderInfo.createdAt}`);
    }
  }

  if (data.trackingHistory && data.trackingHistory.length > 0) {
    parts.push('\nTracking History:');
    data.trackingHistory.slice(0, 5).forEach(event => {
      parts.push(`  - ${event.timestamp}: ${event.status} (${event.location || 'N/A'})`);
    });
  }

  return parts.join('\n');
}

// ============================================================================
// SPECIALIZED SEARCHES
// ============================================================================

/**
 * Search for pricing information
 */
export async function searchPricingInfo(
  query: string,
  options?: { serviceType?: string; zone?: string }
): Promise<SemanticSearchResponse> {
  return semanticSearch(query, 'PRICING_INQUIRY', {
    applyBrandMasking: true,
    additionalFilters: {
      hasPricingInfo: true,
      serviceTypes: options?.serviceType ? [options.serviceType] : undefined,
    },
    rerank: true,
  });
}

/**
 * Search for policy/procedure information
 */
export async function searchPolicyInfo(
  query: string,
  category?: string
): Promise<SemanticSearchResponse> {
  return semanticSearch(query, 'POLICY_INQUIRY', {
    applyBrandMasking: true,
    additionalFilters: {
      categories: category ? [category] : undefined,
    },
    includeAdjacentChunks: true,
  });
}

/**
 * Search for zone/coverage information
 */
export async function searchZoneInfo(
  query: string
): Promise<SemanticSearchResponse> {
  return semanticSearch(query, 'ZONE_INQUIRY', {
    applyBrandMasking: true,
    additionalFilters: {
      hasZoneInfo: true,
    },
  });
}

/**
 * Search for service information
 */
export async function searchServiceInfo(
  query: string,
  serviceType?: string
): Promise<SemanticSearchResponse> {
  return semanticSearch(query, 'SERVICE_INQUIRY', {
    applyBrandMasking: true,
    additionalFilters: {
      serviceTypes: serviceType ? [serviceType] : undefined,
    },
    includeAdjacentChunks: true,
  });
}
