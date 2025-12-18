/**
 * Bulk AI Analysis Script
 * 
 * One-time script to analyze all existing tickets in the database.
 * Performs sentiment and priority analysis for tickets that haven't
 * been analyzed yet or have default values.
 * 
 * Usage: npm run analyze:bulk
 * 
 * Features:
 * - Batch processing with rate limiting
 * - Progress tracking and reporting
 * - Error handling with continuation
 * - Cost estimation before running
 * 
 * @module scripts/bulk-analyze
 */

import { createClient } from '@supabase/supabase-js';
import { analyzeTicket } from '../lib/ai/services';
import { isOpenAIConfigured } from '../lib/ai/openai-client';
import { costTracker } from '../lib/ai/cost-tracker';

// ============================================================================
// CONFIGURATION
// ============================================================================

const BATCH_SIZE = 5; // Process 5 tickets at a time to respect rate limits
const DELAY_BETWEEN_BATCHES_MS = 2000; // 2 second delay between batches

// Initialize Supabase client
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

// ============================================================================
// TYPES
// ============================================================================

interface TicketToAnalyze {
  id: string;
  message_text: string;
  ai_sentiment: string;
  ai_priority: string;
}

interface AnalysisReport {
  total: number;
  analyzed: number;
  failed: number;
  skipped: number;
  estimatedCost: number;
  actualCost: number;
  duration: number;
  errors: Array<{ ticketId: string; error: string }>;
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Sleep for specified milliseconds
 */
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Fetch all tickets that need analysis
 * Criteria: ai_sentiment = 'neutral' (default value)
 */
async function fetchTicketsToAnalyze(): Promise<TicketToAnalyze[]> {
  console.log('📋 Fetching tickets from database...');
  
  const { data, error } = await supabase
    .from('Mail')
    .select('id, message_text, ai_sentiment, ai_priority')
    .order('created_at', { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch tickets: ${error.message}`);
  }

  return data || [];
}

/**
 * Update ticket with analysis results
 */
async function updateTicketAnalysis(
  ticketId: string,
  sentiment: string,
  priority: string
): Promise<void> {
  const { error } = await supabase
    .from('Mail')
    .update({
      ai_sentiment: sentiment,
      ai_priority: priority,
    })
    .eq('id', ticketId);

  if (error) {
    throw new Error(`Failed to update ticket ${ticketId}: ${error.message}`);
  }
}

/**
 * Estimate cost for analyzing tickets
 */
function estimateCost(ticketCount: number): number {
  // gpt-4o-mini pricing: ~$0.00015/1K input, ~$0.0006/1K output
  // Average ~120 input tokens, ~80 output tokens per analysis
  const avgInputTokens = 120;
  const avgOutputTokens = 80;
  const inputCostPer1K = 0.00015;
  const outputCostPer1K = 0.0006;
  
  const totalInputTokens = ticketCount * avgInputTokens;
  const totalOutputTokens = ticketCount * avgOutputTokens;
  
  return (totalInputTokens / 1000 * inputCostPer1K) + 
         (totalOutputTokens / 1000 * outputCostPer1K);
}

// ============================================================================
// MAIN FUNCTION
// ============================================================================

async function main() {
  console.log('╔══════════════════════════════════════════════════════════════╗');
  console.log('║           BULK AI ANALYSIS SCRIPT - DeskAI                   ║');
  console.log('╚══════════════════════════════════════════════════════════════╝\n');

  // Check OpenAI configuration
  if (!isOpenAIConfigured()) {
    console.error('❌ OpenAI is not configured. Please set OPENAI_API_KEY in .env.local');
    process.exit(1);
  }

  console.log('✅ OpenAI configured');

  // Initialize report
  const report: AnalysisReport = {
    total: 0,
    analyzed: 0,
    failed: 0,
    skipped: 0,
    estimatedCost: 0,
    actualCost: 0,
    duration: 0,
    errors: [],
  };

  const startTime = Date.now();

  try {
    // Fetch tickets
    const tickets = await fetchTicketsToAnalyze();
    report.total = tickets.length;

    console.log(`📊 Found ${tickets.length} tickets in database\n`);

    if (tickets.length === 0) {
      console.log('✨ No tickets to analyze. Database is empty.');
      return;
    }

    // Estimate cost
    report.estimatedCost = estimateCost(tickets.length);
    console.log(`💰 Estimated cost: $${report.estimatedCost.toFixed(4)}`);
    console.log(`⏱️  Estimated time: ~${Math.ceil(tickets.length / BATCH_SIZE * 3)} seconds\n`);

    // Process in batches
    console.log('🚀 Starting analysis...\n');

    for (let i = 0; i < tickets.length; i += BATCH_SIZE) {
      const batch = tickets.slice(i, i + BATCH_SIZE);
      const batchNum = Math.floor(i / BATCH_SIZE) + 1;
      const totalBatches = Math.ceil(tickets.length / BATCH_SIZE);

      console.log(`📦 Batch ${batchNum}/${totalBatches} (${batch.length} tickets)`);

      // Process batch in parallel
      const results = await Promise.allSettled(
        batch.map(async (ticket) => {
          try {
            // Analyze ticket
            const result = await analyzeTicket(ticket.message_text, ticket.id);

            if (!result.success || !result.data) {
              throw new Error(result.error || 'Analysis failed');
            }

            // Update database
            await updateTicketAnalysis(
              ticket.id,
              result.data.sentiment,
              result.data.priority
            );

            return {
              ticketId: ticket.id,
              sentiment: result.data.sentiment,
              priority: result.data.priority,
              cost: result.usage?.cost || 0,
            };
          } catch (error: any) {
            throw { ticketId: ticket.id, error: error.message };
          }
        })
      );

      // Process results
      for (const result of results) {
        if (result.status === 'fulfilled') {
          report.analyzed++;
          report.actualCost += result.value.cost;
          console.log(`   ✅ ${result.value.ticketId}: ${result.value.sentiment}/${result.value.priority}`);
        } else {
          report.failed++;
          report.errors.push(result.reason);
          console.log(`   ❌ ${result.reason.ticketId}: ${result.reason.error}`);
        }
      }

      // Delay between batches (except for last batch)
      if (i + BATCH_SIZE < tickets.length) {
        await sleep(DELAY_BETWEEN_BATCHES_MS);
      }
    }

  } catch (error: any) {
    console.error('\n❌ Fatal error:', error.message);
    process.exit(1);
  }

  // Calculate duration
  report.duration = (Date.now() - startTime) / 1000;

  // Print final report
  console.log('\n╔══════════════════════════════════════════════════════════════╗');
  console.log('║                    ANALYSIS REPORT                           ║');
  console.log('╠══════════════════════════════════════════════════════════════╣');
  console.log(`║  Total tickets:     ${report.total.toString().padStart(6)}                              ║`);
  console.log(`║  Successfully analyzed: ${report.analyzed.toString().padStart(4)}                              ║`);
  console.log(`║  Failed:            ${report.failed.toString().padStart(6)}                              ║`);
  console.log(`║  Estimated cost:   $${report.estimatedCost.toFixed(4).padStart(7)}                             ║`);
  console.log(`║  Actual cost:      $${report.actualCost.toFixed(4).padStart(7)}                             ║`);
  console.log(`║  Duration:         ${report.duration.toFixed(1).padStart(6)}s                             ║`);
  console.log('╚══════════════════════════════════════════════════════════════╝');

  if (report.errors.length > 0) {
    console.log('\n⚠️  Errors encountered:');
    for (const err of report.errors) {
      console.log(`   - ${err.ticketId}: ${err.error}`);
    }
  }

  // Show daily usage
  const dailyCost = costTracker.getDailyCost();
  console.log(`\n📊 Today's total API cost: $${dailyCost.toFixed(4)}`);

  console.log('\n✨ Bulk analysis complete!');
}

// Run the script
main().catch((error) => {
  console.error('Script failed:', error);
  process.exit(1);
});
