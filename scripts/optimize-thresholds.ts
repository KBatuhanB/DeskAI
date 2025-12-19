/**
 * Threshold Optimization Script
 * Tests various queries to find optimal similarity thresholds
 */

import { createClient } from '@supabase/supabase-js';
import { generateEmbedding } from '../lib/ai/vector/embeddings';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

interface TestQuery {
  query: string;
  intent: string;
  expectedKeywords: string[];
  length: 'short' | 'medium' | 'long';
}

const TEST_QUERIES: TestQuery[] = [
  // Short queries
  { query: 'return policy', intent: 'POLICY', expectedKeywords: ['return', 'refund', 'money'], length: 'short' },
  { query: 'damaged package', intent: 'COMPLAINT', expectedKeywords: ['damage', 'claim', 'compensation'], length: 'short' },
  { query: 'customs duties', intent: 'PRICING', expectedKeywords: ['duties', 'taxes', 'customs'], length: 'short' },
  { query: 'prohibited items', intent: 'POLICY', expectedKeywords: ['prohibited', 'restricted', 'forbidden'], length: 'short' },
  
  // Medium queries
  { query: 'What is your return policy for damaged items?', intent: 'POLICY', expectedKeywords: ['return', 'damage', 'policy'], length: 'medium' },
  { query: 'How do customs duties work for international shipments?', intent: 'PRICING', expectedKeywords: ['customs', 'duties', 'international'], length: 'medium' },
  { query: 'Can I ship batteries and electronics?', intent: 'POLICY', expectedKeywords: ['batteries', 'prohibited', 'restricted'], length: 'medium' },
  { query: 'What items cannot be shipped?', intent: 'POLICY', expectedKeywords: ['prohibited', 'restricted', 'cannot'], length: 'medium' },
  
  // Long queries
  { query: 'I received a damaged package yesterday and want to know the complete process for returning it and getting a refund including timelines', intent: 'POLICY', expectedKeywords: ['damage', 'return', 'refund', 'process'], length: 'long' },
  { query: 'My international shipment is being held at customs and they are asking for duty payments but I was not informed about these charges beforehand', intent: 'PRICING', expectedKeywords: ['customs', 'duties', 'international', 'charges'], length: 'long' },
];

async function testQuery(query: TestQuery, threshold: number): Promise<{
  query: string;
  intent: string;
  length: string;
  threshold: number;
  resultsFound: number;
  topSimilarity: number;
  avgSimilarity: number;
  relevantCount: number;
  latency: number;
}> {
  const startTime = Date.now();
  const supabase = createClient(supabaseUrl, supabaseKey);
  
  // Generate embedding
  const { embedding } = await generateEmbedding({
    text: query.query,
    model: 'text-embedding-3-small'
  });
  
  // Search with threshold
  const { data: results, error } = await supabase.rpc('match_documents', {
    query_embedding: embedding,
    match_threshold: threshold,
    match_count: 10
  });
  
  const latency = Date.now() - startTime;
  
  if (error || !results) {
    return {
      query: query.query,
      intent: query.intent,
      length: query.length,
      threshold,
      resultsFound: 0,
      topSimilarity: 0,
      avgSimilarity: 0,
      relevantCount: 0,
      latency
    };
  }
  
  // Calculate metrics
  const topSimilarity = results.length > 0 ? results[0].similarity : 0;
  const avgSimilarity = results.length > 0 
    ? results.reduce((sum: number, r: any) => sum + r.similarity, 0) / results.length 
    : 0;
  
  // Count relevant results (contain expected keywords)
  const relevantCount = results.filter((r: any) => 
    query.expectedKeywords.some(kw => 
      r.content.toLowerCase().includes(kw.toLowerCase())
    )
  ).length;
  
  return {
    query: query.query,
    intent: query.intent,
    length: query.length,
    threshold,
    resultsFound: results.length,
    topSimilarity,
    avgSimilarity,
    relevantCount,
    latency
  };
}

async function optimizeThresholds() {
  console.log('═'.repeat(80));
  console.log('  THRESHOLD OPTIMIZATION ANALYSIS');
  console.log('═'.repeat(80));
  
  const thresholds = [0.25, 0.30, 0.35, 0.40, 0.45, 0.50];
  const results: any[] = [];
  
  console.log('\n🔍 Testing queries with different thresholds...\n');
  
  for (const query of TEST_QUERIES) {
    console.log(`Testing: "${query.query.substring(0, 60)}..." (${query.length})`);
    
    for (const threshold of thresholds) {
      const result = await testQuery(query, threshold);
      results.push(result);
      
      if (result.resultsFound > 0) {
        console.log(`  Threshold ${threshold}: ${result.resultsFound} results, top similarity: ${(result.topSimilarity * 100).toFixed(1)}%, relevant: ${result.relevantCount}`);
      }
    }
    console.log('');
  }
  
  // Analysis
  console.log('\n' + '═'.repeat(80));
  console.log('  ANALYSIS BY QUERY LENGTH');
  console.log('═'.repeat(80));
  
  const lengthGroups = ['short', 'medium', 'long'];
  
  for (const length of lengthGroups) {
    const lengthResults = results.filter(r => r.length === length);
    
    console.log(`\n📏 ${length.toUpperCase()} QUERIES:\n`);
    
    for (const threshold of thresholds) {
      const thresholdResults = lengthResults.filter(r => r.threshold === threshold);
      const avgResults = thresholdResults.reduce((sum, r) => sum + r.resultsFound, 0) / thresholdResults.length;
      const avgRelevant = thresholdResults.reduce((sum, r) => sum + r.relevantCount, 0) / thresholdResults.length;
      const avgTopSim = thresholdResults.reduce((sum, r) => sum + r.topSimilarity, 0) / thresholdResults.length;
      const precision = avgResults > 0 ? (avgRelevant / avgResults) * 100 : 0;
      
      console.log(`  Threshold ${threshold}:`);
      console.log(`    Avg Results: ${avgResults.toFixed(1)}`);
      console.log(`    Avg Relevant: ${avgRelevant.toFixed(1)}`);
      console.log(`    Precision: ${precision.toFixed(1)}%`);
      console.log(`    Avg Top Similarity: ${(avgTopSim * 100).toFixed(1)}%`);
    }
  }
  
  // Recommendations
  console.log('\n' + '═'.repeat(80));
  console.log('  RECOMMENDATIONS');
  console.log('═'.repeat(80));
  
  // Find optimal threshold for each query length
  const recommendations: any = {};
  
  for (const length of lengthGroups) {
    const lengthResults = results.filter(r => r.length === length);
    let bestThreshold = 0.35;
    let bestScore = 0;
    
    for (const threshold of thresholds) {
      const thresholdResults = lengthResults.filter(r => r.threshold === threshold);
      const avgRelevant = thresholdResults.reduce((sum, r) => sum + r.relevantCount, 0) / thresholdResults.length;
      const avgResults = thresholdResults.reduce((sum, r) => sum + r.resultsFound, 0) / thresholdResults.length;
      
      // Score = relevant results (want high) / total results (want moderate, not too many)
      // Prefer 3-5 relevant results
      const score = avgRelevant * (1 - Math.abs(avgResults - 4) / 10);
      
      if (score > bestScore) {
        bestScore = score;
        bestThreshold = threshold;
      }
    }
    
    recommendations[length] = bestThreshold;
  }
  
  console.log('\n✅ Optimal Thresholds by Query Length:\n');
  console.log(`   Short queries:  ${recommendations.short}`);
  console.log(`   Medium queries: ${recommendations.medium}`);
  console.log(`   Long queries:   ${recommendations.long}`);
  
  // Intent-based recommendations
  console.log('\n✅ Recommended Thresholds by Intent:\n');
  
  const intentGroups = ['POLICY', 'PRICING', 'COMPLAINT'];
  for (const intent of intentGroups) {
    const intentResults = results.filter(r => r.intent === intent);
    
    let bestThreshold = 0.35;
    let bestPrecision = 0;
    
    for (const threshold of thresholds) {
      const thresholdResults = intentResults.filter(r => r.threshold === threshold);
      if (thresholdResults.length === 0) continue;
      
      const avgRelevant = thresholdResults.reduce((sum, r) => sum + r.relevantCount, 0) / thresholdResults.length;
      const avgResults = thresholdResults.reduce((sum, r) => sum + r.resultsFound, 0) / thresholdResults.length;
      const precision = avgResults > 0 ? (avgRelevant / avgResults) : 0;
      
      if (precision > bestPrecision && avgResults >= 2) {
        bestPrecision = precision;
        bestThreshold = threshold;
      }
    }
    
    console.log(`   ${intent}: ${bestThreshold} (precision: ${(bestPrecision * 100).toFixed(1)}%)`);
  }
  
  console.log('\n💡 General Recommendation: 0.35 - 0.40 for most queries');
  console.log('   Lower (0.30-0.35) for: exploratory queries, complaints');
  console.log('   Higher (0.40-0.45) for: specific policy lookups, pricing\n');
}

optimizeThresholds().catch(console.error);
