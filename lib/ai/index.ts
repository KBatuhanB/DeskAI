/**
 * AI Module Index with RAG Support
 * 
 * Central export point for all AI-related functionality.
 * 
 * Architecture: Retrieval-Augmented Generation (RAG)
 * ┌─────────────────────────────────────────────────────────────────┐
 * │                     DeskAI RAG Architecture                     │
 * ├─────────────────────────────────────────────────────────────────┤
 * │  RETRIEVAL    │ Entity Extractor + Order Service               │
 * │  AUGMENTATION │ RAG Context Builder + Prompt Injection         │
 * │  GENERATION   │ OpenAI GPT-4o with enriched prompts            │
 * └─────────────────────────────────────────────────────────────────┘
 * 
 * @module lib/ai
 */

// ============================================================================
// OpenAI Client & Configuration
// ============================================================================
export {
  openai,
  openaiProvider,
  rateLimiter,
  AI_MODELS,
  RATE_LIMITS,
  isOpenAIConfigured,
  validateOpenAIConfig,
  parseOpenAIError,
  OpenAIErrorType,
  type ParsedOpenAIError,
} from './openai-client';

// ============================================================================
// Prompt Templates (RAG-Enhanced)
// ============================================================================
export {
  SYSTEM_PROMPT_BASE,
  SYSTEM_PROMPT_SENTIMENT,
  SYSTEM_PROMPT_REPLY,
  SYSTEM_PROMPT_RAG_ANALYSIS,
  getSentimentAnalysisPrompt,
  getPriorityDetectionPrompt,
  getReplyGenerationPrompt,
  getCombinedAnalysisPrompt,
  getRAGSystemMessage,
  type SentimentAnalysisResult,
  type PriorityAnalysisResult,
  type CombinedAnalysisResult,
} from './prompts';

// ============================================================================
// AI Services (RAG-Integrated)
// ============================================================================
export {
  analyzeSentiment,
  detectPriority,
  analyzeTicket,
  generateReply,
  batchAnalyzeTickets,
  healthCheck,
  // RAG Pipeline
  executeRAGPipeline,
  processTicketWithRAG,
  type AIServiceResponse,
} from './services';

// ============================================================================
// Cost Tracking
// ============================================================================
export {
  costTracker,
  AIUsageTracker,
  OPENAI_PRICING,
  estimateTokens,
  formatCost,
  formatCostHuman,
  type UsageRecord,
  type UsageStats,
} from './cost-tracker';

// ============================================================================
// RAG MODULES - Entity Extraction
// ============================================================================
export {
  extractEntities,
  extractOrderIds,
  hasOrderReference,
  formatExtractionSummary,
  // Types
  type ExtractionResult,
  type ExtractedEntity,
  type EntityType,
  type ConfidenceLevel,
} from './entity-extractor';

// ============================================================================
// RAG MODULES - Order Service (Mock Database)
// ============================================================================
export {
  lookupOrder,
  lookupOrders,
  getOrderStatusSummary,
  isUrgentOrder,
  // Types
  type OrderStatus,
  type OrderData,
  type OrderLookupResult,
  type OrderStatusSummary,
} from './order-service';

// ============================================================================
// RAG MODULES - Context Builder
// ============================================================================
export {
  buildRAGContext,
  shouldEscalatePriority,
  formatRAGContextSummary,
  // Types
  type RAGContext,
  type PriorityRecommendation,
  type OrderContext,
  type EntityContext,
} from './rag-context';
// ============================================================================
// Chat Memory System
// ============================================================================
export {
  ChatMemoryManager,
  createChatMemory,
  estimateTokens as estimateMemoryTokens,
  generateMessageId,
  generateSessionId,
  DEFAULT_MEMORY_CONFIG,
  // Types
  type MessageRole,
  type MemoryMessage,
  type MessageMetadata,
  type ConversationSession,
  type MemoryConfig,
  type APIMessage,
  type AddMessageResult,
  type MemoryStats,
} from './memory';