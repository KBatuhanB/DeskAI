/**
 * Vector Store Module
 * 
 * Manages document chunk storage and retrieval using Supabase pgvector.
 * Provides CRUD operations for document chunks and vector similarity search.
 * 
 * Database Schema (Supabase/PostgreSQL):
 * ┌─────────────────────────────────────────────────────────────────────┐
 * │                    document_chunks TABLE                           │
 * ├─────────────────────────────────────────────────────────────────────┤
 * │  id              UUID PRIMARY KEY                                  │
 * │  document_id     TEXT NOT NULL                                     │
 * │  document_name   TEXT NOT NULL                                     │
 * │  page_number     INTEGER                                           │
 * │  section_name    TEXT                                              │
 * │  content         TEXT NOT NULL                                     │
 * │  content_type    TEXT NOT NULL                                     │
 * │  token_count     INTEGER                                           │
 * │  sequence_number INTEGER                                           │
 * │  parent_chunk_id UUID REFERENCES document_chunks(id)               │
 * │  metadata        JSONB                                             │
 * │  embedding       vector(1536)    -- OpenAI text-embedding-3-small  │
 * │  created_at      TIMESTAMPTZ DEFAULT now()                         │
 * └─────────────────────────────────────────────────────────────────────┘
 * 
 * Required Supabase Setup:
 * 1. Enable pgvector extension: CREATE EXTENSION IF NOT EXISTS vector;
 * 2. Create document_chunks table with schema above
 * 3. Create HNSW index for fast similarity search
 * 
 * NOTE: Run the migration in supabase/migrations/20250115_vector_search.sql
 * before using this module. The TypeScript types will be generated after
 * the migration is applied.
 * 
 * @module lib/ai/vector/vector-store
 */

import { createClient } from '@supabase/supabase-js';
import { DocumentChunk, ChunkMetadata, VectorSearchQuery, VectorSearchResult } from './types';
import { generateEmbedding, generateEmbeddingsBatch, cosineSimilarity } from './embeddings';
import { applyBrandMasking, DEFAULT_BRAND_CONFIG } from './brand-masking';

// Create a separate client for vector operations (uses any type to bypass schema validation)
// This is necessary because document_chunks table is added via migration and not in generated types
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
const vectorClient = createClient(supabaseUrl, supabaseKey);

// ============================================================================
// CONFIGURATION
// ============================================================================

/**
 * Vector store configuration
 */
export const VECTOR_STORE_CONFIG = {
  tableName: 'document_chunks',
  embeddingDimension: 1536, // text-embedding-3-small
  defaultSimilarityThreshold: 0.7,
  defaultResultLimit: 5,
  maxResultLimit: 20,
  batchInsertSize: 50,
};

// ============================================================================
// CHUNK STORAGE OPERATIONS
// ============================================================================

/**
 * Insert a single document chunk with embedding
 * 
 * @param chunk - Document chunk to insert
 * @param generateEmbeddingFlag - Whether to generate embedding (default: true)
 * @returns Inserted chunk ID
 * 
 * @example
 * ```typescript
 * const chunkId = await insertChunk({
 *   id: 'chunk_123',
 *   documentId: 'service-guide',
 *   content: 'Return policy information...',
 *   // ... other fields
 * });
 * ```
 */
export async function insertChunk(
  chunk: DocumentChunk,
  generateEmbeddingFlag: boolean = true
): Promise<string> {
  let embedding: number[] | null = null;

  // Generate embedding if not provided
  if (generateEmbeddingFlag && !chunk.embedding) {
    const embeddingResponse = await generateEmbedding({
      text: chunk.content,
      model: 'text-embedding-3-small',
    });
    embedding = embeddingResponse.embedding;
  } else {
    embedding = chunk.embedding || null;
  }

  const { data, error } = await vectorClient
    .from(VECTOR_STORE_CONFIG.tableName)
    .insert({
      id: chunk.id,
      document_id: chunk.documentId,
      document_name: chunk.documentName,
      page_number: chunk.pageNumber,
      section_name: chunk.sectionName,
      content: chunk.content,
      content_type: chunk.contentType,
      token_count: chunk.tokenCount,
      sequence_number: chunk.sequenceNumber,
      parent_chunk_id: chunk.parentChunkId,
      metadata: chunk.metadata,
      embedding: embedding ? `[${embedding.join(',')}]` : null,
      created_at: chunk.createdAt.toISOString(),
    })
    .select('id')
    .single();

  if (error) {
    console.error('[VectorStore] Insert error:', error);
    throw new Error(`Failed to insert chunk: ${error.message}`);
  }

  return data.id;
}

/**
 * Insert multiple document chunks in batch
 * More efficient for bulk uploads (e.g., processing entire PDF)
 * 
 * @param chunks - Array of document chunks
 * @param generateEmbeddings - Whether to generate embeddings
 * @returns Insert result with success/failure counts
 * 
 * @example
 * ```typescript
 * const result = await insertChunksBatch(processedChunks, true);
 * console.log(`Inserted ${result.successCount} chunks`);
 * ```
 */
export async function insertChunksBatch(
  chunks: DocumentChunk[],
  generateEmbeddings: boolean = true
): Promise<{
  successCount: number;
  failedCount: number;
  insertedIds: string[];
  errors: string[];
}> {
  const result = {
    successCount: 0,
    failedCount: 0,
    insertedIds: [] as string[],
    errors: [] as string[],
  };

  // Generate embeddings in batch if needed
  let embeddings: number[][] = [];
  if (generateEmbeddings) {
    console.log(`[VectorStore] Generating embeddings for ${chunks.length} chunks...`);
    const embeddingResponse = await generateEmbeddingsBatch({
      texts: chunks.map(c => c.content),
      model: 'text-embedding-3-small',
      batchSize: VECTOR_STORE_CONFIG.batchInsertSize,
    });
    embeddings = embeddingResponse.embeddings;
  }

  // Process in batches
  const batches = chunkArray(chunks, VECTOR_STORE_CONFIG.batchInsertSize);
  let embeddingIndex = 0;

  for (let batchIndex = 0; batchIndex < batches.length; batchIndex++) {
    const batch = batches[batchIndex];
    
    const insertData = batch.map((chunk, i) => {
      const embedding = generateEmbeddings ? embeddings[embeddingIndex + i] : null;
      return {
        id: chunk.id,
        document_id: chunk.documentId,
        document_name: chunk.documentName,
        page_number: chunk.pageNumber,
        section_name: chunk.sectionName,
        content: chunk.content,
        content_type: chunk.contentType,
        token_count: chunk.tokenCount,
        sequence_number: chunk.sequenceNumber,
        parent_chunk_id: chunk.parentChunkId,
        metadata: chunk.metadata,
        embedding: embedding ? `[${embedding.join(',')}]` : null,
        created_at: chunk.createdAt.toISOString(),
      };
    });

    try {
      const { data, error } = await vectorClient
        .from(VECTOR_STORE_CONFIG.tableName)
        .insert(insertData)
        .select('id');

      if (error) {
        result.failedCount += batch.length;
        result.errors.push(`Batch ${batchIndex + 1}: ${error.message}`);
      } else {
        result.successCount += data.length;
        result.insertedIds.push(...data.map(d => d.id));
      }
    } catch (error) {
      result.failedCount += batch.length;
      result.errors.push(`Batch ${batchIndex + 1}: ${error}`);
    }

    embeddingIndex += batch.length;
    
    // Progress logging
    const progress = Math.round(((batchIndex + 1) / batches.length) * 100);
    console.log(`[VectorStore] Insert progress: ${progress}%`);
  }

  return result;
}

/**
 * Get chunk by ID
 */
export async function getChunkById(chunkId: string): Promise<DocumentChunk | null> {
  const { data, error } = await vectorClient
    .from(VECTOR_STORE_CONFIG.tableName)
    .select('*')
    .eq('id', chunkId)
    .single();

  if (error || !data) {
    return null;
  }

  return mapDatabaseRowToChunk(data);
}

/**
 * Get all chunks for a document
 */
export async function getChunksByDocumentId(
  documentId: string,
  options?: {
    contentTypes?: string[];
    limit?: number;
    orderBy?: 'sequence_number' | 'created_at';
  }
): Promise<DocumentChunk[]> {
  let query = vectorClient
    .from(VECTOR_STORE_CONFIG.tableName)
    .select('*')
    .eq('document_id', documentId);

  if (options?.contentTypes && options.contentTypes.length > 0) {
    query = query.in('content_type', options.contentTypes);
  }

  if (options?.limit) {
    query = query.limit(options.limit);
  }

  if (options?.orderBy) {
    query = query.order(options.orderBy, { ascending: true });
  }

  const { data, error } = await query;

  if (error) {
    console.error('[VectorStore] Query error:', error);
    return [];
  }

  return (data || []).map(mapDatabaseRowToChunk);
}

/**
 * Delete all chunks for a document
 */
export async function deleteDocumentChunks(documentId: string): Promise<number> {
  const { data, error } = await vectorClient
    .from(VECTOR_STORE_CONFIG.tableName)
    .delete()
    .eq('document_id', documentId)
    .select('id');

  if (error) {
    console.error('[VectorStore] Delete error:', error);
    throw new Error(`Failed to delete chunks: ${error.message}`);
  }

  return data?.length || 0;
}

// ============================================================================
// VECTOR SIMILARITY SEARCH
// ============================================================================

/**
 * Perform vector similarity search
 * This is the core semantic search function using pgvector
 * 
 * @param query - Search query parameters
 * @returns Search results ordered by similarity
 * 
 * @example
 * ```typescript
 * const results = await vectorSearch({
 *   query: "What is the return policy?",
 *   limit: 5,
 *   similarityThreshold: 0.7,
 *   applyBrandMasking: true
 * });
 * ```
 */
export async function vectorSearch(
  query: VectorSearchQuery
): Promise<VectorSearchResult[]> {
  const startTime = Date.now();

  // Generate query embedding
  const embeddingResponse = await generateEmbedding({
    text: query.query,
    model: 'text-embedding-3-small',
  });
  const queryEmbedding = embeddingResponse.embedding;

  // Build the similarity search query
  // Using Supabase RPC function for pgvector similarity
  const { data, error } = await vectorClient.rpc('match_documents', {
    query_embedding: queryEmbedding,
    match_threshold: query.similarityThreshold || VECTOR_STORE_CONFIG.defaultSimilarityThreshold,
    match_count: Math.min(query.limit || VECTOR_STORE_CONFIG.defaultResultLimit, VECTOR_STORE_CONFIG.maxResultLimit),
  });

  if (error) {
    console.error('[VectorStore] Search error:', error);
    
    // Fallback: Try direct query if RPC not available
    return await vectorSearchFallback(queryEmbedding, query);
  }

  // Map results
  const results: VectorSearchResult[] = (data || []).map((row: any, index: number) => {
    const chunk = mapDatabaseRowToChunk(row);
    const maskedContent = query.applyBrandMasking
      ? applyBrandMasking(chunk.content, DEFAULT_BRAND_CONFIG)
      : undefined;

    return {
      chunk,
      similarity: row.similarity || 0,
      rank: index + 1,
      maskedContent,
    };
  });

  // Apply metadata filters if specified
  const filteredResults = applyMetadataFilters(results, query.filters);

  const latencyMs = Date.now() - startTime;
  console.log(`[VectorStore] Search completed in ${latencyMs}ms, found ${filteredResults.length} results`);

  return filteredResults;
}

/**
 * Fallback search when RPC function is not available
 * Less efficient but works without custom database functions
 */
async function vectorSearchFallback(
  queryEmbedding: number[],
  query: VectorSearchQuery
): Promise<VectorSearchResult[]> {
  console.log('[VectorStore] Using fallback search (no RPC function)');

  // Fetch all chunks (with limit for performance)
  const { data, error } = await vectorClient
    .from(VECTOR_STORE_CONFIG.tableName)
    .select('*')
    .not('embedding', 'is', null)
    .limit(1000); // Reasonable limit for fallback

  if (error || !data) {
    console.error('[VectorStore] Fallback query error:', error);
    return [];
  }

  // Calculate similarity in memory
  const resultsWithSimilarity = data
    .map((row: any) => {
      const embedding = parseEmbedding(row.embedding);
      if (!embedding) return null;

      const similarity = cosineSimilarity(queryEmbedding, embedding);
      return { row, similarity };
    })
    .filter((item): item is { row: any; similarity: number } => 
      item !== null && 
      item.similarity >= (query.similarityThreshold || VECTOR_STORE_CONFIG.defaultSimilarityThreshold)
    )
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, query.limit || VECTOR_STORE_CONFIG.defaultResultLimit);

  return resultsWithSimilarity.map(({ row, similarity }, index) => {
    const chunk = mapDatabaseRowToChunk(row);
    const maskedContent = query.applyBrandMasking
      ? applyBrandMasking(chunk.content, DEFAULT_BRAND_CONFIG)
      : undefined;

    return {
      chunk,
      similarity,
      rank: index + 1,
      maskedContent,
    };
  });
}

/**
 * Apply metadata filters to search results
 */
function applyMetadataFilters(
  results: VectorSearchResult[],
  filters?: VectorSearchQuery['filters']
): VectorSearchResult[] {
  if (!filters) return results;

  return results.filter(result => {
    const metadata = result.chunk.metadata;

    if (filters.contentTypes && filters.contentTypes.length > 0) {
      if (!filters.contentTypes.includes(result.chunk.contentType)) {
        return false;
      }
    }

    if (filters.categories && filters.categories.length > 0) {
      if (!filters.categories.includes(metadata.category)) {
        return false;
      }
    }

    if (filters.hasPricingInfo !== undefined) {
      if (metadata.hasPricingInfo !== filters.hasPricingInfo) {
        return false;
      }
    }

    if (filters.hasZoneInfo !== undefined) {
      if (metadata.hasZoneInfo !== filters.hasZoneInfo) {
        return false;
      }
    }

    if (filters.hasLegalInfo !== undefined) {
      if (metadata.hasLegalInfo !== filters.hasLegalInfo) {
        return false;
      }
    }

    if (filters.serviceTypes && filters.serviceTypes.length > 0) {
      const chunkServices = metadata.serviceTypes || [];
      if (!filters.serviceTypes.some(s => chunkServices.includes(s))) {
        return false;
      }
    }

    return true;
  });
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Map database row to DocumentChunk type
 */
function mapDatabaseRowToChunk(row: any): DocumentChunk {
  return {
    id: row.id,
    documentId: row.document_id,
    documentName: row.document_name,
    pageNumber: row.page_number,
    sectionName: row.section_name,
    content: row.content,
    contentType: row.content_type,
    tokenCount: row.token_count,
    sequenceNumber: row.sequence_number,
    parentChunkId: row.parent_chunk_id,
    metadata: row.metadata as ChunkMetadata,
    embedding: parseEmbedding(row.embedding),
    createdAt: new Date(row.created_at),
  };
}

/**
 * Parse embedding from database format
 */
function parseEmbedding(embeddingStr: string | null): number[] | undefined {
  if (!embeddingStr) return undefined;
  
  try {
    // Handle both array format and string format
    if (typeof embeddingStr === 'string') {
      const cleaned = embeddingStr.replace(/[\[\]]/g, '');
      return cleaned.split(',').map(Number);
    }
    return embeddingStr as unknown as number[];
  } catch {
    return undefined;
  }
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
 * Get vector store statistics
 */
export async function getVectorStoreStats(): Promise<{
  totalChunks: number;
  totalDocuments: number;
  chunksByType: Record<string, number>;
  avgTokensPerChunk: number;
}> {
  // Total chunks
  const { count: totalChunks } = await vectorClient
    .from(VECTOR_STORE_CONFIG.tableName)
    .select('*', { count: 'exact', head: true });

  // Distinct documents
  const { data: documents } = await vectorClient
    .from(VECTOR_STORE_CONFIG.tableName)
    .select('document_id')
    .limit(1000);

  const uniqueDocuments = new Set((documents || []).map(d => d.document_id));

  // Chunks by type
  const { data: typeData } = await vectorClient
    .from(VECTOR_STORE_CONFIG.tableName)
    .select('content_type');

  const chunksByType: Record<string, number> = {};
  (typeData || []).forEach(d => {
    chunksByType[d.content_type] = (chunksByType[d.content_type] || 0) + 1;
  });

  // Average tokens
  const { data: tokenData } = await vectorClient
    .from(VECTOR_STORE_CONFIG.tableName)
    .select('token_count');

  const totalTokens = (tokenData || []).reduce((sum, d) => sum + (d.token_count || 0), 0);
  const avgTokensPerChunk = totalChunks ? totalTokens / totalChunks : 0;

  return {
    totalChunks: totalChunks || 0,
    totalDocuments: uniqueDocuments.size,
    chunksByType,
    avgTokensPerChunk: Math.round(avgTokensPerChunk),
  };
}
