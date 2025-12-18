/**
 * AI Prompt Templates with RAG Support
 * 
 * Professional prompt engineering for DeskAI system.
 * Implements Retrieval-Augmented Generation (RAG) by injecting
 * real system data into prompts for data-driven AI responses.
 * 
 * Contains optimized prompts for:
 * - Context-aware sentiment analysis
 * - Data-driven priority detection (overrides sentiment when needed)
 * - Factual reply generation (no hallucination)
 * 
 * RAG Architecture:
 * [Customer Message] -> [Entity Extraction] -> [Data Retrieval] -> [Context Injection] -> [AI Response]
 * 
 * @module lib/ai/prompts
 */

import { RAGContext } from './rag-context';

// ============================================================================
// SYSTEM PROMPTS
// ============================================================================

/**
 * Base system prompt - kept minimal for cost efficiency
 */
export const SYSTEM_PROMPT_BASE = `You are a customer support AI for Nova Logistics. Be professional, empathetic, and concise.`;

/**
 * System prompt for sentiment analysis
 */
export const SYSTEM_PROMPT_SENTIMENT = `${SYSTEM_PROMPT_BASE} Analyze customer sentiment accurately.`;

/**
 * System prompt for reply generation
 */
export const SYSTEM_PROMPT_REPLY = `${SYSTEM_PROMPT_BASE} Generate helpful replies. ONLY use verified data - never invent order info.`;

/**
 * System prompt for RAG-enhanced analysis
 */
export const SYSTEM_PROMPT_RAG_ANALYSIS = `${SYSTEM_PROMPT_BASE} Data-driven analysis: system data OVERRIDES sentiment. LOST/DELAYED = urgent regardless of tone.`;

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
 * @param ragContext - RAG context with verified system data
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
  ragContext?: RAGContext
): string {
  const { customerMessage, customerName, sentiment, priority } = params;
  
  const data = ragContext?.hasSystemData
    ? `[ORDER DATA]\n${ragContext.promptInjection.systemDataSection}\nStatus: ${ragContext.orderContext?.status || 'unknown'}`
    : '[NO ORDER DATA - Ask for order number, do NOT invent details]';

  const tone = sentiment === 'angry' ? 'Apologize first, show empathy.' 
    : sentiment === 'satisfied' ? 'Thank them warmly.' 
    : sentiment === 'potential' ? 'Be welcoming, highlight our service.' 
    : 'Be helpful and clear.';

  return `Generate a professional support reply in English.

Customer: ${customerName}
Message: "${customerMessage}"
Sentiment: ${sentiment}, Priority: ${priority}
${data}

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
