/**
 * Cost Optimization Test Script
 * 
 * Demonstrates the cost savings achieved through optimization.
 * Run this to compare old vs new costs for typical operations.
 */

import { OPENAI_PRICING } from '@/lib/ai/cost-tracker';

// Old configuration
const OLD_CONFIG = {
  PRIMARY_MODEL: 'gpt-4o',
  FAST_MODEL: 'gpt-4o-mini',
  SENTIMENT_MAX_TOKENS: 200,
  PRIORITY_MAX_TOKENS: 250,
  COMBINED_MAX_TOKENS: 400,
  REPLY_MAX_TOKENS: 600,
  AVG_PROMPT_TOKENS: 500, // Average tokens in prompts
  PRICING: {
    'gpt-4o': { input: 2.50, output: 10.00 },
    'gpt-4o-mini': { input: 0.15, output: 0.60 },
  },
};

// New configuration
const NEW_CONFIG = {
  PRIMARY_MODEL: 'gpt-4o-mini',
  FAST_MODEL: 'gpt-4o-mini',
  SENTIMENT_MAX_TOKENS: 100,
  PRIORITY_MAX_TOKENS: 120,
  COMBINED_MAX_TOKENS: 200,
  REPLY_MAX_TOKENS: 300,
  AVG_PROMPT_TOKENS: 150, // Reduced through prompt shortening
  PRICING: OPENAI_PRICING,
};

interface CostCalculation {
  operation: string;
  inputTokens: number;
  outputTokens: number;
  inputCost: number;
  outputCost: number;
  totalCost: number;
}

function calculateOperationCost(
  operation: string,
  inputTokens: number,
  outputTokens: number,
  model: 'gpt-4o' | 'gpt-4o-mini',
  pricing: any
): CostCalculation {
  const priceData = pricing[model];
  const inputCost = (inputTokens / 1_000_000) * priceData.input;
  const outputCost = (outputTokens / 1_000_000) * priceData.output;
  
  return {
    operation,
    inputTokens,
    outputTokens,
    inputCost,
    outputCost,
    totalCost: inputCost + outputCost,
  };
}

function calculateTicketCost(config: typeof OLD_CONFIG): CostCalculation[] {
  return [
    calculateOperationCost(
      'Sentiment Analysis',
      config.AVG_PROMPT_TOKENS,
      config.SENTIMENT_MAX_TOKENS,
      config.FAST_MODEL as 'gpt-4o' | 'gpt-4o-mini',
      config.PRICING
    ),
    calculateOperationCost(
      'Priority Detection',
      config.AVG_PROMPT_TOKENS + 50, // includes sentiment result
      config.PRIORITY_MAX_TOKENS,
      config.FAST_MODEL as 'gpt-4o' | 'gpt-4o-mini',
      config.PRICING
    ),
    calculateOperationCost(
      'Reply Generation',
      config.AVG_PROMPT_TOKENS + 100, // includes analysis + order data
      config.REPLY_MAX_TOKENS,
      config.PRIMARY_MODEL as 'gpt-4o' | 'gpt-4o-mini',
      config.PRICING
    ),
  ];
}

function printCostComparison() {
  console.log('╔════════════════════════════════════════════════════════════════╗');
  console.log('║           DESKAI COST OPTIMIZATION COMPARISON                  ║');
  console.log('╚════════════════════════════════════════════════════════════════╝\n');

  console.log('📊 OLD CONFIGURATION (GPT-4o + GPT-4o-mini mix):');
  console.log('─'.repeat(70));
  const oldCosts = calculateTicketCost(OLD_CONFIG);
  let oldTotal = 0;
  
  oldCosts.forEach(cost => {
    console.log(`\n${cost.operation}:`);
    console.log(`  Input:  ${cost.inputTokens.toString().padStart(4)} tokens × $${OLD_CONFIG.PRICING[OLD_CONFIG.FAST_MODEL as keyof typeof OLD_CONFIG.PRICING]?.input || OLD_CONFIG.PRICING['gpt-4o'].input}/M = $${cost.inputCost.toFixed(6)}`);
    console.log(`  Output: ${cost.outputTokens.toString().padStart(4)} tokens × $${OLD_CONFIG.PRICING[cost.operation.includes('Reply') ? OLD_CONFIG.PRIMARY_MODEL as keyof typeof OLD_CONFIG.PRICING : OLD_CONFIG.FAST_MODEL as keyof typeof OLD_CONFIG.PRICING]?.output || 10}/M = $${cost.outputCost.toFixed(6)}`);
    console.log(`  Total:  $${cost.totalCost.toFixed(6)}`);
    oldTotal += cost.totalCost;
  });
  
  console.log('\n' + '─'.repeat(70));
  console.log(`TOTAL COST PER TICKET (OLD): $${oldTotal.toFixed(6)}`);

  console.log('\n\n💰 NEW CONFIGURATION (GPT-4o-mini only + optimized):');
  console.log('─'.repeat(70));
  const newCosts = calculateTicketCost(NEW_CONFIG);
  let newTotal = 0;
  
  newCosts.forEach(cost => {
    console.log(`\n${cost.operation}:`);
    console.log(`  Input:  ${cost.inputTokens.toString().padStart(4)} tokens × $${NEW_CONFIG.PRICING['gpt-4o-mini'].input}/M = $${cost.inputCost.toFixed(6)}`);
    console.log(`  Output: ${cost.outputTokens.toString().padStart(4)} tokens × $${NEW_CONFIG.PRICING['gpt-4o-mini'].output}/M = $${cost.outputCost.toFixed(6)}`);
    console.log(`  Total:  $${cost.totalCost.toFixed(6)}`);
    newTotal += cost.totalCost;
  });
  
  console.log('\n' + '─'.repeat(70));
  console.log(`TOTAL COST PER TICKET (NEW): $${newTotal.toFixed(6)}`);

  // Calculate savings
  const savings = oldTotal - newTotal;
  const savingsPercent = ((savings / oldTotal) * 100).toFixed(1);
  
  console.log('\n\n✨ COST SAVINGS SUMMARY:');
  console.log('═'.repeat(70));
  console.log(`Cost Reduction per Ticket: $${savings.toFixed(6)} (${savingsPercent}% savings)`);
  console.log(`\nScaled Projections:`);
  console.log(`  100 tickets/day   → Save $${(savings * 100).toFixed(2)}/day  → $${(savings * 100 * 30).toFixed(2)}/month`);
  console.log(`  500 tickets/day   → Save $${(savings * 500).toFixed(2)}/day  → $${(savings * 500 * 30).toFixed(2)}/month`);
  console.log(`  1000 tickets/day  → Save $${(savings * 1000).toFixed(2)}/day → $${(savings * 1000 * 30).toFixed(2)}/month`);
  console.log(`  5000 tickets/day  → Save $${(savings * 5000).toFixed(2)}/day → $${(savings * 5000 * 30).toFixed(2)}/month`);
  
  console.log('\n\n🎯 KEY OPTIMIZATIONS:');
  console.log('─'.repeat(70));
  console.log('1. ✅ Model Migration: All operations use GPT-4o-mini (17x cheaper)');
  console.log('2. ✅ Token Reduction: Output limits cut by 50%');
  console.log('3. ✅ Prompt Shortening: Input tokens reduced by 70%');
  console.log('4. ✅ RAG Integration: Better context = better results with smaller model');
  console.log('\n' + '═'.repeat(70));
}

// Run the comparison
printCostComparison();

export { calculateOperationCost, calculateTicketCost };
