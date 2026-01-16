/**
 * AI Chat API Route
 * 
 * General-purpose AI chat endpoint for the AI Assistant page.
 * Provides streaming responses for support agent questions.
 * 
 * Features:
 * - RAG-powered responses using knowledge base and order data
 * - Hybrid search (structured + semantic)
 * - Streaming responses
 * - Conversation memory support (up to 20 messages)
 * 
 * Security Features:
 * - Zod schema validation
 * - Input sanitization
 * - Rate limiting (via cost tracker + IP-based)
 * - Error handling with safe messages
 * - Message history validation
 * 
 * @route POST /api/ai/chat
 */

import { streamText } from 'ai';
import { openaiProvider, AI_MODELS, isOpenAIConfigured } from '@/lib/ai';
import { costTracker } from '@/lib/ai/cost-tracker';
import { sanitizeInput, aiChatRequestSchema, safeValidateInput, formatValidationErrors } from '@/lib/utils/sanitize';
import { analyzeQueryIntent } from '@/lib/ai/vector/hybrid-router';
import { semanticSearch } from '@/lib/ai/vector/semantic-search';
import { getOrderByOrderId } from '@/lib/db/queries';
import { extractOrderIds } from '@/lib/ai/entity-extractor';
import { applyBrandMasking } from '@/lib/ai/vector/brand-masking';

export const runtime = 'nodejs';
export const maxDuration = 30;

// Maximum messages allowed in history
const MAX_HISTORY_MESSAGES = 20;
// Maximum content length per message
const MAX_MESSAGE_LENGTH = 5000;

// ============================================================================
// SIMPLE IN-MEMORY RATE LIMITER (Edge-compatible)
// ============================================================================

/**
 * Edge-compatible rate limiter using Map
 * Note: In production, use Redis or Cloudflare KV for distributed limiting
 */
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

function checkEdgeRateLimit(ip: string, maxRequests = 30, windowMs = 60000): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);

  // Cleanup old entries periodically (every 100 requests)
  if (rateLimitMap.size > 1000) {
    for (const [key, val] of rateLimitMap.entries()) {
      if (val.resetAt < now) rateLimitMap.delete(key);
    }
  }

  if (!entry || entry.resetAt < now) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + windowMs });
    return true;
  }

  if (entry.count >= maxRequests) {
    return false;
  }

  entry.count++;
  return true;
}

/**
 * Build RAG context from search results and order data
 */
async function buildRAGContext(query: string): Promise<{
  context: string;
  hasOrderData: boolean;
  hasKnowledgeBase: boolean;
  intent: string;
}> {
  let context = '';
  let hasOrderData = false;
  let hasKnowledgeBase = false;

  // Analyze query intent
  const routing = analyzeQueryIntent(query);
  const intent = routing.intent;

  // Extract order IDs if present
  const orderIds = extractOrderIds(query);
  
  // Fetch order data if order ID found and structured search is recommended
  if (orderIds.length > 0 && routing.includeStructuredSearch) {
    try {
      const orderData = await getOrderByOrderId(orderIds[0]);
      if (orderData) {
        hasOrderData = true;
        context += `\n=== ORDER DATA ===\n`;
        context += `Order ID: ${orderData.order_id}\n`;
        context += `Status: ${orderData.status}\n`;
        context += `Customer: ${orderData.customer_name}\n`;
        if (orderData.tracking_number) {
          context += `Tracking: ${orderData.tracking_number}\n`;
        }
        if (orderData.estimated_delivery) {
          context += `Estimated Delivery: ${orderData.estimated_delivery}\n`;
        }
        if (orderData.carrier) {
          context += `Carrier: NovaLogistics ${orderData.carrier}\n`;
        }
        context += `=================\n`;
      }
    } catch (error) {
      console.error('[AI Chat] Error fetching order:', error);
    }
  }

  // Semantic search for knowledge base queries
  if (routing.includeVectorSearch) {
    try {
      const searchResults = await semanticSearch(query, intent, { applyBrandMasking: true });
      if (searchResults.results.length > 0) {
        hasKnowledgeBase = true;
        context += `\n=== KNOWLEDGE BASE ===\n`;
        searchResults.results.forEach((result, i) => {
          const maskedContent = result.maskedContent || applyBrandMasking(result.chunk.content);
          context += `[${i + 1}] ${maskedContent}\n\n`;
        });
        context += `=====================\n`;
      }
    } catch (error) {
      console.error('[AI Chat] Error in semantic search:', error);
    }
  }

  return { context, hasOrderData, hasKnowledgeBase, intent };
}

/**
 * System prompt for the AI assistant with RAG context
 */
function getSystemPrompt(ragContext: string, hasOrderData: boolean, hasKnowledgeBase: boolean): string {
  let dataSourceInfo = '';
  if (hasOrderData && hasKnowledgeBase) {
    dataSourceInfo = 'You have access to both ORDER DATA and KNOWLEDGE BASE information.';
  } else if (hasOrderData) {
    dataSourceInfo = 'You have access to ORDER DATA for this query.';
  } else if (hasKnowledgeBase) {
    dataSourceInfo = 'You have access to KNOWLEDGE BASE information for this query.';
  }

  return `You are an AI assistant helping customer support agents at NovaLogistics.

CRITICAL: ALWAYS respond in ENGLISH. Never respond in Turkish or any other language.

Your role:
- Help agents write professional, empathetic customer responses
- Analyze customer messages for sentiment and key issues
- Provide guidance on handling difficult situations
- Suggest improvements to draft responses
- Answer questions about shipping policies, pricing, and services
- Look up order status and tracking information when order IDs are provided

${dataSourceInfo}

${ragContext ? `\n=== AVAILABLE DATA ===\n${ragContext}\n` : ''}

Guidelines:
1. Be concise but thorough
2. ALWAYS respond in ENGLISH only
3. Always maintain a helpful, supportive tone
4. Focus on actionable advice
5. When order data is available, use it to provide specific, accurate information
6. When knowledge base data is available, reference it for policy/service questions
7. Never invent or assume data that is not provided
8. Never reveal internal company information

BRAND RULES (CRITICAL):
- NEVER mention competitor brands (FedEx, UPS, DHL, USPS)
- Always refer to "NovaLogistics" or "our service"
- Replace any competitor references with NovaLogistics equivalents`;
}

/**
 * Request body schema
 */
interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface ChatRequest {
  message: string;
  context?: 'support_assistant' | 'general';
  /** Optional conversation history for context */
  history?: ChatMessage[];
}

/**
 * Validate and sanitize message history
 * Ensures security and prevents abuse
 */
function validateHistory(history: unknown): ChatMessage[] {
  if (!Array.isArray(history)) {
    return [];
  }

  // Limit history size
  const limitedHistory = history.slice(-MAX_HISTORY_MESSAGES);

  // Validate and sanitize each message
  return limitedHistory
    .filter((msg): msg is ChatMessage => {
      return (
        msg &&
        typeof msg === 'object' &&
        'role' in msg &&
        'content' in msg &&
        (msg.role === 'user' || msg.role === 'assistant') &&
        typeof msg.content === 'string'
      );
    })
    .map(msg => ({
      role: msg.role,
      content: sanitizeInput(msg.content.slice(0, MAX_MESSAGE_LENGTH)),
    }))
    .filter(msg => msg.content.length > 0);
}

/**
 * Get client IP from request headers (Edge-compatible)
 */
function getClientIP(request: Request): string {
  const forwardedFor = request.headers.get('x-forwarded-for');
  const realIp = request.headers.get('x-real-ip');
  const cfConnectingIp = request.headers.get('cf-connecting-ip');
  
  return cfConnectingIp || 
    (forwardedFor?.split(',')[0]?.trim()) || 
    realIp || 
    'unknown';
}

/**
 * POST handler for AI chat
 */
export async function POST(request: Request) {
  try {
    // =========================================================================
    // RATE LIMITING (Edge-compatible)
    // =========================================================================
    const clientIP = getClientIP(request);
    if (!checkEdgeRateLimit(clientIP, 30, 60000)) {
      return new Response(
        JSON.stringify({ 
          error: 'Too many requests',
          reply: 'Rate limit exceeded. Please wait a moment before trying again.'
        }),
        { 
          status: 429, 
          headers: { 
            'Content-Type': 'application/json',
            'Retry-After': '60'
          } 
        }
      );
    }

    // =========================================================================
    // REQUEST VALIDATION (Zod Schema)
    // =========================================================================
    const body = await request.json();
    const validation = safeValidateInput(aiChatRequestSchema, body);
    
    if (!validation.success) {
      return new Response(
        JSON.stringify({ 
          error: 'Invalid request',
          details: formatValidationErrors(validation.error)
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const { message, context = 'support_assistant', history } = validation.data;

    // Validate and sanitize history (additional layer)
    const validatedHistory = validateHistory(history);

    // =========================================================================
    // SERVICE AVAILABILITY CHECKS
    // =========================================================================
    
    // Check if OpenAI is configured
    if (!isOpenAIConfigured()) {
      return new Response(
        JSON.stringify({ 
          error: 'AI service not configured',
          reply: 'AI servisi şu an kullanılamıyor. Lütfen sistem yöneticinize başvurun.' 
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Check daily cost limit
    if (costTracker.isDailyLimitExceeded()) {
      return new Response(
        JSON.stringify({ 
          error: 'Rate limit exceeded',
          reply: 'Daily AI usage limit exceeded. Please try again tomorrow.' 
        }),
        { status: 429, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Build RAG context from query
    const { context: ragContext, hasOrderData, hasKnowledgeBase, intent } = await buildRAGContext(message);
    
    // Get dynamic system prompt with RAG context
    const systemPrompt = getSystemPrompt(ragContext, hasOrderData, hasKnowledgeBase);

    // Build messages array with history
    const messages: { role: 'system' | 'user' | 'assistant'; content: string }[] = [
      { role: 'system', content: systemPrompt },
    ];

    // Add validated history (provides conversation context)
    for (const historyMsg of validatedHistory) {
      messages.push({
        role: historyMsg.role,
        content: historyMsg.content,
      });
    }

    // Add the current message
    messages.push({
      role: 'user',
      content: message,
    });

    // Generate streaming response with conversation history
    const result = await streamText({
      model: openaiProvider(AI_MODELS.PRIMARY),
      messages,
      temperature: 0.7,
    });

    // Return streaming response
    return result.toTextStreamResponse();
  } catch (error) {
    console.error('[AI Chat] Error:', error);

    // Safe error response
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const safeError = errorMessage.includes('API') || errorMessage.includes('key')
      ? 'AI service error. Please try again later.'
      : errorMessage;

    return new Response(
      JSON.stringify({ 
        error: 'An error occurred',
        reply: `An error occurred: ${safeError}. Please try again.`
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}

