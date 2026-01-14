/**
 * AI Service Layer with Hybrid RAG (Retrieval-Augmented Generation)
 * 
 * Core AI functions for DeskAI system implementing HYBRID RAG pipeline:
 * - Structured RAG: Entity extraction → Order lookup → SQL data
 * - Semantic RAG: Intent analysis → Vector search → Knowledge base
 * 
 * HYBRID RAG ARCHITECTURE:
 * ┌─────────────────────────────────────────────────────────────────────┐
 * │                    HYBRID RAG Pipeline Flow                         │
 * ├─────────────────────────────────────────────────────────────────────┤
 * │  [Customer Message]                                                │
 * │         ↓                                                          │
 * │  [Intent Analysis + Entity Extraction]                             │
 * │         ↓                                                          │
 * │  ┌─────────────────────────────────────────────────────────────┐   │
 * │  │              ROUTING DECISION                               │   │
 * │  │  ┌──────────────────┐  ┌──────────────────┐                │   │
 * │  │  │ STRUCTURED PATH  │  │  SEMANTIC PATH   │                │   │
 * │  │  │ (Order/Tracking) │  │  (Knowledge)     │                │   │
 * │  │  │ → SQL/Entity     │  │  → Vector Search │                │   │
 * │  │  └────────┬─────────┘  └────────┬─────────┘                │   │
 * │  │           ↓                     ↓                          │   │
 * │  │  [Order Data]            [Policy/Pricing]                  │   │
 * │  └───────────────────────────────────────────────────────────┘   │
 * │         ↓                                                          │
 * │  [Context Merge + Brand Masking]                                   │
 * │         ↓                                                          │
 * │  [AI Response Generation with Hybrid Context]                      │
 * └─────────────────────────────────────────────────────────────────────┘
 * 
 * Key Features:
 * - Data-driven priority detection (system data overrides sentiment)
 * - Factual reply generation (no hallucination)
 * - Entity extraction from customer messages
 * - Semantic search for policy/pricing questions
 * - Brand masking (FedEx → NovaLogistics)
 * - Intent-aware routing between structured and semantic sources
 * 
 * @module lib/ai/services
 */

import { z } from 'zod';
import {
  openai,
  rateLimiter,
  AI_MODELS,
  validateOpenAIConfig,
  parseOpenAIError,
  OpenAIErrorType,
} from './openai-client';
import {
  getSentimentAnalysisPrompt,
  getPriorityDetectionPrompt,
  getReplyGenerationPrompt,
  getCombinedAnalysisPrompt,
  getRAGSystemMessage,
  getHybridRAGReplyPrompt,
  getKnowledgeRAGReplyPrompt,
  getComplexQueryPrompt,
  getHybridRAGSystemMessage,
  buildMinimalContext,
  SYSTEM_PROMPT_SENTIMENT,
  SYSTEM_PROMPT_REPLY,
  SYSTEM_PROMPT_HYBRID_RAG,
  type SentimentAnalysisResult,
  type PriorityAnalysisResult,
  type CombinedAnalysisResult,
} from './prompts';
import { costTracker, estimateTokens } from './cost-tracker';

// RAG Module Imports
import { extractEntities, type ExtractionResult } from './entity-extractor';
import { lookupOrder, type OrderData } from './order-service';
import { buildRAGContext, type RAGContext, type EntityContext } from './rag-context';

// Hybrid RAG Module Imports (Vector Search)
import {
  analyzeQueryIntent,
  shouldUseStructuredSearch,
  shouldUseSemanticSearch,
  semanticSearch,
  buildHybridContext,
  applyBrandMasking,
  DEFAULT_BRAND_CONFIG,
  type QueryIntent,
  type RoutingDecision,
  type HybridRAGContext,
  type SemanticSearchResponse,
} from './vector';

// ============================================================================
// ZOD SCHEMAS FOR RESPONSE VALIDATION
// ============================================================================

const SentimentSchema = z.object({
  sentiment: z.enum(['angry', 'neutral', 'satisfied', 'potential']),
  confidence: z.number().min(0).max(1),
  reasoning: z.string().optional(),
});

const PrioritySchema = z.object({
  priority: z.enum(['urgent', 'high', 'normal', 'low']),
  confidence: z.number().min(0).max(1),
  reasoning: z.string().optional(),
  dataFactorsConsidered: z.array(z.string()).optional(),
  sentimentOverridden: z.boolean().optional(),
});

const CombinedAnalysisSchema = z.object({
  sentiment: z.enum(['angry', 'neutral', 'satisfied', 'potential']),
  priority: z.enum(['urgent', 'high', 'normal', 'low']),
  confidence: z.number().min(0).max(1),
  keywords: z.array(z.string()),
  summary: z.string(),
  dataFactors: z.array(z.string()).optional(),
  sentimentWasOverridden: z.boolean().optional(),
  systemDataUsed: z.boolean().optional(),
});

// ============================================================================
// SERVICE RESPONSE TYPES
// ============================================================================

export interface AIServiceResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  usage?: {
    inputTokens: number;
    outputTokens: number;
    cost: number;
    latencyMs: number;
  };
  // RAG metadata for debugging and transparency
  ragMetadata?: {
    entitiesExtracted: EntityContext;
    ordersRetrieved: number;
    contextInjected: boolean;
    priorityOverridden: boolean;
  };
  // Hybrid RAG metadata
  hybridMetadata?: {
    intent: QueryIntent;
    routingDecision: RoutingDecision;
    usedStructuredSearch: boolean;
    usedSemanticSearch: boolean;
    semanticResultCount: number;
    brandMaskingApplied: boolean;
  };
}

// ============================================================================
// RAG PIPELINE FUNCTION
// ============================================================================

/**
 * Execute the full RAG pipeline for a customer message
 * 
 * This is the core RAG implementation that:
 * 1. Extracts entities (Order IDs, tracking numbers)
 * 2. Retrieves data from the order service
 * 3. Builds context for prompt injection
 * 
 * @param customerMessage - The customer's message to process
 * @returns RAG context for prompt augmentation
 * 
 * @example
 * ```ts
 * const ragContext = await executeRAGPipeline("Where is order ORD-12345?");
 * // ragContext.hasSystemData = true
 * // ragContext.orderContext.status = 'IN_TRANSIT'
 * // ragContext.promptInjection.systemDataSection = '...'
 * ```
 */
export async function executeRAGPipeline(
  customerMessage: string
): Promise<RAGContext> {
  // Step 1: EXTRACT - Identify entities in the message
  const extractionResult = extractEntities(customerMessage);
  
  // Debug: Entity extraction sonuçları
  console.log('[RAG Pipeline] Entity extraction:', {
    primaryOrderId: extractionResult.primaryOrderId,
    allOrderIds: extractionResult.byType.ORDER_ID?.map(e => e.normalizedValue) || [],
    entitiesFound: extractionResult.entities.length,
  });
  
  // Step 2: RETRIEVE - Look up order data from database
  let orderData: OrderData | null = null;
  
  if (extractionResult.primaryOrderId) {
    // Query database for the primary order ID
    console.log('[RAG Pipeline] Looking up order:', extractionResult.primaryOrderId);
    const lookupResult = await lookupOrder(extractionResult.primaryOrderId);
    
    console.log('[RAG Pipeline] Order lookup result:', {
      success: lookupResult.success,
      found: !!lookupResult.order,
      error: lookupResult.error,
      orderId: lookupResult.order?.orderId,
      status: lookupResult.order?.status,
    });
    
    if (lookupResult.success && lookupResult.order) {
      orderData = lookupResult.order;
    }
  } else {
    console.log('[RAG Pipeline] No order ID extracted from message');
  }
  
  // Step 3: AUGMENT - Build context for prompt injection
  const ragContext = buildRAGContext(extractionResult, orderData, customerMessage);
  
  console.log('[RAG Pipeline] Final context:', {
    hasSystemData: ragContext.hasSystemData,
    hasOrderContext: !!ragContext.orderContext,
  });
  
  return ragContext;
}

// ============================================================================
// HYBRID RAG PIPELINE (Structured + Semantic)
// ============================================================================

/**
 * Execute the HYBRID RAG pipeline combining structured and semantic search
 * 
 * This is the enhanced RAG implementation that:
 * 1. Analyzes query intent (tracking, policy, pricing, etc.)
 * 2. Routes to appropriate data sources
 * 3. For structured queries: Entity extraction + Order lookup
 * 4. For semantic queries: Vector search in knowledge base
 * 5. Merges context from both sources when needed
 * 6. Applies brand masking to all retrieved content
 * 
 * @param customerMessage - The customer's message to process
 * @returns Hybrid RAG context with structured and semantic data
 * 
 * @example
 * ```ts
 * const hybridContext = await executeHybridRAGPipeline(
 *   "Where is order ORD-12345 and what's your return policy?"
 * );
 * // hybridContext.structuredData = { orderInfo: {...} }
 * // hybridContext.semanticData = { results: [...], context: {...} }
 * ```
 */
export async function executeHybridRAGPipeline(
  customerMessage: string
): Promise<{
  hybridContext: HybridRAGContext;
  routingDecision: RoutingDecision;
  structuredRAGContext: RAGContext;
}> {
  // Step 1: ANALYZE - Determine query intent and routing
  const routingDecision = analyzeQueryIntent(customerMessage);
  
  // Step 2: Execute STRUCTURED pipeline if needed (orders, tracking)
  let structuredRAGContext = await executeRAGPipeline(customerMessage);
  let structuredData: any = null;
  
  // Debug: Log structured search results
  console.log('[HybridRAG] Structured context:', {
    hasSystemData: structuredRAGContext.hasSystemData,
    orderFound: !!structuredRAGContext.orderContext,
    orderId: structuredRAGContext.orderContext?.orderId || 'none',
  });
  
  if (shouldUseStructuredSearch(routingDecision)) {
    // Structured data is already in RAG context
    if (structuredRAGContext.hasSystemData && structuredRAGContext.orderContext) {
      structuredData = {
        orderInfo: structuredRAGContext.orderContext,
        customerInfo: structuredRAGContext.orderContext.customerInfo,
        trackingInfo: structuredRAGContext.orderContext.trackingInfo,
      };
      console.log('[HybridRAG] Structured data prepared:', {
        orderId: structuredData.orderInfo?.orderId,
        status: structuredData.orderInfo?.status,
      });
    }
  }
  
  // Step 3: Execute SEMANTIC pipeline if needed (policies, pricing, procedures)
  let semanticResponse: SemanticSearchResponse | null = null;
  
  if (shouldUseSemanticSearch(routingDecision)) {
    try {
      semanticResponse = await semanticSearch(
        customerMessage,
        routingDecision.intent,
        {
          applyBrandMasking: true,
          rerank: true,
          includeAdjacentChunks: routingDecision.intent === 'POLICY_INQUIRY',
        }
      );
    } catch (error) {
      console.warn('[HybridRAG] Semantic search failed, continuing with structured only:', error);
    }
  }
  
  // Step 4: BUILD - Merge contexts
  const hybridContext = buildHybridContext(
    semanticResponse,
    structuredData || {},
    routingDecision.intent
  );
  
  // Update query in context
  hybridContext.query = customerMessage;
  
  return {
    hybridContext,
    routingDecision,
    structuredRAGContext,
  };
}

// ============================================================================
// RAG-ENHANCED SENTIMENT ANALYSIS
// ============================================================================

/**
 * Analyze customer message sentiment using AI with RAG context
 * 
 * Sentiment is still based on customer TONE, but RAG context
 * helps the AI better understand the situation.
 * 
 * @param customerMessage - The customer's message text
 * @param ticketId - Optional ticket ID for tracking
 * @returns Sentiment analysis result with confidence score
 * 
 * @example
 * ```ts
 * const result = await analyzeSentiment("Where is my package ORD-12345? It's been 5 days!");
 * // result.data = { sentiment: 'angry', confidence: 0.92 }
 * // result.ragMetadata.ordersRetrieved = 1
 * ```
 */
export async function analyzeSentiment(
  customerMessage: string,
  ticketId?: string
): Promise<AIServiceResponse<SentimentAnalysisResult>> {
  try {
    validateOpenAIConfig();

    // Execute RAG pipeline
    const ragContext = await executeRAGPipeline(customerMessage);
    
    // Start cost tracking
    const trackingId = costTracker.startTracking('gpt-4o-mini', 'sentiment', ticketId);

    // Execute with rate limiting - now with RAG context
    const response = await rateLimiter(async () => {
      return openai.chat.completions.create({
        model: AI_MODELS.FAST,
        messages: [
          { role: 'system', content: getRAGSystemMessage('sentiment', ragContext) },
          { role: 'user', content: getSentimentAnalysisPrompt(customerMessage, ragContext) },
        ],
        temperature: 0.3,
        max_tokens: 100,
        response_format: { type: 'json_object' },
      });
    });

    // Parse response
    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error('Empty response from OpenAI');
    }

    const parsed = JSON.parse(content);
    const validated = SentimentSchema.parse(parsed);

    // End tracking
    const usage = costTracker.endTracking(
      trackingId,
      response.usage?.prompt_tokens || estimateTokens(customerMessage),
      response.usage?.completion_tokens || estimateTokens(content),
      true
    );

    return {
      success: true,
      data: validated,
      usage: usage ? {
        inputTokens: usage.inputTokens,
        outputTokens: usage.outputTokens,
        cost: usage.cost,
        latencyMs: usage.latencyMs,
      } : undefined,
      ragMetadata: {
        entitiesExtracted: ragContext.extractedEntities,
        ordersRetrieved: ragContext.orderContext ? 1 : 0,
        contextInjected: ragContext.hasSystemData,
        priorityOverridden: false,
      },
    };
  } catch (error) {
    console.error('[analyzeSentiment] Error:', error);
    const parsedError = parseOpenAIError(error);

    return {
      success: false,
      error: parsedError.message,
    };
  }
}

// ============================================================================
// RAG-ENHANCED PRIORITY DETECTION
// ============================================================================

/**
 * Detect ticket priority using DATA-DRIVEN analysis
 * 
 * This is where RAG makes the biggest impact:
 * - System data (LOST, DELAYED) can OVERRIDE sentiment
 * - A polite customer with a LOST package gets URGENT priority
 * - An angry customer with a DELIVERED package gets NORMAL priority
 * 
 * @param customerMessage - The customer's message text
 * @param sentiment - Previously detected sentiment
 * @param ticketId - Optional ticket ID for tracking
 * @param ragContext - Optional pre-computed RAG context
 * @returns Priority level with confidence score and override info
 */
export async function detectPriority(
  customerMessage: string,
  sentiment: string,
  ticketId?: string,
  ragContext?: RAGContext
): Promise<AIServiceResponse<PriorityAnalysisResult>> {
  try {
    validateOpenAIConfig();

    // Use provided RAG context or compute new one
    const context = ragContext || await executeRAGPipeline(customerMessage);
    
    const trackingId = costTracker.startTracking('gpt-4o-mini', 'priority', ticketId);

    const response = await rateLimiter(async () => {
      return openai.chat.completions.create({
        model: AI_MODELS.FAST,
        messages: [
          { role: 'system', content: getRAGSystemMessage('priority', context) },
          { role: 'user', content: getPriorityDetectionPrompt(customerMessage, sentiment, context) },
        ],
        temperature: 0.3,
        max_tokens: 120,
        response_format: { type: 'json_object' },
      });
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error('Empty response from OpenAI');
    }

    const parsed = JSON.parse(content);
    const validated = PrioritySchema.parse(parsed);

    const usage = costTracker.endTracking(
      trackingId,
      response.usage?.prompt_tokens || 0,
      response.usage?.completion_tokens || 0,
      true
    );

    // Check if priority was overridden by system data
    const priorityWasOverridden = context.priorityRecommendation.overridesSentiment || 
                                   validated.sentimentOverridden || false;

    return {
      success: true,
      data: {
        ...validated,
        sentimentOverridden: priorityWasOverridden,
      },
      usage: usage ? {
        inputTokens: usage.inputTokens,
        outputTokens: usage.outputTokens,
        cost: usage.cost,
        latencyMs: usage.latencyMs,
      } : undefined,
      ragMetadata: {
        entitiesExtracted: context.extractedEntities,
        ordersRetrieved: context.orderContext ? 1 : 0,
        contextInjected: context.hasSystemData,
        priorityOverridden: priorityWasOverridden,
      },
    };
  } catch (error) {
    console.error('[detectPriority] Error:', error);
    const parsedError = parseOpenAIError(error);

    return {
      success: false,
      error: parsedError.message,
    };
  }
}

// ============================================================================
// RAG-ENHANCED COMBINED ANALYSIS (Cost Optimized)
// ============================================================================

/**
 * Analyze sentiment and priority in a single API call with RAG
 * 
 * Most efficient approach for production:
 * - Single API call for both sentiment and priority
 * - Full RAG pipeline with entity extraction and data retrieval
 * - System data overrides sentiment when appropriate
 * 
 * @param customerMessage - The customer's message text
 * @param ticketId - Optional ticket ID for tracking
 * @returns Combined analysis with RAG metadata
 */
export async function analyzeTicket(
  customerMessage: string,
  ticketId?: string
): Promise<AIServiceResponse<CombinedAnalysisResult>> {
  try {
    validateOpenAIConfig();

    // Check daily limit
    if (costTracker.isDailyLimitExceeded()) {
      return {
        success: false,
        error: 'Daily API cost limit exceeded. Please try again tomorrow.',
      };
    }

    // Execute RAG pipeline FIRST
    const ragContext = await executeRAGPipeline(customerMessage);
    
    const trackingId = costTracker.startTracking('gpt-4o-mini', 'analysis', ticketId);

    const response = await rateLimiter(async () => {
      return openai.chat.completions.create({
        model: AI_MODELS.FAST,
        messages: [
          { role: 'system', content: getRAGSystemMessage('combined', ragContext) },
          { role: 'user', content: getCombinedAnalysisPrompt(customerMessage, ragContext) },
        ],
        temperature: 0.3,
        max_tokens: 200,
        response_format: { type: 'json_object' },
      });
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error('Empty response from OpenAI');
    }

    const parsed = JSON.parse(content);
    const validated = CombinedAnalysisSchema.parse(parsed);

    const usage = costTracker.endTracking(
      trackingId,
      response.usage?.prompt_tokens || 0,
      response.usage?.completion_tokens || 0,
      true
    );

    // Check if priority was overridden
    const priorityWasOverridden = ragContext.priorityRecommendation.overridesSentiment ||
                                   validated.sentimentWasOverridden || false;

    return {
      success: true,
      data: {
        ...validated,
        systemDataUsed: ragContext.hasSystemData,
        sentimentWasOverridden: priorityWasOverridden,
      },
      usage: usage ? {
        inputTokens: usage.inputTokens,
        outputTokens: usage.outputTokens,
        cost: usage.cost,
        latencyMs: usage.latencyMs,
      } : undefined,
      ragMetadata: {
        entitiesExtracted: ragContext.extractedEntities,
        ordersRetrieved: ragContext.orderContext ? 1 : 0,
        contextInjected: ragContext.hasSystemData,
        priorityOverridden: priorityWasOverridden,
      },
    };
  } catch (error) {
    console.error('[analyzeTicket] Error:', error);
    const parsedError = parseOpenAIError(error);

    return {
      success: false,
      error: parsedError.message,
    };
  }
}

// ============================================================================
// RAG-ENHANCED REPLY GENERATION
// ============================================================================

/**
 * Generate AI-powered customer support reply with FACTUAL data
 * 
 * This is the most critical RAG function:
 * - Replies are based on REAL order data (no hallucination)
 * - AI references actual tracking numbers and statuses
 * - If no data found, AI asks for order number instead of guessing
 * 
 * @param params - Reply generation parameters
 * @returns Generated reply text with RAG metadata
 */
export async function generateReply(params: {
  customerMessage: string;
  customerName: string;
  sentiment: string;
  priority: string;
  ticketStatus: string;
  ticketId?: string;
}): Promise<AIServiceResponse<string>> {
  try {
    validateOpenAIConfig();

    // Check daily limit
    if (costTracker.isDailyLimitExceeded()) {
      return {
        success: false,
        error: 'Daily API cost limit exceeded. Please try again tomorrow.',
      };
    }

    // Execute RAG pipeline to get real order data
    const ragContext = await executeRAGPipeline(params.customerMessage);
    
    const trackingId = costTracker.startTracking('gpt-4o-mini', 'reply', params.ticketId);

    const response = await rateLimiter(async () => {
      return openai.chat.completions.create({
        model: AI_MODELS.PRIMARY,
        messages: [
          { role: 'system', content: getRAGSystemMessage('reply', ragContext) },
          { role: 'user', content: getReplyGenerationPrompt(params, ragContext) },
        ],
        temperature: 0.7,
        max_tokens: 300,
      });
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error('Empty response from OpenAI');
    }

    const usage = costTracker.endTracking(
      trackingId,
      response.usage?.prompt_tokens || 0,
      response.usage?.completion_tokens || 0,
      true
    );

    return {
      success: true,
      data: content.trim(),
      usage: usage ? {
        inputTokens: usage.inputTokens,
        outputTokens: usage.outputTokens,
        cost: usage.cost,
        latencyMs: usage.latencyMs,
      } : undefined,
      ragMetadata: {
        entitiesExtracted: ragContext.extractedEntities,
        ordersRetrieved: ragContext.orderContext ? 1 : 0,
        contextInjected: ragContext.hasSystemData,
        priorityOverridden: ragContext.priorityRecommendation.overridesSentiment,
      },
    };
  } catch (error) {
    console.error('[generateReply] Error:', error);
    const parsedError = parseOpenAIError(error);

    return {
      success: false,
      error: parsedError.message,
    };
  }
}

// ============================================================================
// HYBRID RAG-ENHANCED REPLY GENERATION
// ============================================================================

/**
 * Generate AI-powered reply using HYBRID RAG (structured + semantic)
 * 
 * This is the enhanced reply generation that:
 * - Uses order data for tracking/status questions
 * - Uses knowledge base for policy/pricing questions
 * - Combines both for complex multi-intent queries
 * - Applies brand masking to all content
 * 
 * @param params - Reply generation parameters
 * @returns Generated reply with brand masking and hybrid context
 */
export async function generateHybridReply(params: {
  customerMessage: string;
  customerName: string;
  sentiment: string;
  priority: string;
  ticketStatus: string;
  ticketId?: string;
}): Promise<AIServiceResponse<string>> {
  try {
    validateOpenAIConfig();

    if (costTracker.isDailyLimitExceeded()) {
      return {
        success: false,
        error: 'Daily API cost limit exceeded. Please try again tomorrow.',
      };
    }

    // Execute HYBRID RAG pipeline
    const { hybridContext, routingDecision, structuredRAGContext } = 
      await executeHybridRAGPipeline(params.customerMessage);
    
    const trackingId = costTracker.startTracking('gpt-4o', 'reply', params.ticketId); // Using 'reply' for hybrid replies

    // Determine which prompt template to use based on routing
    let prompt: string;
    let systemMessage: string;
    
    const hasStructured = hybridContext.structuredData && 
      (hybridContext.structuredData.orderInfo || (hybridContext.structuredData.trackingHistory?.length ?? 0) > 0);
    const hasSemantic = hybridContext.semanticData && 
      hybridContext.semanticData.results.length > 0;

    if (hasStructured && hasSemantic) {
      // BOTH sources - use hybrid prompt
      prompt = getHybridRAGReplyPrompt(
        {
          customerMessage: params.customerMessage,
          customerName: params.customerName,
          sentiment: params.sentiment,
          priority: params.priority,
          intent: routingDecision.intent,
        },
        hybridContext
      );
      systemMessage = getHybridRAGSystemMessage(
        routingDecision.intent,
        true,
        true
      );
    } else if (hasSemantic) {
      // SEMANTIC only - policy/pricing/procedure question
      const sources = hybridContext.semanticData!.context.sources.map(s => ({
        documentName: s.documentName,
        sectionName: s.sectionName,
      }));
      prompt = getKnowledgeRAGReplyPrompt(
        {
          customerMessage: params.customerMessage,
          customerName: params.customerName,
          intent: routingDecision.intent,
        },
        hybridContext.semanticData!.context.text,
        sources
      );
      systemMessage = getHybridRAGSystemMessage(
        routingDecision.intent,
        false,
        true
      );
    } else {
      // STRUCTURED only or NO context - use original approach
      prompt = getReplyGenerationPrompt(params, structuredRAGContext);
      systemMessage = getRAGSystemMessage('reply', structuredRAGContext);
    }

    const response = await rateLimiter(async () => {
      return openai.chat.completions.create({
        model: AI_MODELS.PRIMARY,
        messages: [
          { role: 'system', content: systemMessage },
          { role: 'user', content: prompt },
        ],
        temperature: 0.7,
        max_tokens: 400,
      });
    });

    let content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error('Empty response from OpenAI');
    }

    // CRITICAL: Apply brand masking to the final response
    content = applyBrandMasking(content.trim(), DEFAULT_BRAND_CONFIG);

    const usage = costTracker.endTracking(
      trackingId,
      response.usage?.prompt_tokens || 0,
      response.usage?.completion_tokens || 0,
      true
    );

    return {
      success: true,
      data: content,
      usage: usage ? {
        inputTokens: usage.inputTokens,
        outputTokens: usage.outputTokens,
        cost: usage.cost,
        latencyMs: usage.latencyMs,
      } : undefined,
      ragMetadata: {
        entitiesExtracted: structuredRAGContext.extractedEntities,
        ordersRetrieved: structuredRAGContext.orderContext ? 1 : 0,
        contextInjected: structuredRAGContext.hasSystemData || (hasSemantic ?? false),
        priorityOverridden: structuredRAGContext.priorityRecommendation.overridesSentiment,
      },
      hybridMetadata: {
        intent: routingDecision.intent,
        routingDecision,
        usedStructuredSearch: shouldUseStructuredSearch(routingDecision),
        usedSemanticSearch: shouldUseSemanticSearch(routingDecision),
        semanticResultCount: hybridContext.semanticData?.results.length || 0,
        brandMaskingApplied: true,
      },
    };
  } catch (error) {
    console.error('[generateHybridReply] Error:', error);
    const parsedError = parseOpenAIError(error);

    return {
      success: false,
      error: parsedError.message,
    };
  }
}

// ============================================================================
// FULL HYBRID RAG WORKFLOW (All-in-One)
// ============================================================================

/**
 * Complete HYBRID RAG-enhanced ticket processing workflow
 * 
 * This function provides the complete hybrid RAG pipeline in one call:
 * 1. Analyze intent and route query
 * 2. Extract entities from customer message
 * 3. Retrieve order data (if applicable)
 * 4. Search knowledge base (if applicable)
 * 5. Merge contexts with brand masking
 * 6. Analyze sentiment and priority
 * 7. Generate reply with hybrid context
 * 
 * @param params - Workflow parameters
 * @returns Complete analysis with hybrid context
 */
export async function processTicketWithHybridRAG(params: {
  customerMessage: string;
  customerName: string;
  ticketId?: string;
  ticketStatus?: string;
  generateReplyFlag?: boolean;
}): Promise<{
  success: boolean;
  analysis?: CombinedAnalysisResult;
  reply?: string;
  hybridContext?: HybridRAGContext;
  routingDecision?: RoutingDecision;
  error?: string;
}> {
  try {
    // Step 1-4: Execute Hybrid RAG pipeline
    const { hybridContext, routingDecision, structuredRAGContext } = 
      await executeHybridRAGPipeline(params.customerMessage);
    
    // Step 5-6: Combined analysis (still uses structured RAG context)
    const analysisResult = await analyzeTicket(params.customerMessage, params.ticketId);
    
    if (!analysisResult.success || !analysisResult.data) {
      return {
        success: false,
        error: analysisResult.error,
      };
    }
    
    // Step 7: Optional hybrid reply generation
    let reply: string | undefined;
    
    if (params.generateReplyFlag) {
      const replyResult = await generateHybridReply({
        customerMessage: params.customerMessage,
        customerName: params.customerName,
        sentiment: analysisResult.data.sentiment,
        priority: analysisResult.data.priority,
        ticketStatus: params.ticketStatus || 'open',
        ticketId: params.ticketId,
      });
      
      if (replyResult.success && replyResult.data) {
        reply = replyResult.data;
      }
    }
    
    return {
      success: true,
      analysis: analysisResult.data,
      reply,
      hybridContext,
      routingDecision,
    };
  } catch (error) {
    console.error('[processTicketWithHybridRAG] Error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Complete RAG-enhanced ticket processing workflow
 * 
 * This function provides the complete RAG pipeline in one call:
 * 1. Extract entities from customer message
 * 2. Retrieve order data from database
 * 3. Build context for prompt injection
 * 4. Analyze sentiment (based on tone)
 * 5. Detect priority (data-driven)
 * 6. Optionally generate reply (if requested)
 * 
 * NOTE: For hybrid RAG with semantic search, use processTicketWithHybridRAG()
 * 
 * @param params - Workflow parameters
 * @returns Complete analysis with optional reply
 */
export async function processTicketWithRAG(params: {
  customerMessage: string;
  customerName: string;
  ticketId?: string;
  ticketStatus?: string;
  generateReplyFlag?: boolean;
}): Promise<{
  success: boolean;
  analysis?: CombinedAnalysisResult;
  reply?: string;
  ragContext?: RAGContext;
  error?: string;
}> {
  try {
    // Step 1-3: Execute RAG pipeline
    const ragContext = await executeRAGPipeline(params.customerMessage);
    
    // Step 4-5: Combined analysis with RAG
    const analysisResult = await analyzeTicket(params.customerMessage, params.ticketId);
    
    if (!analysisResult.success || !analysisResult.data) {
      return {
        success: false,
        error: analysisResult.error,
      };
    }
    
    // Step 6: Optional reply generation
    let reply: string | undefined;
    
    if (params.generateReplyFlag) {
      const replyResult = await generateReply({
        customerMessage: params.customerMessage,
        customerName: params.customerName,
        sentiment: analysisResult.data.sentiment,
        priority: analysisResult.data.priority,
        ticketStatus: params.ticketStatus || 'open',
        ticketId: params.ticketId,
      });
      
      if (replyResult.success && replyResult.data) {
        reply = replyResult.data;
      }
    }
    
    return {
      success: true,
      analysis: analysisResult.data,
      reply,
      ragContext,
    };
  } catch (error) {
    console.error('[processTicketWithRAG] Error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// ============================================================================
// BATCH PROCESSING WITH RAG
// ============================================================================

/**
 * Process multiple tickets for sentiment/priority analysis with RAG
 * Each ticket gets full RAG pipeline treatment
 * 
 * @param tickets - Array of tickets to process
 * @returns Array of analysis results with RAG metadata
 */
export async function batchAnalyzeTickets(
  tickets: Array<{ id: string; message: string }>
): Promise<Array<{ id: string; result: AIServiceResponse<CombinedAnalysisResult> }>> {
  const results: Array<{ id: string; result: AIServiceResponse<CombinedAnalysisResult> }> = [];

  // Process in batches to respect rate limits
  for (const ticket of tickets) {
    const result = await analyzeTicket(ticket.message, ticket.id);
    results.push({ id: ticket.id, result });

    // Small delay between requests to avoid rate limits
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  return results;
}

// ============================================================================
// HEALTH CHECK
// ============================================================================

/**
 * Test OpenAI connectivity and configuration
 * @returns Health check result
 */
export async function healthCheck(): Promise<{
  configured: boolean;
  connected: boolean;
  error?: string;
}> {
  try {
    validateOpenAIConfig();

    // Simple API test
    const response = await openai.chat.completions.create({
      model: AI_MODELS.FAST,
      messages: [{ role: 'user', content: 'Respond with: OK' }],
      max_tokens: 5,
    });

    return {
      configured: true,
      connected: response.choices[0]?.message?.content?.includes('OK') || false,
    };
  } catch (error) {
    const parsedError = parseOpenAIError(error);
    return {
      configured: parsedError.type !== OpenAIErrorType.AUTHENTICATION,
      connected: false,
      error: parsedError.message,
    };
  }
}
