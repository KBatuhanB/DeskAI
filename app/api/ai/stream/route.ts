/**
 * AI Streaming Reply API Route
 * 
 * Provides streaming AI reply generation using Vercel AI SDK.
 * Streams tokens as they are generated for better UX.
 * 
 * Now includes RAG (Retrieval-Augmented Generation) support:
 * 1. Extracts entities (order IDs) from customer message
 * 2. Looks up order data from database
 * 3. Injects factual context into AI prompt
 * 
 * Security Features:
 * - Zod schema validation for all inputs
 * - Rate limiting (AI preset: 30 req/min)
 * - Input sanitization
 * - Cost tracking with daily limits
 * 
 * @route POST /api/ai/stream
 */

import { NextRequest } from 'next/server';
import { streamText } from 'ai';
import { openaiProvider, AI_MODELS, isOpenAIConfigured } from '@/lib/ai';
import { SYSTEM_PROMPT_REPLY, getReplyGenerationPrompt } from '@/lib/ai/prompts';
import { costTracker } from '@/lib/ai/cost-tracker';
import { extractEntities } from '@/lib/ai/entity-extractor';
import { lookupOrder } from '@/lib/ai/order-service';
import { buildRAGContext } from '@/lib/ai/rag-context';
import { analyzeQueryIntent } from '@/lib/ai/vector/hybrid-router';
import { semanticSearch } from '@/lib/ai/vector/semantic-search';
import { rateLimit, rateLimitPresets } from '@/lib/middleware/rate-limit';
import { aiReplyStreamSchema, safeValidateInput, formatValidationErrors } from '@/lib/utils/sanitize';

// Node.js runtime kullan - PDF processor ve crypto modülü için gerekli
// Edge runtime Node.js modüllerini desteklemiyor
export const runtime = 'nodejs';
export const maxDuration = 30;

/**
 * POST handler for streaming AI reply generation with RAG support
 */
export async function POST(request: NextRequest) {
  try {
    // =========================================================================
    // RATE LIMITING
    // =========================================================================
    const rateLimitResult = await rateLimit(request, rateLimitPresets.ai);
    if (rateLimitResult) return rateLimitResult;

    // =========================================================================
    // REQUEST VALIDATION (Zod Schema)
    // =========================================================================
    const body = await request.json();
    const validation = safeValidateInput(aiReplyStreamSchema, body);
    
    if (!validation.success) {
      return new Response(
        JSON.stringify({ 
          error: 'Invalid request',
          details: formatValidationErrors(validation.error)
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const { 
      ticketId, 
      customerMessage, 
      customerName, 
      sentiment, 
      priority, 
      ticketStatus 
    } = validation.data;

    // =========================================================================
    // SERVICE AVAILABILITY CHECKS
    // =========================================================================

    // Check if OpenAI is configured
    if (!isOpenAIConfigured()) {
      // Return a fallback response without streaming
      const fallbackReply = `Sayın ${customerName || 'Müşterimiz'},

Mesajınız için teşekkür ederiz. Talebiniz ekibimiz tarafından incelenmektedir.

En kısa sürede size dönüş yapacağız.

Saygılarımızla,
Nova Lojistik Müşteri Hizmetleri`;

      return new Response(
        JSON.stringify({ 
          error: 'OpenAI not configured',
          fallback: fallbackReply 
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Check daily cost limit
    if (costTracker.isDailyLimitExceeded()) {
      return new Response(
        JSON.stringify({ error: 'Daily API cost limit exceeded' }),
        { status: 429, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // =========================================================================
    // HYBRID RAG PIPELINE: Structured + Semantic Search
    // =========================================================================
    
    // Step 1: Extract entities (order IDs, tracking numbers) from message
    const extractionResult = extractEntities(customerMessage);
    console.log(`[RAG] Extracted entities:`, {
      primaryOrderId: extractionResult.primaryOrderId,
      entitiesCount: extractionResult.entities.length,
    });

    // Step 2: Lookup order data if we found an order ID
    let orderData = null;
    if (extractionResult.primaryOrderId) {
      const lookupResult = await lookupOrder(extractionResult.primaryOrderId);
      if (lookupResult.success && lookupResult.order) {
        orderData = lookupResult.order;
        console.log(`[RAG] Order found:`, {
          orderId: orderData.orderId,
          status: orderData.status,
          isDelayed: orderData.isDelayed,
        });
      } else {
        console.log(`[RAG] Order not found: ${extractionResult.primaryOrderId}`);
      }
    }

    // Step 3: Route query to detect intent
    const routingResult = analyzeQueryIntent(customerMessage);
    console.log(`[Hybrid Router] Intent: ${routingResult.intent}, Confidence: ${routingResult.confidence.toFixed(2)}`);

    // Step 4: Semantic search for policy/knowledge base queries
    let semanticContext = '';
    if (routingResult.includeVectorSearch) {
      try {
        const searchResult = await semanticSearch(
          customerMessage,
          routingResult.intent,
          { applyBrandMasking: true }
        );
        
        if (searchResult?.results?.length > 0) {
          // Use .text property (AssembledContext interface)
          semanticContext = searchResult.context?.text || '';
          console.log(`[Semantic Search] Found ${searchResult.results.length} results in ${searchResult.latencyMs}ms`);
          console.log(`[Semantic Search] Top similarity: ${(searchResult.results[0].similarity * 100).toFixed(1)}%`);
          console.log(`[Semantic Search] Context tokens: ${searchResult.context?.totalTokens || 0}`);
          console.log(`[Semantic Search] Context length: ${semanticContext.length} chars`);
        } else {
          console.log(`[Semantic Search] No relevant results found`);
        }
      } catch (error) {
        console.error(`[Semantic Search] Error:`, error);
        // Continue without semantic context
        semanticContext = '';
      }
    }

    // Step 5: Build RAG context with retrieved data
    const ragContext = buildRAGContext(extractionResult, orderData, customerMessage);
    console.log(`[RAG] Context built:`, {
      hasSystemData: ragContext.hasSystemData,
      hasSemanticContext: (semanticContext || '').length > 0,
      semanticContextPreview: semanticContext ? semanticContext.substring(0, 150) + '...' : 'EMPTY',
      dataSources: ragContext.metadata.dataSourcesUsed,
    });

    // =========================================================================
    // AI GENERATION with RAG-enhanced prompt
    // =========================================================================

    // Start cost tracking
    const trackingId = costTracker.startTracking('gpt-4o', 'reply', ticketId);
    const startTime = Date.now();

    // Generate the prompt WITH RAG context AND semantic search results
    const userPrompt = getReplyGenerationPrompt(
      {
        customerMessage,
        customerName: customerName || 'Müşterimiz',
        sentiment: sentiment || 'neutral',
        priority: priority || 'normal',
        ticketStatus: ticketStatus || 'open',
      },
      ragContext,  // Structured data (orders)
      semanticContext  // Semantic search results (policies, knowledge base)
    );

    // Stream the response using Vercel AI SDK
    const result = streamText({
      model: openaiProvider(AI_MODELS.PRIMARY),
      system: SYSTEM_PROMPT_REPLY,
      prompt: userPrompt,
      temperature: 0.7,
      onFinish: async ({ usage }) => {
        // Track usage after streaming completes
        const latencyMs = Date.now() - startTime;
        costTracker.endTracking(
          trackingId,
          usage?.inputTokens || 0,
          usage?.outputTokens || 0,
          true
        );
        
        console.log(`[AI Stream] Reply generated for ticket ${ticketId} in ${latencyMs}ms`, {
          hadOrderContext: ragContext.hasSystemData,
        });
      },
    });

    // Return the streaming response
    return result.toTextStreamResponse();

  } catch (error: any) {
    console.error('[AI Stream] Error:', error);
    
    return new Response(
      JSON.stringify({ error: error.message || 'Failed to generate reply' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}

/**
 * GET handler for health check
 */
export async function GET() {
  try {
    const configured = isOpenAIConfigured();
    const dailyCost = costTracker.getDailyCost();
    const limitExceeded = costTracker.isDailyLimitExceeded();

    return new Response(
      JSON.stringify({
        status: 'ok',
        configured,
        dailyCost,
        limitExceeded,
      }),
      { 
        status: 200, 
        headers: { 'Content-Type': 'application/json' } 
      }
    );
  } catch (error: any) {
    return new Response(
      JSON.stringify({ status: 'error', message: error.message }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
