/**
 * RAG Context Builder Module
 * 
 * Implements the "Augmentation" part of RAG (Retrieval-Augmented Generation).
 * Takes retrieved data (orders, customer info) and builds structured context
 * that gets injected into AI prompts.
 * 
 * This is the bridge between raw database data and AI-ready context.
 * It transforms business data into natural language context that helps
 * the AI make informed, data-driven decisions.
 * 
 * Architecture:
 * [Entity Extraction] -> [Order Service] -> [RAG Context Builder] -> [AI Prompts]
 * 
 * @module lib/ai/rag-context
 */

import { z } from 'zod';
import { OrderData, OrderStatusSummary, getOrderStatusSummary, isUrgentOrder } from './order-service';
import { ExtractionResult } from './entity-extractor';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

/**
 * Severity level for context-based priority override
 */
export type ContextSeverity = 'NONE' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

/**
 * Priority recommendation based on data analysis
 */
export interface PriorityRecommendation {
  suggestedPriority: 'low' | 'normal' | 'high' | 'urgent';
  confidence: number;
  reasoning: string;
  dataFactors: string[];
  overridesSentiment: boolean;
}

/**
 * Complete RAG context for AI prompts
 */
export interface RAGContext {
  // Whether we have system data to inject
  hasSystemData: boolean;
  
  // Order-related context
  orderContext: OrderContext | null;
  
  // Entity extraction results
  extractedEntities: EntityContext;
  
  // Priority recommendation based on data
  priorityRecommendation: PriorityRecommendation;
  
  // Formatted context strings for prompt injection
  promptInjection: {
    systemDataSection: string;
    factualContext: string;
    priorityGuidance: string;
    replyGuidelines: string;
  };
  
  // Metadata
  metadata: {
    contextBuiltAt: Date;
    dataSourcesUsed: string[];
    processingTimeMs: number;
  };
}

/**
 * Order-specific context
 */
export interface OrderContext {
  orderId: string;
  status: string;
  statusSummary: OrderStatusSummary;
  isProblematic: boolean;
  delayInfo: {
    isDelayed: boolean;
    delayDays: number;
    reason: string | null;
  };
  trackingInfo: {
    hasTracking: boolean;
    trackingNumber: string | null;
    lastLocation: string | null;
    lastUpdate: Date | null;
  };
  deliveryInfo: {
    estimatedDelivery: Date | null;
    actualDelivery: Date | null;
    isOverdue: boolean;
  };
  customerInfo: {
    name: string;
    deliveryAddress: string;
  };
}

/**
 * Entity extraction context
 */
export interface EntityContext {
  hasOrderId: boolean;
  orderIds: string[];
  hasTrackingNumber: boolean;
  trackingNumbers: string[];
  hasDates: boolean;
  dates: string[];
  totalEntitiesFound: number;
}

// ============================================================================
// CORE CONTEXT BUILDING FUNCTIONS
// ============================================================================

/**
 * Build complete RAG context from extraction results and order data
 * 
 * This is the main function that orchestrates context building.
 * It combines entity extraction results with retrieved order data
 * to create a comprehensive context for AI prompts.
 * 
 * @param extractionResult - Results from entity extraction
 * @param orderData - Retrieved order data (if any)
 * @param customerMessage - Original customer message for analysis
 * @returns Complete RAGContext object
 * 
 * @example
 * const context = buildRAGContext(
 *   extractEntities(message),
 *   await lookupOrder(orderId),
 *   message
 * );
 * // Use context.promptInjection in AI calls
 */
export function buildRAGContext(
  extractionResult: ExtractionResult,
  orderData: OrderData | null,
  customerMessage: string
): RAGContext {
  const startTime = performance.now();
  const dataSources: string[] = [];

  // Build entity context
  const entityContext = buildEntityContext(extractionResult);
  if (extractionResult.entities.length > 0) {
    dataSources.push('ENTITY_EXTRACTION');
  }

  // Build order context (if we have order data)
  let orderContext: OrderContext | null = null;
  if (orderData) {
    orderContext = buildOrderContext(orderData);
    dataSources.push('ORDER_DATABASE');
  }

  // Generate priority recommendation based on all data
  const priorityRecommendation = generatePriorityRecommendation(
    orderData,
    extractionResult,
    customerMessage
  );

  // Build prompt injection strings
  const promptInjection = buildPromptInjection(
    orderContext,
    entityContext,
    priorityRecommendation,
    customerMessage
  );

  return {
    hasSystemData: orderContext !== null,
    orderContext,
    extractedEntities: entityContext,
    priorityRecommendation,
    promptInjection,
    metadata: {
      contextBuiltAt: new Date(),
      dataSourcesUsed: dataSources,
      processingTimeMs: performance.now() - startTime,
    },
  };
}

/**
 * Build entity context from extraction results
 */
function buildEntityContext(extractionResult: ExtractionResult): EntityContext {
  return {
    hasOrderId: extractionResult.byType.ORDER_ID.length > 0,
    orderIds: extractionResult.byType.ORDER_ID.map(e => e.normalizedValue),
    hasTrackingNumber: extractionResult.byType.TRACKING_NUMBER.length > 0,
    trackingNumbers: extractionResult.byType.TRACKING_NUMBER.map(e => e.normalizedValue),
    hasDates: extractionResult.byType.DATE.length > 0,
    dates: extractionResult.byType.DATE.map(e => e.normalizedValue),
    totalEntitiesFound: extractionResult.entities.length,
  };
}

/**
 * Build order context from order data
 */
function buildOrderContext(order: OrderData): OrderContext {
  const statusSummary = getOrderStatusSummary(order);
  const lastTracking = order.trackingHistory && order.trackingHistory.length > 0
    ? order.trackingHistory[order.trackingHistory.length - 1]
    : null;
  
  // Check if delivery is overdue
  const isOverdue = order.estimatedDelivery 
    ? new Date() > order.estimatedDelivery && !order.actualDelivery
    : false;

  return {
    orderId: order.orderId,
    status: order.status,
    statusSummary,
    isProblematic: statusSummary.isProblematic,
    delayInfo: {
      isDelayed: order.isDelayed,
      delayDays: order.delayDays,
      reason: order.delayReason,
    },
    trackingInfo: {
      hasTracking: !!order.trackingNumber,
      trackingNumber: order.trackingNumber,
      lastLocation: lastTracking?.location || null,
      lastUpdate: lastTracking?.timestamp || null,
    },
    deliveryInfo: {
      estimatedDelivery: order.estimatedDelivery,
      actualDelivery: order.actualDelivery,
      isOverdue,
    },
    customerInfo: {
      name: order.customerName,
      deliveryAddress: order.deliveryAddress || 'Unknown',
    },
  };
}

// ============================================================================
// PRIORITY RECOMMENDATION ENGINE
// ============================================================================

/**
 * Generate priority recommendation based on data analysis
 * 
 * This implements the "smart" priority detection that considers
 * both the customer's tone AND the actual system data.
 * 
 * Key Logic:
 * - LOST orders are ALWAYS urgent, regardless of customer tone
 * - DELAYED > 7 days is HIGH priority minimum
 * - DELAYED > 3 days is MEDIUM priority minimum
 * - Multiple issues compound the severity
 */
function generatePriorityRecommendation(
  orderData: OrderData | null,
  extractionResult: ExtractionResult,
  customerMessage: string
): PriorityRecommendation {
  const dataFactors: string[] = [];
  let basePriority: 'low' | 'normal' | 'high' | 'urgent' = 'normal';
  let confidence = 0.5;
  let overridesSentiment = false;

  // If no order data, return neutral recommendation
  if (!orderData) {
    // Check message urgency keywords
    const urgentKeywords = /urgent|immediately|very important|asap|complaint|lost|missing/i;
    const hasUrgentKeywords = urgentKeywords.test(customerMessage);
    
    if (hasUrgentKeywords) {
      dataFactors.push('Urgent keywords detected in message');
      basePriority = 'high';
      confidence = 0.6;
    }

    return {
      suggestedPriority: basePriority,
      confidence,
      reasoning: orderData 
        ? 'Priority based on retrieved order data' 
        : 'No order data available - priority based on message analysis only',
      dataFactors,
      overridesSentiment: false,
    };
  }

  // CRITICAL: Lost packages are ALWAYS urgent
  if (orderData.status === 'LOST') {
    dataFactors.push(`Order ${orderData.orderId} is LOST - requires immediate action`);
    basePriority = 'urgent';
    confidence = 0.98;
    overridesSentiment = true;
  }
  // CRITICAL: Severe delays (7+ days)
  else if (orderData.isDelayed && orderData.delayDays >= 7) {
    dataFactors.push(`Order delayed by ${orderData.delayDays} days (CRITICAL threshold: 7 days)`);
    basePriority = 'urgent';
    confidence = 0.95;
    overridesSentiment = true;
  }
  // HIGH: Moderate delays (3-6 days)
  else if (orderData.isDelayed && orderData.delayDays >= 3) {
    dataFactors.push(`Order delayed by ${orderData.delayDays} days (HIGH threshold: 3 days)`);
    basePriority = 'high';
    confidence = 0.85;
    overridesSentiment = true;
  }
  // HIGH: Returned packages need attention
  else if (orderData.status === 'RETURNED') {
    dataFactors.push('Package was returned - requires resolution');
    basePriority = 'high';
    confidence = 0.88;
    overridesSentiment = true;
  }
  // MEDIUM: Minor delays or overdue
  else if (orderData.isDelayed || (orderData.estimatedDelivery && new Date() > orderData.estimatedDelivery)) {
    dataFactors.push('Order is overdue or experiencing minor delays');
    basePriority = 'normal';
    confidence = 0.7;
    // Don't override sentiment for minor issues
  }
  // LOW: Successfully delivered
  else if (orderData.status === 'DELIVERED') {
    dataFactors.push('Order was successfully delivered');
    basePriority = 'low';
    confidence = 0.9;
  }
  // NORMAL: In transit, on schedule
  else if (orderData.status === 'IN_TRANSIT' || orderData.status === 'OUT_FOR_DELIVERY') {
    dataFactors.push('Order is in transit and on schedule');
    basePriority = 'normal';
    confidence = 0.75;
  }

  // Check for express/same-day orders with issues
  if ((orderData.urgency === 'EXPRESS' || orderData.urgency === 'SAME_DAY') && orderData.isDelayed) {
    dataFactors.push(`Express/Same-day order (${orderData.urgency}) is delayed - escalating priority`);
    if (basePriority === 'normal') basePriority = 'high';
    if (basePriority === 'high') basePriority = 'urgent';
    confidence = Math.min(confidence + 0.1, 1.0);
    overridesSentiment = true;
  }

  const reasoning = generatePriorityReasoning(orderData, dataFactors, overridesSentiment);

  return {
    suggestedPriority: basePriority,
    confidence,
    reasoning,
    dataFactors,
    overridesSentiment,
  };
}

/**
 * Generate human-readable reasoning for priority decision
 */
function generatePriorityReasoning(
  orderData: OrderData,
  dataFactors: string[],
  overridesSentiment: boolean
): string {
  const parts: string[] = [];
  
  parts.push(`Order ${orderData.orderId} analysis:`);
  parts.push(`Status: ${orderData.status}`);
  
  if (orderData.isDelayed) {
    parts.push(`Delay: ${orderData.delayDays} days (${orderData.delayReason || 'reason unknown'})`);
  }
  
  if (overridesSentiment) {
    parts.push('⚠️ System data severity overrides customer sentiment for priority.');
  }
  
  return parts.join(' | ');
}

// ============================================================================
// PROMPT INJECTION BUILDERS
// ============================================================================

/**
 * Build all prompt injection strings
 */
function buildPromptInjection(
  orderContext: OrderContext | null,
  entityContext: EntityContext,
  priorityRecommendation: PriorityRecommendation,
  customerMessage: string
): RAGContext['promptInjection'] {
  return {
    systemDataSection: buildSystemDataSection(orderContext),
    factualContext: buildFactualContext(orderContext, entityContext),
    priorityGuidance: buildPriorityGuidance(priorityRecommendation),
    replyGuidelines: buildReplyGuidelines(orderContext, priorityRecommendation),
  };
}

/**
 * Build system data section for prompt injection
 * This provides the AI with factual data about the order
 */
function buildSystemDataSection(orderContext: OrderContext | null): string {
  if (!orderContext) {
    return `
[SYSTEM DATA: NOT AVAILABLE]
No order information could be retrieved from the database.
Proceed with analysis based on message content only.
`;
  }

  const sections: string[] = [
    `[SYSTEM DATA: RETRIEVED]`,
    ``,
    `📦 ORDER INFORMATION:`,
    `- Order ID: ${orderContext.orderId}`,
    `- Current Status: ${orderContext.status}`,
    `- Status Description: ${orderContext.statusSummary.summaryText}`,
  ];

  // Add delay information if applicable
  if (orderContext.delayInfo.isDelayed) {
    sections.push(``,
      `⚠️ DELAY ALERT:`,
      `- Delay Duration: ${orderContext.delayInfo.delayDays} days`,
      `- Reason: ${orderContext.delayInfo.reason || 'Not specified'}`
    );
  }

  // Add tracking information
  if (orderContext.trackingInfo.hasTracking) {
    sections.push(``,
      `📍 TRACKING:`,
      `- Tracking Number: ${orderContext.trackingInfo.trackingNumber}`,
      `- Last Location: ${orderContext.trackingInfo.lastLocation || 'Unknown'}`,
      `- Last Update: ${orderContext.trackingInfo.lastUpdate?.toLocaleString('tr-TR') || 'N/A'}`
    );
  }

  // Add delivery information
  sections.push(``,
    `🚚 DELIVERY:`,
    `- Estimated: ${orderContext.deliveryInfo.estimatedDelivery?.toLocaleDateString('tr-TR') || 'N/A'}`,
    `- Actual: ${orderContext.deliveryInfo.actualDelivery?.toLocaleDateString('tr-TR') || 'Not yet delivered'}`,
    `- Overdue: ${orderContext.deliveryInfo.isOverdue ? 'YES' : 'No'}`
  );

  // Add customer info
  sections.push(``,
    `👤 CUSTOMER:`,
    `- Name: ${orderContext.customerInfo.name}`,
    `- Delivery Address: ${orderContext.customerInfo.deliveryAddress}`
  );

  // Add problem severity if applicable
  if (orderContext.isProblematic) {
    sections.push(``,
      `🚨 PROBLEM SEVERITY: ${orderContext.statusSummary.problemSeverity}`,
      `Action Required: ${orderContext.statusSummary.actionRequired ? 'YES' : 'No'}`,
      orderContext.statusSummary.suggestedAction 
        ? `Suggested Action: ${orderContext.statusSummary.suggestedAction}` 
        : ''
    );
  }

  return sections.join('\n');
}

/**
 * Build factual context string
 */
function buildFactualContext(
  orderContext: OrderContext | null,
  entityContext: EntityContext
): string {
  const facts: string[] = [];

  if (entityContext.hasOrderId) {
    facts.push(`Customer referenced order(s): ${entityContext.orderIds.join(', ')}`);
  }

  if (entityContext.hasTrackingNumber) {
    facts.push(`Tracking number(s) mentioned: ${entityContext.trackingNumbers.join(', ')}`);
  }

  if (orderContext) {
    facts.push(`Order status in system: ${orderContext.status}`);
    
    if (orderContext.isProblematic) {
      facts.push(`⚠️ Order has issues: ${orderContext.statusSummary.summaryText}`);
    }
    
    if (orderContext.trackingInfo.lastLocation) {
      facts.push(`Last known location: ${orderContext.trackingInfo.lastLocation}`);
    }
  }

  return facts.length > 0 
    ? `VERIFIED FACTS:\n${facts.map(f => `• ${f}`).join('\n')}`
    : 'No verified facts available from system data.';
}

/**
 * Build priority guidance for the AI
 */
function buildPriorityGuidance(recommendation: PriorityRecommendation): string {
  const lines = [
    `[PRIORITY GUIDANCE FROM SYSTEM DATA]`,
    ``,
    `Recommended Priority: ${recommendation.suggestedPriority.toUpperCase()}`,
    `Confidence: ${(recommendation.confidence * 100).toFixed(0)}%`,
    ``,
    `Data Factors:`,
    ...recommendation.dataFactors.map(f => `• ${f}`),
  ];

  if (recommendation.overridesSentiment) {
    lines.push(
      ``,
      `⚠️ IMPORTANT: The severity of the order issue OVERRIDES customer sentiment.`,
      `Even if the customer sounds calm/polite, this issue requires elevated priority.`
    );
  }

  lines.push(``, `Reasoning: ${recommendation.reasoning}`);

  return lines.join('\n');
}

/**
 * Build reply guidelines based on context
 */
function buildReplyGuidelines(
  orderContext: OrderContext | null,
  priorityRecommendation: PriorityRecommendation
): string {
  const guidelines: string[] = [
    `[REPLY GUIDELINES BASED ON SYSTEM DATA]`,
    ``,
  ];

  if (!orderContext) {
    guidelines.push(
      `• No order data available - do NOT make specific claims about order status`,
      `• Ask customer for order number if they haven't provided one`,
      `• Provide general information about delivery processes`,
      `• Offer to look up their order once they provide an ID`
    );
  } else {
    guidelines.push(`• Use the verified order information in your response`);
    guidelines.push(`• Reference the actual status: "${orderContext.status}"`);
    
    if (orderContext.trackingInfo.hasTracking) {
      guidelines.push(`• Include tracking number: ${orderContext.trackingInfo.trackingNumber}`);
    }
    
    if (orderContext.trackingInfo.lastLocation) {
      guidelines.push(`• Mention last location: ${orderContext.trackingInfo.lastLocation}`);
    }

    if (orderContext.isProblematic) {
      guidelines.push(``,
        `⚠️ IMPORTANT - Order has issues:`,
        `• Acknowledge the problem directly`,
        `• Apologize sincerely for the inconvenience`,
        `• Explain what's being done to resolve it`,
        `• Provide specific next steps if available`
      );
      
      if (orderContext.statusSummary.suggestedAction) {
        guidelines.push(`• System suggests: "${orderContext.statusSummary.suggestedAction}"`);
      }
    }

    if (orderContext.deliveryInfo.estimatedDelivery && !orderContext.deliveryInfo.actualDelivery) {
      guidelines.push(`• Mention estimated delivery: ${orderContext.deliveryInfo.estimatedDelivery.toLocaleDateString('tr-TR')}`);
    }
  }

  guidelines.push(``,
    `NEVER:`,
    `• Invent tracking numbers or locations`,
    `• Guess at order status without system data`,
    `• Promise specific delivery dates without verified data`,
    `• Dismiss customer concerns about verified problems`
  );

  return guidelines.join('\n');
}

// ============================================================================
// VALIDATION SCHEMAS
// ============================================================================

export const RAGContextSchema = z.object({
  hasSystemData: z.boolean(),
  orderContext: z.object({
    orderId: z.string(),
    status: z.string(),
    isProblematic: z.boolean(),
  }).nullable(),
  extractedEntities: z.object({
    hasOrderId: z.boolean(),
    orderIds: z.array(z.string()),
    totalEntitiesFound: z.number(),
  }),
  priorityRecommendation: z.object({
    suggestedPriority: z.enum(['low', 'normal', 'high', 'urgent']),
    confidence: z.number(),
    overridesSentiment: z.boolean(),
  }),
});

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Format RAG context for logging
 */
export function formatRAGContextSummary(context: RAGContext): string {
  const lines = [
    `🔍 RAG Context Summary`,
    `├─ Has System Data: ${context.hasSystemData ? 'Yes' : 'No'}`,
    `├─ Entities Found: ${context.extractedEntities.totalEntitiesFound}`,
    `├─ Order IDs: ${context.extractedEntities.orderIds.join(', ') || 'None'}`,
  ];

  if (context.orderContext) {
    lines.push(
      `├─ Order Status: ${context.orderContext.status}`,
      `├─ Is Problematic: ${context.orderContext.isProblematic ? 'Yes' : 'No'}`,
    );
  }

  lines.push(
    `├─ Suggested Priority: ${context.priorityRecommendation.suggestedPriority.toUpperCase()}`,
    `├─ Priority Confidence: ${(context.priorityRecommendation.confidence * 100).toFixed(0)}%`,
    `├─ Overrides Sentiment: ${context.priorityRecommendation.overridesSentiment ? 'Yes' : 'No'}`,
    `└─ Processing Time: ${context.metadata.processingTimeMs.toFixed(2)}ms`,
  );

  return lines.join('\n');
}

/**
 * Quick check if context warrants priority escalation
 */
export function shouldEscalatePriority(context: RAGContext): boolean {
  return (
    context.priorityRecommendation.overridesSentiment ||
    context.priorityRecommendation.suggestedPriority === 'urgent' ||
    (context.orderContext?.isProblematic === true && 
     context.orderContext.statusSummary.problemSeverity === 'CRITICAL')
  );
}
