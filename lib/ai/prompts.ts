/**
 * AI Prompt Templates with Hybrid RAG Support
 * 
 * Professional prompt engineering for DeskAI system.
 * Implements Hybrid Retrieval-Augmented Generation (RAG) by combining:
 * - Structured data (orders, customers, tracking) via SQL/entity extraction
 * - Semantic data (policies, pricing, procedures) via vector search
 * 
 * Contains optimized prompts for:
 * - Context-aware sentiment analysis
 * - Data-driven priority detection (overrides sentiment when needed)
 * - Factual reply generation (no hallucination)
 * - Hybrid RAG context integration
 * - Brand masking (source brand → NovaLogistics)
 * 
 * Hybrid RAG Architecture:
 * ┌─────────────────────────────────────────────────────────────────────┐
 * │                     HYBRID RAG PIPELINE                            │
 * ├─────────────────────────────────────────────────────────────────────┤
 * │  [Customer Message]                                                │
 * │         ↓                                                          │
 * │  [Intent Analysis + Entity Extraction]                             │
 * │         ↓                                                          │
 * │  ┌─────────────────┬─────────────────┐                            │
 * │  │  STRUCTURED     │  SEMANTIC       │                            │
 * │  │  (Orders, DB)   │  (Knowledge)    │                            │
 * │  └────────┬────────┴────────┬────────┘                            │
 * │           ↓                 ↓                                      │
 * │  [Context Merge + Brand Masking]                                   │
 * │         ↓                                                          │
 * │  [AI Response Generation]                                          │
 * └─────────────────────────────────────────────────────────────────────┘
 * 
 * BRAND MASKING RULES:
 * - NEVER mention FedEx, UPS, DHL, or any competitor brand name
 * - ALL external references must be replaced with "NovaLogistics"
 * - Service names: "FedEx Ground" → "NovaLogistics Standard"
 * - This is a white-label solution - customer must only see NovaLogistics
 * 
 * @module lib/ai/prompts
 */

import { RAGContext } from './rag-context';
import { HybridRAGContext, QueryIntent } from './vector/types';

// ============================================================================
// SYSTEM PROMPTS
// ============================================================================

/**
 * Base system prompt - kept minimal for cost efficiency
 * Includes critical brand masking instruction
 */
export const SYSTEM_PROMPT_BASE = `You are a customer support AI for Nova Logistics. Be professional, empathetic, and concise. NEVER mention FedEx, UPS, DHL, or competitor names - always say "NovaLogistics" or "our service".`;

/**
 * System prompt for sentiment analysis
 */
export const SYSTEM_PROMPT_SENTIMENT = `${SYSTEM_PROMPT_BASE} Analyze customer sentiment accurately.`;

/**
 * System prompt for reply generation
 */
export const SYSTEM_PROMPT_REPLY = `${SYSTEM_PROMPT_BASE} Generate helpful replies. ONLY use verified data - never invent order info. Replace any competitor brand names with NovaLogistics equivalents.`;

/**
 * System prompt for RAG-enhanced analysis
 */
export const SYSTEM_PROMPT_RAG_ANALYSIS = `${SYSTEM_PROMPT_BASE} Data-driven analysis: system data OVERRIDES sentiment. LOST/DELAYED = urgent regardless of tone.`;

/**
 * System prompt for HYBRID RAG (structured + semantic)
 * Used when combining order data with knowledge base information
 */
export const SYSTEM_PROMPT_HYBRID_RAG = `You are a customer support AI for Nova Logistics.

CRITICAL RULES:
1. BRAND MASKING: NEVER say FedEx, UPS, DHL, or competitor names. Replace with:
   - "FedEx" → "NovaLogistics"
   - "FedEx Ground" → "NovaLogistics Standard"
   - "FedEx Express" → "NovaLogistics Express"
   - "FedEx Priority" → "NovaLogistics Priority"
   - "FedEx Freight" → "NovaLogistics Freight"

2. DATA HIERARCHY: When responding:
   - Customer order/tracking data is FACTUAL - always accurate
   - Knowledge base info is GUIDANCE - use for policies/procedures
   - If data conflicts, order data takes precedence

3. NO HALLUCINATION: If information isn't in the provided context, say "I'll need to check on that" or ask for clarification.

4. TONE: Professional, empathetic, solution-oriented.

Be helpful and accurate. Close with "Best regards, Nova Logistics Support".`;

// ============================================================================
// RAG-ENHANCED PROMPT TEMPLATES
// ============================================================================

/**
 * Generate sentiment analysis prompt with RAG context
 * Sentiment is still based on customer tone, but context helps interpretation
 * 
 * @param customerMessage - The customer's message to analyze
 * @param ragContext - Optional RAG context for enhanced analysis
 * @returns Formatted prompt for sentiment analysis
 */
export function getSentimentAnalysisPrompt(
  customerMessage: string,
  ragContext?: RAGContext
): string {
  const ctx = ragContext?.hasSystemData ? `[Context: ${ragContext.promptInjection.factualContext}]` : '';

  return `Analyze sentiment.${ctx}

Message: "${customerMessage}"

JSON response:
{"sentiment":"angry"|"neutral"|"satisfied"|"potential","confidence":0.0-1.0,"reasoning":"brief"}

Definitions: angry=frustrated, neutral=standard inquiry, satisfied=positive, potential=new customer inquiry.
Respond ONLY with JSON.`;
}

/**
 * Generate DATA-DRIVEN priority detection prompt
 * This is where RAG makes the biggest difference - priority is based on FACTS
 * 
 * @param customerMessage - The customer's message
 * @param sentiment - Previously detected sentiment
 * @param ragContext - RAG context with system data
 * @returns Formatted prompt for priority detection
 */
export function getPriorityDetectionPrompt(
  customerMessage: string,
  sentiment: string,
  ragContext?: RAGContext
): string {
  const data = ragContext?.hasSystemData
    ? `[DATA]${ragContext.promptInjection.systemDataSection}${ragContext.promptInjection.priorityGuidance}`
    : '[NO DATA]';

  return `Priority detection.

Message: "${customerMessage}"
Sentiment: ${sentiment}
${data}

JSON: {"priority":"urgent"|"high"|"normal"|"low","confidence":0.0-1.0,"reasoning":"brief","dataFactorsConsidered":[],"sentimentOverridden":bool}

Rules: LOST=urgent, DELAYED>7d=urgent, DELAYED 3-6d=high, angry+problem=high, angry+no problem=normal.
Respond ONLY with JSON.`;
}

/**
 * Generate FACTUAL AI reply prompt with RAG injection
 * This ensures the AI uses real data and doesn't hallucinate
 * 
 * @param params - Parameters for reply generation
 * @param ragContext - RAG context with verified system data (orders)
 * @param semanticContext - Semantic search results (policies, knowledge base)
 * @returns Formatted prompt for reply generation
 */
export function getReplyGenerationPrompt(
  params: {
    customerMessage: string;
    customerName: string;
    sentiment: string;
    priority: string;
    ticketStatus: string;
  },
  ragContext?: RAGContext,
  semanticContext?: string
): string {
  const { customerMessage, customerName, sentiment, priority } = params;
  
  // Structured data (orders)
  const orderData = ragContext?.hasSystemData
    ? `[ORDER DATA]\n${ragContext.promptInjection.systemDataSection}\nStatus: ${ragContext.orderContext?.status || 'unknown'}`
    : '[NO ORDER DATA - Ask for order number, do NOT invent details]';

  // Semantic knowledge base (policies, procedures)
  const knowledgeBase = (semanticContext && semanticContext.length > 0)
    ? `\n\n[KNOWLEDGE BASE]\n${semanticContext}\nUse this information to answer policy/procedure questions accurately.`
    : '';

  const tone = sentiment === 'angry' ? 'Apologize first, show empathy.' 
    : sentiment === 'satisfied' ? 'Thank them warmly.' 
    : sentiment === 'potential' ? 'Be welcoming, highlight our service.' 
    : 'Be helpful and clear.';

  return `Generate a professional support reply in English.

Customer: ${customerName}
Message: "${customerMessage}"
Sentiment: ${sentiment}, Priority: ${priority}
${orderData}${knowledgeBase}

Tone: ${tone}
Use ONLY verified data. Close with: "Best regards, Nova Logistics Support"

Respond with ONLY the reply text.`;
}

/**
 * Combined analysis prompt - cost-effective single call
 */
export function getCombinedAnalysisPrompt(
  customerMessage: string,
  ragContext?: RAGContext
): string {
  const data = ragContext?.hasSystemData
    ? `[DATA]${ragContext.promptInjection.systemDataSection}\nRecommended: ${ragContext.priorityRecommendation.suggestedPriority}`
    : '[NO DATA]';

  return `Analyze message.

Message: "${customerMessage}"
${data}

JSON: {"sentiment":"angry"|"neutral"|"satisfied"|"potential","priority":"urgent"|"high"|"normal"|"low","confidence":0.0-1.0,"keywords":[],"summary":"1 sentence","dataFactors":[],"sentimentWasOverridden":bool,"systemDataUsed":bool}

Rules: LOST=urgent, DELAYED>7d=urgent, DELAYED 3-6d=high, IN_TRANSIT+angry=high, DELIVERED+angry=normal.
Respond ONLY with JSON.`;
}

// ============================================================================
// RAG PROMPT UTILITIES
// ============================================================================

/**
 * Build a system message for RAG-enhanced interactions
 * Use this with OpenAI chat completions as the system message
 * 
 * @param analysisType - Type of analysis being performed
 * @param ragContext - RAG context with system data
 * @returns Formatted system message
 */
export function getRAGSystemMessage(
  analysisType: 'sentiment' | 'priority' | 'reply' | 'combined',
  ragContext?: RAGContext
): string {
  const basePrompt = analysisType === 'reply' 
    ? SYSTEM_PROMPT_REPLY 
    : SYSTEM_PROMPT_RAG_ANALYSIS;
  
  if (!ragContext?.hasSystemData) {
    return basePrompt;
  }
  
  return `${basePrompt}\n[DATA]${ragContext.promptInjection.systemDataSection}|Orders:${ragContext.extractedEntities.orderIds.length}|Priority:${ragContext.priorityRecommendation.suggestedPriority}`;
}

// ============================================================================
// EXPORT TYPE DEFINITIONS
// ============================================================================

export interface SentimentAnalysisResult {
  sentiment: 'angry' | 'neutral' | 'satisfied' | 'potential';
  confidence: number;
  reasoning?: string;
}

export interface PriorityAnalysisResult {
  priority: 'urgent' | 'high' | 'normal' | 'low';
  confidence: number;
  reasoning?: string;
  dataFactorsConsidered?: string[];
  sentimentOverridden?: boolean;
}

export interface CombinedAnalysisResult {
  sentiment: 'angry' | 'neutral' | 'satisfied' | 'potential';
  priority: 'urgent' | 'high' | 'normal' | 'low';
  confidence: number;
  keywords: string[];
  summary: string;
  dataFactors?: string[];
  sentimentWasOverridden?: boolean;
  systemDataUsed?: boolean;
}

// ============================================================================
// HYBRID RAG PROMPT TEMPLATES
// ============================================================================

/**
 * Generate hybrid RAG reply prompt
 * Combines structured data (orders) with semantic data (knowledge base)
 * 
 * @param params - Parameters for reply generation
 * @param hybridContext - Combined context from structured and semantic sources
 * @returns Formatted prompt for hybrid RAG reply generation
 */
export function getHybridRAGReplyPrompt(
  params: {
    customerMessage: string;
    customerName: string;
    sentiment: string;
    priority: string;
    intent: QueryIntent;
  },
  hybridContext: HybridRAGContext
): string {
  const { customerMessage, customerName, sentiment, priority, intent } = params;
  
  // Build structured data section
  let structuredSection = '';
  if (hybridContext.structuredData) {
    structuredSection = `
## CUSTOMER/ORDER DATA (FACTUAL)
${formatStructuredData(hybridContext.structuredData)}`;
  }
  
  // Build semantic/knowledge section
  let semanticSection = '';
  if (hybridContext.semanticData && hybridContext.semanticData.context.text) {
    semanticSection = `
## KNOWLEDGE BASE (POLICY/PROCEDURE GUIDANCE)
${hybridContext.semanticData.context.text}`;
  }
  
  // Determine response guidance based on intent
  const intentGuidance = getIntentSpecificGuidance(intent, hybridContext);
  
  // Build tone instruction
  const toneInstruction = getToneInstruction(sentiment);

  return `Generate a professional customer support reply.

CUSTOMER INFO:
- Name: ${customerName}
- Sentiment: ${sentiment}
- Priority: ${priority}
- Query Type: ${intent}

CUSTOMER MESSAGE:
"${customerMessage}"
${structuredSection}
${semanticSection}

RESPONSE GUIDANCE:
${intentGuidance}

TONE: ${toneInstruction}

CRITICAL REMINDERS:
- Replace ANY mention of FedEx/UPS/DHL with "NovaLogistics" or equivalent service name
- Use ONLY the data provided above - do not invent tracking numbers or dates
- If information is missing, offer to investigate or ask for clarification
- End with: "Best regards, Nova Logistics Support"

Generate the reply:`;
}

/**
 * Generate knowledge-only reply prompt
 * Used when the query is purely about policies/procedures (no order lookup needed)
 */
export function getKnowledgeRAGReplyPrompt(
  params: {
    customerMessage: string;
    customerName: string;
    intent: QueryIntent;
  },
  knowledgeContext: string,
  sources: Array<{ documentName: string; sectionName: string }>
): string {
  const { customerMessage, customerName, intent } = params;
  
  const sourceList = sources
    .map(s => `- ${s.documentName}${s.sectionName ? ` (${s.sectionName})` : ''}`)
    .join('\n');

  return `Generate a helpful customer support reply based on our knowledge base.

CUSTOMER: ${customerName}
QUERY TYPE: ${intent}

CUSTOMER MESSAGE:
"${customerMessage}"

KNOWLEDGE BASE INFORMATION:
${knowledgeContext}

SOURCES USED:
${sourceList}

INSTRUCTIONS:
1. Answer based ONLY on the knowledge provided above
2. Replace any brand names (FedEx, UPS, DHL) with "NovaLogistics"
3. Be specific and accurate - cite policies/procedures when relevant
4. If the knowledge doesn't fully answer the question, acknowledge what you can answer and offer to help further
5. Keep response professional and helpful

End with: "Best regards, Nova Logistics Support"

Generate the reply:`;
}

/**
 * Generate prompt for complex multi-intent queries
 * Handles queries that need both structured and semantic search
 */
export function getComplexQueryPrompt(
  params: {
    customerMessage: string;
    customerName: string;
    intents: QueryIntent[];
  },
  hybridContext: HybridRAGContext
): string {
  const { customerMessage, customerName, intents } = params;
  
  const intentList = intents.join(', ');

  return `Generate a comprehensive response addressing multiple customer needs.

CUSTOMER: ${customerName}
DETECTED INTENTS: ${intentList}

CUSTOMER MESSAGE:
"${customerMessage}"

AVAILABLE CONTEXT:
${hybridContext.combinedContext || 'No context available - respond with general support.'}

INSTRUCTIONS:
1. Address EACH detected intent in a logical order
2. For order/tracking questions: Use ONLY factual data provided
3. For policy/procedure questions: Reference the knowledge base information
4. Replace ALL competitor brand names with NovaLogistics
5. If any intent cannot be fully answered, acknowledge it and offer next steps
6. Structure the response clearly if covering multiple topics

End with: "Best regards, Nova Logistics Support"

Generate the reply:`;
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Format structured data for prompt injection
 */
function formatStructuredData(data: any): string {
  const parts: string[] = [];
  
  if (data.customerInfo) {
    parts.push(`Customer: ${data.customerInfo.name || 'Unknown'}`);
    if (data.customerInfo.email) parts.push(`Email: ${data.customerInfo.email}`);
    if (data.customerInfo.tier) parts.push(`Customer Tier: ${data.customerInfo.tier}`);
  }
  
  if (data.orderInfo) {
    parts.push(`\nOrder Number: ${data.orderInfo.orderNumber || data.orderInfo.id || 'Unknown'}`);
    if (data.orderInfo.status) parts.push(`Status: ${data.orderInfo.status}`);
    if (data.orderInfo.trackingNumber) parts.push(`Tracking: ${data.orderInfo.trackingNumber}`);
    if (data.orderInfo.estimatedDelivery) parts.push(`Est. Delivery: ${data.orderInfo.estimatedDelivery}`);
    if (data.orderInfo.serviceType) parts.push(`Service: ${data.orderInfo.serviceType}`);
    if (data.orderInfo.totalAmount) parts.push(`Amount: $${data.orderInfo.totalAmount}`);
  }
  
  if (data.trackingHistory && data.trackingHistory.length > 0) {
    parts.push('\nRecent Tracking Events:');
    data.trackingHistory.slice(0, 5).forEach((event: any) => {
      const location = event.location || 'N/A';
      parts.push(`  • ${event.timestamp}: ${event.status} (${location})`);
    });
  }
  
  return parts.join('\n');
}

/**
 * Get intent-specific response guidance
 */
function getIntentSpecificGuidance(intent: QueryIntent, context: HybridRAGContext): string {
  const guidanceMap: Record<QueryIntent, string> = {
    TRACKING_LOOKUP: `Focus on the tracking status and recent events. If delayed, acknowledge and provide any estimated timeline. If lost, express concern and outline next steps.`,
    
    POLICY_INQUIRY: `Clearly explain the relevant policy. Quote specific terms if available in the knowledge base. Be precise about requirements and timelines.`,
    
    PRICING_INQUIRY: `Provide accurate pricing information from the knowledge base. If pricing varies by factors (weight, zone, service), explain clearly. Do NOT invent prices.`,
    
    ZONE_INQUIRY: `Explain zone/delivery area information clearly. Reference any coverage maps or zone definitions from the knowledge base.`,
    
    SERVICE_INQUIRY: `Describe the service features and benefits. Compare options if the customer is deciding. Highlight what makes NovaLogistics stand out.`,
    
    COMPLAINT: `First, apologize and acknowledge the frustration. Then address the specific issue with facts. Offer concrete resolution or escalation path.`,
    
    GENERAL_SUPPORT: `Provide helpful, clear information. If the query is vague, ask clarifying questions. Point to relevant resources if available.`,
    
    UNKNOWN: `This is a general or multi-part query. Address each aspect systematically, using facts for order data and knowledge base for policies.`,
  };
  
  return guidanceMap[intent] || guidanceMap.GENERAL_SUPPORT;
}

/**
 * Get tone instruction based on sentiment
 */
function getToneInstruction(sentiment: string): string {
  const toneMap: Record<string, string> = {
    angry: 'Apologize sincerely first. Show empathy for their frustration. Be solution-focused and proactive.',
    satisfied: 'Maintain the positive relationship. Thank them for their feedback. Be warm and appreciative.',
    potential: 'Be welcoming and informative. Highlight our service quality. Encourage them to try NovaLogistics.',
    neutral: 'Be clear, helpful, and efficient. Provide complete information. Professional tone.',
  };
  
  return toneMap[sentiment] || toneMap.neutral;
}

// ============================================================================
// CONTEXT BUILDING UTILITIES
// ============================================================================

/**
 * Build system message for hybrid RAG interactions
 */
export function getHybridRAGSystemMessage(
  intent: QueryIntent,
  hasStructuredData: boolean,
  hasSemanticData: boolean
): string {
  let contextType = '';
  if (hasStructuredData && hasSemanticData) {
    contextType = ' Using both order data and knowledge base.';
  } else if (hasStructuredData) {
    contextType = ' Using order/customer data.';
  } else if (hasSemanticData) {
    contextType = ' Using knowledge base policies/procedures.';
  }
  
  return `${SYSTEM_PROMPT_HYBRID_RAG}

Current query intent: ${intent}.${contextType}`;
}

/**
 * Build a minimal context string for token-constrained situations
 */
export function buildMinimalContext(
  hybridContext: HybridRAGContext,
  maxTokens: number = 1000
): string {
  const parts: string[] = [];
  let estimatedTokens = 0;
  
  // Prioritize structured data (usually more critical)
  if (hybridContext.structuredData) {
    const structured = formatStructuredData(hybridContext.structuredData);
    const tokens = Math.ceil(structured.length / 4);
    if (estimatedTokens + tokens < maxTokens) {
      parts.push('[ORDER DATA]\n' + structured);
      estimatedTokens += tokens;
    }
  }
  
  // Add semantic context if space allows
  if (hybridContext.semanticData?.context.text) {
    const remaining = maxTokens - estimatedTokens;
    const semantic = hybridContext.semanticData.context.text;
    const truncated = semantic.slice(0, remaining * 4); // Rough token-to-char conversion
    if (truncated.length > 100) {
      parts.push('[KNOWLEDGE]\n' + truncated);
    }
  }
  
  return parts.join('\n\n');
}


