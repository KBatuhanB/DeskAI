/**
 * Auto-Analysis Actions
 * 
 * Server actions for automatically analyzing tickets with null sentiment/priority.
 * Detects unanalyzed tickets and triggers AI analysis in the background.
 * 
 * @module actions/auto-analyze-actions
 */

'use server';

import { getTickets } from '@/lib/db/queries';
import { analyzeTicket } from '@/lib/ai/services';
import { updateTicket } from '@/lib/db/queries';
import { isOpenAIConfigured } from '@/lib/ai/openai-client';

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

    // Fetch all tickets
    const allTickets = await getTickets(undefined, 500); // Get up to 500 tickets

    // Filter tickets with null/empty sentiment or priority
    const unanalyzedTickets = allTickets.filter(ticket => {
      const hasNullSentiment = !ticket.ai_sentiment || ticket.ai_sentiment.trim() === '';
      const hasNullPriority = !ticket.ai_priority || ticket.ai_priority.trim() === '';
      return hasNullSentiment || hasNullPriority;
    });

    console.log(`[Auto-Analyze] Found ${unanalyzedTickets.length} unanalyzed tickets`);

    if (unanalyzedTickets.length === 0) {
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
        await updateTicket(ticket.id, {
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
