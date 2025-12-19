/**
 * Vector RAG Type Definitions
 * 
 * Centralized type definitions for the Hybrid RAG system.
 * Supports both structured data (SQL/Regex) and semantic search (Vector).
 * 
 * @module lib/ai/vector/types
 */

// ============================================================================
// QUERY ROUTING TYPES
// ============================================================================

/**
 * Query intent classification for hybrid routing
 */
export type QueryIntent = 
  | 'TRACKING_LOOKUP'      // Order/tracking number lookup (Regex → SQL)
  | 'POLICY_INQUIRY'       // Policy questions (Vector search)
  | 'PRICING_INQUIRY'      // Pricing/rate questions (Vector search)
  | 'SERVICE_INQUIRY'      // Service capability questions (Vector search)
  | 'ZONE_INQUIRY'         // Shipping zone questions (Vector search)
  | 'GENERAL_SUPPORT'      // General support (Hybrid)
  | 'COMPLAINT'            // Customer complaint (Hybrid)
  | 'UNKNOWN';             // Fallback (Vector search)

/**
 * Data source for response generation
 */
export type DataSource = 
  | 'STRUCTURED'   // SQL database (orders, tracking)
  | 'SEMANTIC'     // Vector search (knowledge base)
  | 'HYBRID'       // Both sources combined
  | 'NONE';        // No external data needed

/**
 * Query routing decision with confidence
 */
export interface RoutingDecision {
  /** Primary data source to use */
  primarySource: DataSource;
  /** Detected query intent */
  intent: QueryIntent;
  /** Confidence in routing decision (0-1) */
  confidence: number;
  /** Whether to also search vector store */
  includeVectorSearch: boolean;
  /** Whether to search structured data */
  includeStructuredSearch: boolean;
  /** Reasoning for the decision */
  reasoning: string;
  /** Detected entities for structured lookup */
  detectedEntities: {
    orderIds: string[];
    trackingNumbers: string[];
    otherIdentifiers: string[];
  };
  /** Keywords for vector search */
  semanticKeywords: string[];
}

// ============================================================================
// DOCUMENT CHUNK TYPES
// ============================================================================

/**
 * Content type classification for chunks
 */
export type ChunkContentType = 
  | 'TEXT'           // Regular paragraph text
  | 'TABLE'          // Structured table data
  | 'LIST'           // Bulleted/numbered list
  | 'HEADING'        // Section heading
  | 'LEGAL'          // Legal/disclaimer text
  | 'PROCEDURE'      // Step-by-step procedure
  | 'FAQ';           // FAQ format Q&A

/**
 * Represents a processed document chunk ready for embedding
 */
export interface DocumentChunk {
  /** Unique identifier */
  id: string;
  /** Source document identifier */
  documentId: string;
  /** Source document name */
  documentName: string;
  /** Page number in source document */
  pageNumber: number;
  /** Section/chapter name */
  sectionName: string;
  /** The actual text content */
  content: string;
  /** Content type classification */
  contentType: ChunkContentType;
  /** Token count estimate */
  tokenCount: number;
  /** Chunk sequence number within document */
  sequenceNumber: number;
  /** Parent chunk ID (for hierarchical chunks) */
  parentChunkId?: string;
  /** Metadata for filtering and context */
  metadata: ChunkMetadata;
  /** Embedding vector (populated after embedding) */
  embedding?: number[];
  /** Creation timestamp */
  createdAt: Date;
}

/**
 * Metadata attached to each chunk for filtering and context
 */
export interface ChunkMetadata {
  /** Document category */
  category: string;
  /** Subcategory */
  subcategory?: string;
  /** Keywords extracted from content */
  keywords: string[];
  /** Whether chunk contains pricing info */
  hasPricingInfo: boolean;
  /** Whether chunk contains zone info */
  hasZoneInfo: boolean;
  /** Whether chunk contains legal/policy info */
  hasLegalInfo: boolean;
  /** Whether chunk contains table data */
  hasTableData: boolean;
  /** Language of content */
  language: 'en' | 'tr';
  /** Importance score (1-10) */
  importanceScore: number;
  /** Related service types */
  serviceTypes: string[];
}

// ============================================================================
// VECTOR SEARCH TYPES
// ============================================================================

/**
 * Vector search query parameters
 */
export interface VectorSearchQuery {
  /** The search query text */
  query: string;
  /** Maximum number of results */
  limit: number;
  /** Minimum similarity threshold (0-1) */
  similarityThreshold: number;
  /** Optional metadata filters */
  filters?: {
    contentTypes?: ChunkContentType[];
    categories?: string[];
    hasPricingInfo?: boolean;
    hasZoneInfo?: boolean;
    hasLegalInfo?: boolean;
    serviceTypes?: string[];
  };
  /** Whether to include parent chunks for context */
  includeParentChunks: boolean;
  /** Whether to apply brand masking to results */
  applyBrandMasking: boolean;
}

/**
 * Single vector search result
 */
export interface VectorSearchResult {
  /** The matched chunk */
  chunk: DocumentChunk;
  /** Similarity score (0-1) */
  similarity: number;
  /** Rank in results */
  rank: number;
  /** Brand-masked content (if applied) */
  maskedContent?: string;
  /** Highlighted matching segments */
  highlights?: string[];
}

/**
 * Complete vector search response
 */
export interface VectorSearchResponse {
  /** Search results ordered by relevance */
  results: VectorSearchResult[];
  /** Total chunks searched */
  totalSearched: number;
  /** Search latency in milliseconds */
  latencyMs: number;
  /** Query embedding used (for debugging) */
  queryEmbedding?: number[];
  /** Applied filters */
  appliedFilters: VectorSearchQuery['filters'];
}

// ============================================================================
// HYBRID RAG CONTEXT TYPES
// ============================================================================

/**
 * Context from structured data (SQL/Order lookup)
 */
export interface StructuredContext {
  /** Whether structured data was found */
  hasData: boolean;
  /** Order information if found */
  orderData?: {
    orderId: string;
    status: string;
    lastUpdate: string;
    estimatedDelivery?: string;
    currentLocation?: string;
    isProblematic: boolean;
    problemType?: string;
  };
  /** Tracking information if found */
  trackingData?: {
    trackingNumber: string;
    carrier: string;
    status: string;
    events: Array<{
      timestamp: string;
      location: string;
      description: string;
    }>;
  };
  /** Source query for debugging */
  sourceQuery?: string;
}

/**
 * Context from semantic search (Vector)
 */
export interface SemanticContext {
  /** Whether relevant documents were found */
  hasData: boolean;
  /** Retrieved chunks with relevance */
  chunks: Array<{
    content: string;
    source: string;
    pageNumber: number;
    similarity: number;
    contentType: ChunkContentType;
  }>;
  /** Combined context for prompt injection */
  combinedContext: string;
  /** Topics covered by retrieved chunks */
  coveredTopics: string[];
  /** Total relevance score */
  relevanceScore: number;
}

/**
 * Complete hybrid RAG context
 * Used to pass combined structured and semantic data to prompts
 */
export interface HybridRAGContext {
  /** Original query text */
  query: string;
  /** Detected query intent */
  intent: QueryIntent;
  /** Structured data from SQL/order lookup */
  structuredData: {
    orderInfo?: any;
    customerInfo?: any;
    trackingHistory?: any[];
  } | null;
  /** Semantic search results */
  semanticData: {
    results: VectorSearchResult[];
    context: {
      text: string;
      sources: Array<{
        documentName: string;
        sectionName: string;
        pageNumber: number;
        contentType: string;
        similarity: number;
      }>;
      totalTokens: number;
      hasPricingInfo: boolean;
      hasZoneInfo: boolean;
      hasLegalInfo: boolean;
    };
  } | null;
  /** Combined context string for prompts */
  combinedContext: string;
  /** Data sources used */
  sources: Array<{
    type: 'structured' | 'semantic';
    name: string;
    section?: string;
    page?: number;
  }>;
}

/**
 * Legacy hybrid RAG context (for backward compatibility)
 * @deprecated Use HybridRAGContext instead
 */
export interface HybridRAGContextLegacy {
  /** Query routing decision */
  routing: RoutingDecision;
  /** Structured data context (if applicable) */
  structuredContext: StructuredContext | null;
  /** Semantic search context (if applicable) */
  semanticContext: SemanticContext | null;
  /** Combined context for prompt injection */
  promptInjection: {
    /** System data section (structured) */
    systemData: string;
    /** Knowledge base section (semantic) */
    knowledgeBase: string;
    /** Combined context */
    fullContext: string;
    /** Priority guidance based on data */
    priorityGuidance: string;
    /** Response guidelines */
    responseGuidelines: string;
  };
  /** Whether brand masking was applied */
  brandMaskingApplied: boolean;
  /** Processing metadata */
  metadata: {
    totalLatencyMs: number;
    structuredSearchMs: number;
    vectorSearchMs: number;
    embeddingMs: number;
    sourcesUsed: DataSource[];
  };
}

// ============================================================================
// BRAND MASKING TYPES
// ============================================================================

/**
 * Brand replacement rule
 */
export interface BrandRule {
  /** Original brand name (regex pattern) */
  original: RegExp;
  /** Replacement brand name */
  replacement: string;
  /** Context-aware replacements */
  contextRules?: Array<{
    context: RegExp;
    replacement: string;
  }>;
}

/**
 * Brand masking configuration
 */
export interface BrandMaskingConfig {
  /** Whether brand masking is enabled */
  enabled: boolean;
  /** Brand replacement rules */
  rules: BrandRule[];
  /** Original company name for context */
  sourceCompany: string;
  /** Target company name */
  targetCompany: string;
  /** Preserve URLs */
  preserveUrls: boolean;
  /** Preserve contact info */
  preserveContactInfo: boolean;
}

// ============================================================================
// EMBEDDING TYPES
// ============================================================================

/**
 * Embedding request
 */
export interface EmbeddingRequest {
  /** Text to embed */
  text: string;
  /** Model to use */
  model: 'text-embedding-3-small' | 'text-embedding-3-large' | 'text-embedding-ada-002';
  /** Dimension reduction (if supported) */
  dimensions?: number;
}

/**
 * Embedding response
 */
export interface EmbeddingResponse {
  /** The embedding vector */
  embedding: number[];
  /** Token count */
  tokenCount: number;
  /** Model used */
  model: string;
  /** Processing time */
  latencyMs: number;
}

/**
 * Batch embedding request
 */
export interface BatchEmbeddingRequest {
  /** Texts to embed */
  texts: string[];
  /** Model to use */
  model: EmbeddingRequest['model'];
  /** Dimension reduction */
  dimensions?: number;
  /** Batch size for processing */
  batchSize?: number;
}

/**
 * Batch embedding response
 */
export interface BatchEmbeddingResponse {
  /** Embeddings in order */
  embeddings: number[][];
  /** Total token count */
  totalTokens: number;
  /** Total cost */
  totalCost: number;
  /** Processing time */
  latencyMs: number;
  /** Success count */
  successCount: number;
  /** Failed indices */
  failedIndices: number[];
}

// ============================================================================
// PDF PROCESSING TYPES
// ============================================================================

/**
 * PDF processing options
 */
export interface PDFProcessingOptions {
  /** Target chunk size in tokens */
  targetChunkSize: number;
  /** Overlap between chunks in tokens */
  chunkOverlap: number;
  /** Whether to preserve table structure */
  preserveTables: boolean;
  /** Whether to extract headings as separate chunks */
  extractHeadings: boolean;
  /** Whether to detect and handle lists */
  detectLists: boolean;
  /** Minimum chunk size (skip smaller) */
  minChunkSize: number;
  /** Language for processing */
  language: 'en' | 'tr';
  /** Metadata to attach to all chunks */
  baseMetadata: Partial<ChunkMetadata>;
}

/**
 * PDF processing result
 */
export interface PDFProcessingResult {
  /** Processed chunks */
  chunks: DocumentChunk[];
  /** Processing statistics */
  stats: {
    totalPages: number;
    totalChunks: number;
    totalTokens: number;
    tableChunks: number;
    textChunks: number;
    listChunks: number;
    processingTimeMs: number;
  };
  /** Any errors encountered */
  errors: Array<{
    page: number;
    error: string;
  }>;
  /** Document metadata */
  documentMetadata: {
    title: string;
    author?: string;
    createdAt?: string;
    pageCount: number;
  };
}
