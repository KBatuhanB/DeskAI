/**
 * Server Actions for AI Operations
 * 
 * Server-side actions for AI-powered ticket analysis and reply generation.
 * Uses OpenAI GPT-4o models with rate limiting and cost tracking.
 * 
 * @module actions/ai-actions
 */

'use server';

import { revalidatePath } from 'next/cache';
import {
  analyzeSentiment,
  detectPriority,
  analyzeTicket,
  generateReply,
  healthCheck,
  isOpenAIConfigured,
  costTracker,
} from '@/lib/ai';
import { updateTicket } from '@/lib/db/queries';

// ============================================================================
// TYPES
// ============================================================================

export interface AnalysisResult {
  sentiment: 'angry' | 'neutral' | 'satisfied' | 'potential';
  priority: 'urgent' | 'high' | 'normal' | 'low';
  confidence: number;
  keywords?: string[];
  summary?: string;
}

export interface ReplyResult {
  reply: string;
  usage?: {
    inputTokens: number;
    outputTokens: number;
    cost: number;
    latencyMs: number;
  };
}

export interface ActionResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

// ============================================================================
// SENTIMENT ANALYSIS ACTION
// ============================================================================

/**
 * Analyze ticket sentiment using AI
 * 
 * @param ticketId - The ticket ID
 * @param messageText - The customer message to analyze
 * @returns Analysis result with sentiment and confidence
 */
export async function analyzeTicketSentimentAction(
  ticketId: string,
  messageText: string
): Promise<ActionResponse<{ sentiment: string; confidence: number }>> {
  try {
    // Check if OpenAI is configured
    if (!isOpenAIConfigured()) {
      console.warn('[analyzeTicketSentimentAction] OpenAI not configured, using fallback');
      return {
        success: true,
        data: { sentiment: 'neutral', confidence: 0.5 },
      };
    }

    const result = await analyzeSentiment(messageText, ticketId);

    if (!result.success || !result.data) {
      return { success: false, error: result.error || 'Analysis failed' };
    }

    // Update ticket with new sentiment
    try {
      console.log('[analyzeTicketSentimentAction] Updating ticket sentiment:', ticketId, result.data.sentiment);
      await updateTicket(ticketId, { ai_sentiment: result.data.sentiment });
      console.log('[analyzeTicketSentimentAction] ✅ Ticket sentiment updated');
      revalidatePath(`/dashboard/tickets/${ticketId}`);
      revalidatePath('/dashboard/tickets');
      revalidatePath('/dashboard');
    } catch (dbError: any) {
      console.error('[analyzeTicketSentimentAction] ❌ Failed to update ticket:', dbError.message);
    }

    return {
      success: true,
      data: {
        sentiment: result.data.sentiment,
        confidence: result.data.confidence,
      },
    };
  } catch (error: any) {
    console.error('[analyzeTicketSentimentAction] Error:', error);
    return { success: false, error: error.message };
  }
}

// ============================================================================
// PRIORITY DETECTION ACTION
// ============================================================================

/**
 * Detect ticket priority using AI
 * 
 * @param ticketId - The ticket ID
 * @param messageText - The customer message
 * @param sentiment - Previously detected sentiment
 * @returns Priority level with confidence
 */
export async function detectTicketPriorityAction(
  ticketId: string,
  messageText: string,
  sentiment: string
): Promise<ActionResponse<{ priority: string; confidence: number }>> {
  try {
    if (!isOpenAIConfigured()) {
      return {
        success: true,
        data: { priority: 'normal', confidence: 0.5 },
      };
    }

    const result = await detectPriority(messageText, sentiment, ticketId);

    if (!result.success || !result.data) {
      return { success: false, error: result.error || 'Detection failed' };
    }

    // Update ticket with new priority
    try {
      console.log('[detectTicketPriorityAction] Updating ticket priority:', ticketId, result.data.priority);
      await updateTicket(ticketId, { ai_priority: result.data.priority });
      console.log('[detectTicketPriorityAction] ✅ Ticket priority updated');
      revalidatePath(`/dashboard/tickets/${ticketId}`);
    } catch (dbError: any) {
      console.error('[detectTicketPriorityAction] ❌ Failed to update ticket:', dbError.message);
    }

    return {
      success: true,
      data: {
        priority: result.data.priority,
        confidence: result.data.confidence,
      },
    };
  } catch (error: any) {
    console.error('[detectTicketPriorityAction] Error:', error);
    return { success: false, error: error.message };
  }
}

// ============================================================================
// COMBINED ANALYSIS ACTION (Cost Optimized)
// ============================================================================

/**
 * Analyze ticket for both sentiment and priority in one call
 * More cost-effective than separate calls
 * 
 * @param ticketId - The ticket ID
 * @param messageText - The customer message
 * @returns Combined analysis result
 */
export async function analyzeTicketFullAction(
  ticketId: string,
  messageText: string
): Promise<ActionResponse<AnalysisResult>> {
  try {
    if (!isOpenAIConfigured()) {
      return {
        success: true,
        data: {
          sentiment: 'neutral',
          priority: 'normal',
          confidence: 0.5,
          keywords: [],
          summary: 'AI analysis not available',
        },
      };
    }

    const result = await analyzeTicket(messageText, ticketId);

    if (!result.success || !result.data) {
      return { success: false, error: result.error || 'Analysis failed' };
    }

    // Update ticket with analysis results
    try {
      console.log('[analyzeTicketFullAction] Updating ticket with:', {
        ticketId,
        ai_sentiment: result.data.sentiment,
        ai_priority: result.data.priority,
      });
      
      await updateTicket(ticketId, {
        ai_sentiment: result.data.sentiment,
        ai_priority: result.data.priority,
      });
      
      console.log('[analyzeTicketFullAction] ✅ Ticket updated successfully');
      
      revalidatePath(`/dashboard/tickets/${ticketId}`);
      revalidatePath('/dashboard/tickets');
      revalidatePath('/dashboard');
    } catch (dbError: any) {
      console.error('[analyzeTicketFullAction] ❌ Failed to update ticket:', dbError.message);
      // Still return success for the analysis, but include a warning
      return {
        success: true,
        data: result.data,
        error: `Analysis succeeded but save failed: ${dbError.message}`,
      };
    }

    return {
      success: true,
      data: result.data,
    };
  } catch (error: any) {
    console.error('[analyzeTicketFullAction] Error:', error);
    return { success: false, error: error.message };
  }
}

// ============================================================================
// REPLY GENERATION ACTION
// ============================================================================

/**
 * Generate AI reply suggestion for a ticket
 * 
 * @param ticketId - The ticket ID
 * @param customerMessage - The customer's message
 * @param customerName - The customer's name
 * @param sentiment - Detected sentiment
 * @param priority - Detected priority
 * @param ticketStatus - Current ticket status
 * @returns Generated reply with usage stats
 */
export async function generateAIReplyAction(
  ticketId: string,
  customerMessage: string,
  customerName: string = 'Müşterimiz',
  sentiment: string = 'neutral',
  priority: string = 'normal',
  ticketStatus: string = 'open'
): Promise<ActionResponse<ReplyResult>> {
  try {
    if (!isOpenAIConfigured()) {
      // Return a helpful default reply when AI is not configured
      return {
        success: true,
        data: {
          reply: `Sayın ${customerName},

Mesajınız için teşekkür ederiz. Talebiniz ekibimiz tarafından incelenmektedir.

En kısa sürede size dönüş yapacağız.

Saygılarımızla,
Nova Lojistik Müşteri Hizmetleri`,
        },
      };
    }

    const result = await generateReply({
      customerMessage,
      customerName,
      sentiment,
      priority,
      ticketStatus,
      ticketId,
    });

    if (!result.success || !result.data) {
      return { success: false, error: result.error || 'Reply generation failed' };
    }

    // Save the generated reply to the ticket
    try {
      await updateTicket(ticketId, { ai_suggested_reply: result.data });
      revalidatePath(`/dashboard/tickets/${ticketId}`);
    } catch (dbError) {
      console.error('[generateAIReplyAction] Failed to save reply:', dbError);
    }

    return {
      success: true,
      data: {
        reply: result.data,
        usage: result.usage,
      },
    };
  } catch (error: any) {
    console.error('[generateAIReplyAction] Error:', error);
    return { success: false, error: error.message };
  }
}

// ============================================================================
// UTILITY ACTIONS
// ============================================================================

/**
 * Check AI service health and configuration
 * @returns Health status
 */
export async function checkAIHealthAction(): Promise<ActionResponse<{
  configured: boolean;
  connected: boolean;
  dailyCost: number;
  dailyLimit: number;
}>> {
  try {
    const health = await healthCheck();
    const dailyCost = costTracker.getDailyCost();

    return {
      success: true,
      data: {
        configured: health.configured,
        connected: health.connected,
        dailyCost,
        dailyLimit: 10.00, // Default daily limit
      },
    };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * Get AI usage statistics
 * @returns Usage statistics
 */
export async function getAIUsageStatsAction(): Promise<ActionResponse<{
  totalCalls: number;
  totalCost: number;
  averageLatencyMs: number;
  successRate: number;
}>> {
  try {
    const stats = costTracker.getStats();

    return {
      success: true,
      data: {
        totalCalls: stats.totalCalls,
        totalCost: stats.totalCost,
        averageLatencyMs: stats.averageLatencyMs,
        successRate: stats.successRate,
      },
    };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * Save AI-generated reply to ticket
 * 
 * @param ticketId - The ticket UUID
 * @param reply - The AI-generated reply
 * @returns Promise with success status
 */
export async function saveAIReplyAction(ticketId: string, reply: string) {
  try {
    await updateTicket(ticketId, { ai_suggested_reply: reply });
    revalidatePath(`/dashboard/tickets/${ticketId}`);
    
    revalidatePath(`/dashboard/tickets/${ticketId}`);
    
    return { success: true };
  } catch (error: any) {
    console.error('[saveAIReplyAction] Error:', error);
    return { success: false, error: error.message };
  }
}
