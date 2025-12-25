/**
 * Auto-Analysis Actions
 * 
 * Server actions for automatically analyzing tickets with null sentiment/priority.
 * Detects unanalyzed tickets and triggers AI analysis in the background.
 * 
 * @module actions/auto-analyze-actions
 */

'use server';

import { getTickets, getTicketById } from '@/lib/db/queries';
import { analyzeTicket } from '@/lib/ai/services';
import { updateTicket } from '@/lib/db/queries';
import { isOpenAIConfigured } from '@/lib/ai/openai-client';
import { supabaseAdmin } from '@/lib/db/supabase';

/**
 * Analyze a single ticket by ID
 * Used when a new ticket arrives via Realtime
 * 
 * @param ticketId - The ID of the ticket to analyze
 * @returns Analysis result
 */
export async function autoAnalyzeSingleTicket(ticketId: number | string) {
  const idString = String(ticketId);
  console.log(`[Auto-Analyze] Analyzing single ticket: ${idString}`);
  
  try {
    // Check if OpenAI is configured
    if (!isOpenAIConfigured()) {
      console.log('[Auto-Analyze] OpenAI not configured, skipping');
      return {
        success: false,
        error: 'OpenAI not configured',
      };
    }

    // Fetch the ticket
    const ticket = await getTicketById(idString);
    
    if (!ticket) {
      console.log(`[Auto-Analyze] Ticket ${ticketId} not found`);
      return {
        success: false,
        error: 'Ticket not found',
      };
    }

    // Check if already analyzed
    if (ticket.ai_sentiment && ticket.ai_priority) {
      console.log(`[Auto-Analyze] Ticket ${ticketId} already analyzed`);
      return {
        success: true,
        message: 'Already analyzed',
        skipped: true,
      };
    }

    // Analyze with AI
    console.log(`[Auto-Analyze] Calling AI for ticket ${ticketId}...`);
    const analysisResult = await analyzeTicket(ticket.message_text);

    if (!analysisResult.success || !analysisResult.data) {
      console.log(`[Auto-Analyze] ✗ AI analysis failed for ticket ${ticketId}:`, analysisResult.error);
      return {
        success: false,
        error: analysisResult.error || 'Analysis failed',
      };
    }

    // Update database
    console.log(`[Auto-Analyze] Updating ticket ${idString} with:`, {
      ai_sentiment: analysisResult.data.sentiment,
      ai_priority: analysisResult.data.priority,
    });
    
    const updateResult = await updateTicket(idString, {
      ai_sentiment: analysisResult.data.sentiment,
      ai_priority: analysisResult.data.priority,
    });

    if (!updateResult) {
      console.log(`[Auto-Analyze] ✗ Failed to update ticket ${idString}`);
      return {
        success: false,
        error: 'Failed to update ticket',
      };
    }

    console.log(`[Auto-Analyze] ✓ Successfully analyzed ticket ${idString}: ${analysisResult.data.sentiment}/${analysisResult.data.priority}`);
    
    return {
      success: true,
      sentiment: analysisResult.data.sentiment,
      priority: analysisResult.data.priority,
    };
  } catch (error: any) {
    console.error(`[Auto-Analyze] Error analyzing ticket ${idString}:`, error);
    return {
      success: false,
      error: error.message || 'Unknown error',
    };
  }
}

/**
 * Find and analyze tickets with null sentiment or priority
 * 
 * This function:
 * 1. Fetches all tickets from the database
 * 2. Filters tickets where ai_sentiment or ai_priority is null/empty
 * 3. Analyzes each ticket with AI
 * 4. Updates the database with results
 * 
 * @returns Object with analysis results
 */
export async function autoAnalyzeNullTickets() {
  try {
    // Check if OpenAI is configured
    if (!isOpenAIConfigured()) {
      return {
        success: false,
        error: 'OpenAI not configured',
        analyzed: 0,
        failed: 0,
      };
    }

    // Directly query for tickets with NULL ai_sentiment or ai_priority
    // This bypasses the normalize functions that convert NULL to default values
    const { data: unanalyzedTickets, error } = await supabaseAdmin
      .from('Mail')
      .select('*')
      .or('ai_sentiment.is.null,ai_priority.is.null')
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) {
      console.error('[Auto-Analyze] Database error:', error);
      return {
        success: false,
        error: error.message,
        analyzed: 0,
        failed: 0,
      };
    }

    console.log(`[Auto-Analyze] Found ${unanalyzedTickets?.length || 0} unanalyzed tickets`);

    if (!unanalyzedTickets || unanalyzedTickets.length === 0) {
      return {
        success: true,
        message: 'No tickets need analysis',
        analyzed: 0,
        failed: 0,
      };
    }

    // Analyze each ticket (with basic error handling)
    let analyzed = 0;
    let failed = 0;

    for (const ticket of unanalyzedTickets) {
      try {
        // Analyze with AI
        const analysisResult = await analyzeTicket(ticket.message_text);

        if (!analysisResult.success || !analysisResult.data) {
          throw new Error(analysisResult.error || 'Analysis failed');
        }

        // Update database
        await updateTicket(String(ticket.id), {
          ai_sentiment: analysisResult.data.sentiment,
          ai_priority: analysisResult.data.priority,
        });

        analyzed++;
        console.log(`[Auto-Analyze] ✓ Analyzed ticket ${ticket.id}: ${analysisResult.data.sentiment}/${analysisResult.data.priority}`);
      } catch (error: any) {
        failed++;
        console.error(`[Auto-Analyze] ✗ Failed to analyze ticket ${ticket.id}:`, error.message);
      }
    }

    return {
      success: true,
      message: `Analyzed ${analyzed} tickets, ${failed} failed`,
      analyzed,
      failed,
      total: unanalyzedTickets.length,
    };
  } catch (error: any) {
    console.error('[Auto-Analyze] Error:', error);
    return {
      success: false,
      error: error.message || 'Failed to auto-analyze tickets',
      analyzed: 0,
      failed: 0,
    };
  }
}

/**
 * Check if there are any unanalyzed tickets
 * 
 * @returns Number of unanalyzed tickets
 */
export async function getUnanalyzedTicketsCount(): Promise<number> {
  try {
    const allTickets = await getTickets(undefined, 500);
    const unanalyzed = allTickets.filter(ticket => {
      const hasNullSentiment = !ticket.ai_sentiment || ticket.ai_sentiment.trim() === '';
      const hasNullPriority = !ticket.ai_priority || ticket.ai_priority.trim() === '';
      return hasNullSentiment || hasNullPriority;
    });
    return unanalyzed.length;
  } catch (error) {
    console.error('[getUnanalyzedTicketsCount] Error:', error);
    return 0;
  }
}
