/**
 * Vector Module Index
 * 
 * Central export point for all vector search and hybrid RAG components.
 * Import from this index file for cleaner imports throughout the application.
 * 
 * Usage:
 * ```typescript
 * import { 
 *   semanticSearch, 
 *   analyzeQueryIntent,
 *   applyBrandMasking,
 *   processPDFContent,
 *   insertChunksBatch,
 * } from '@/lib/ai/vector';
 * ```
 * 
 * @module lib/ai/vector
 */

// ============================================================================
// TYPE EXPORTS
// ============================================================================

export type {
  // Query and Routing Types
  QueryIntent,
  DataSource,
  RoutingDecision,
  
  // Document and Chunk Types
  DocumentChunk,
  ChunkMetadata,
  ChunkContentType,
  
  // Vector Search Types
  VectorSearchQuery,
  VectorSearchResult,
  
  // Hybrid RAG Types
  HybridRAGContext,
  
  // Brand Masking Types
  BrandMaskingConfig,
  BrandRule,
  
  // Embedding Types
  EmbeddingRequest,
  EmbeddingResponse,
  
  // PDF Processing Types
  PDFProcessingOptions,
} from './types';

// ============================================================================
// BRAND MASKING EXPORTS
// ============================================================================

export {
  applyBrandMasking,
  applyBrandMaskingBatch,
  containsSourceBrand,
  validateBrandMasking,
  DEFAULT_BRAND_CONFIG,
  createBrandConfig,
} from './brand-masking';

// ============================================================================
// EMBEDDING EXPORTS
// ============================================================================

export {
  generateEmbedding,
  generateEmbeddingsBatch,
  cosineSimilarity,
  findMostSimilar,
  EMBEDDING_CONFIG,
} from './embeddings';

// ============================================================================
// HYBRID ROUTER EXPORTS
// ============================================================================

export {
  analyzeQueryIntent,
  analyzeQueriesBatch,
  validateRoutingDecision,
  shouldUseStructuredSearch,
  shouldUseSemanticSearch,
  getIntentDescription,
} from './hybrid-router';

// ============================================================================
// PDF PROCESSOR EXPORTS
// ============================================================================

export {
  processPDFContent,
  PDF_PROCESSING_CONFIG,
} from './pdf-processor';

export type {
  ExtractedPage,
  ExtractedTable,
} from './pdf-processor';

// Re-export estimateTokenCount from embeddings (commonly used with PDF processing)
export { estimateTokenCount } from './embeddings';

// ============================================================================
// VECTOR STORE EXPORTS
// ============================================================================

export {
  insertChunk,
  insertChunksBatch,
  getChunkById,
  getChunksByDocumentId,
  deleteDocumentChunks,
  vectorSearch,
  getVectorStoreStats,
  VECTOR_STORE_CONFIG,
} from './vector-store';

// ============================================================================
// SEMANTIC SEARCH EXPORTS
// ============================================================================

export {
  semanticSearch,
  buildHybridContext,
  searchPricingInfo,
  searchPolicyInfo,
  searchZoneInfo,
  searchServiceInfo,
  SEMANTIC_SEARCH_CONFIG,
} from './semantic-search';

export type {
  SemanticSearchResponse,
  AssembledContext,
} from './semantic-search';

// ============================================================================
// SERVICE GUIDE CONTENT EXPORTS
// ============================================================================

export {
  SERVICE_GUIDE_METADATA,
  SERVICE_GUIDE_SECTIONS,
  getSectionsByCategory,
  getSectionById,
  getSectionsByIntent,
  getAllKeywords,
  searchSectionsByKeyword,
  getContentStats,
  flattenContentForIndexing,
} from './service-guide-content';

export type {
  SectionCategory,
  ContentSection,
  ContentSubsection,
} from './service-guide-content';

// ============================================================================
// CONVENIENCE UTILITIES
// ============================================================================

/**
 * Quick semantic search with default settings
 * Convenience wrapper for common search patterns
 */
export async function quickSearch(query: string): Promise<import('./semantic-search').SemanticSearchResponse> {
  const { analyzeQueryIntent } = await import('./hybrid-router');
  const { semanticSearch } = await import('./semantic-search');
  
  const decision = analyzeQueryIntent(query);
  return semanticSearch(query, decision.intent, {
    applyBrandMasking: true,
    rerank: true,
  });
}

/**
 * Get routing decision for a query
 * Useful for debugging and understanding system behavior
 */
export async function getRoutingDecision(query: string): Promise<import('./types').RoutingDecision> {
  const { analyzeQueryIntent } = await import('./hybrid-router');
  return analyzeQueryIntent(query);
}

/**
 * Process and index a document
 * High-level function for adding documents to the knowledge base
 */
export async function indexDocument(
  content: string,
  documentId: string,
  documentName: string,
  options?: {
    pages?: import('./pdf-processor').ExtractedPage[];
    generateEmbeddings?: boolean;
  }
): Promise<{ chunksCreated: number; success: boolean; errors: string[] }> {
  const { processPDFContent } = await import('./pdf-processor');
  const { insertChunksBatch } = await import('./vector-store');
  
  // Create pages array if not provided
  const pages: import('./pdf-processor').ExtractedPage[] = options?.pages || [{
    pageNumber: 1,
    text: content,
    tables: [],
  }];

  // Process content into chunks - returns PDFProcessingResult with chunks property
  const processingResult = processPDFContent(pages, documentId, documentName);

  // Insert chunks into vector store
  const result = await insertChunksBatch(processingResult.chunks, options?.generateEmbeddings ?? true);

  return {
    chunksCreated: result.successCount,
    success: result.failedCount === 0,
    errors: [...processingResult.errors.map(e => `Page ${e.page}: ${e.error}`), ...result.errors],
  };
}

// ============================================================================
// MODULE INFO
// ============================================================================

/**
 * Module version and configuration info
 */
export const VECTOR_MODULE_INFO = {
  version: '1.0.0',
  components: [
    'brand-masking',
    'embeddings',
    'hybrid-router',
    'pdf-processor',
    'vector-store',
    'semantic-search',
  ],
  embeddingModel: 'text-embedding-3-small',
  embeddingDimension: 1536,
  supportedIntents: [
    'TRACKING_LOOKUP',
    'POLICY_INQUIRY',
    'PRICING_INQUIRY',
    'ZONE_INQUIRY',
    'SERVICE_INQUIRY',
    'COMPLAINT',
    'GENERAL_SUPPORT',
    'UNKNOWN',
  ],
};
