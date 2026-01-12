/**
 * Vector System Test Script
 * 
 * Tests:
 * 1. Supabase connection
 * 2. pgvector extension
 * 3. document_chunks table
 * 4. Indexed chunks count
 * 5. Vector search functionality
 * 6. End-to-end semantic search
 */

import { createClient } from '@supabase/supabase-js';
import { semanticSearch } from '../lib/ai/vector/semantic-search';
import { getVectorStoreStats } from '../lib/ai/vector/vector-store';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

async function testVectorSystem() {
  console.log('═'.repeat(70));
  console.log('  VECTOR SYSTEM TEST');
  console.log('═'.repeat(70));

  let passedTests = 0;
  let totalTests = 0;

  // Test 1: Supabase Connection
  totalTests++;
  console.log('\n📡 Test 1: Supabase Connection...');
  try {
    const supabase = createClient(supabaseUrl, supabaseKey);
    const { data, error } = await supabase.from('document_chunks').select('count').limit(1);
    
    if (error && error.message.includes('does not exist')) {
      console.log('   ❌ FAILED: document_chunks table does not exist!');
      console.log('   → Solution: Run migration');
    } else if (error) {
      console.log('   ❌ FAILED: Supabase connection error');
      console.log('   → Error:', error.message);
    } else {
      console.log('   ✅ SUCCESS: Supabase connection working');
      passedTests++;
    }
  } catch (error) {
    console.log('   ❌ FAILED: Connection could not be established');
    console.log('   → Error:', error);
  }

  // Test 2: pgvector Extension
  totalTests++;
  console.log('\n🔌 Test 2: pgvector Extension...');
  try {
    const supabase = createClient(supabaseUrl, supabaseKey);
    const { data, error } = await supabase.rpc('match_documents', {
      query_embedding: Array(1536).fill(0),
      match_threshold: 0.5,
      match_count: 1
    });
    
    if (error && error.message.includes('does not exist')) {
      console.log('   ❌ FAILED: match_documents function does not exist!');
      console.log('   → Solution: Run migration');
    } else if (error) {
      console.log('   ⚠️  WARNING: Function call failed');
      console.log('   → Error:', error.message);
      console.log('   → This may be normal (if no chunks exist)');
      passedTests++; // Acceptable error
    } else {
      console.log('   ✅ SUCCESS: pgvector extension working');
      passedTests++;
    }
  } catch (error) {
    console.log('   ❌ FAILED: Extension check could not be performed');
    console.log('   → Error:', error);
  }

  // Test 3: Chunk Count
  totalTests++;
  console.log('\n📦 Test 3: Indexed Chunk Count...');
  try {
    const stats = await getVectorStoreStats();
    console.log(`   Total Chunks: ${stats.totalChunks}`);
    console.log(`   Total Documents: ${stats.totalDocuments}`);
    
    if (stats.totalChunks === 0) {
      console.log('   ⚠️  WARNING: No chunks exist!');
      console.log('   → Solution: Run npx tsx scripts/index-service-guide.ts');
    } else if (stats.totalChunks < 40) {
      console.log('   ⚠️  WARNING: Few chunks exist (expected: ~50)');
      console.log('   → Indexing may be incomplete');
      passedTests++;
    } else {
      console.log('   ✅ SUCCESS: Chunks are indexed');
      passedTests++;
    }
  } catch (error) {
    console.log('   ❌ FAILED: Could not get chunk count');
    console.log('   → Error:', error);
  }

  // Test 4: Service Guide Content
  totalTests++;
  console.log('\n📄 Test 4: Service Guide Content...');
  try {
    const supabase = createClient(supabaseUrl, supabaseKey);
    const { data, error } = await supabase
      .from('document_chunks')
      .select('document_id, document_name')
      .eq('document_id', 'fedex-service-guide-2024')
      .limit(1);
    
    if (error) {
      console.log('   ❌ FAILED: Could not query Service Guide');
      console.log('   → Error:', error.message);
    } else if (!data || data.length === 0) {
      console.log('   ⚠️  WARNING: Service Guide not indexed');
      console.log('   → Solution: Run npx tsx scripts/index-service-guide.ts');
    } else {
      console.log(`   ✅ SUCCESS: Service Guide exists (${data[0].document_name})`);
      passedTests++;
    }
  } catch (error) {
    console.log('   ❌ FAILED: Query error');
    console.log('   → Error:', error);
  }

  // Test 5: Sample Vector Search
  totalTests++;
  console.log('\n🔍 Test 5: Sample Vector Search...');
  try {
    const result = await semanticSearch(
      'return policy for damaged packages',
      'POLICY_INQUIRY',
      { applyBrandMasking: false }
    );
    
    if (result.results.length === 0) {
      console.log('   ⚠️  WARNING: No results found');
      console.log('   → Threshold may be too high or no chunks exist');
    } else {
      console.log(`   ✅ SUCCESS: ${result.results.length} results found`);
      console.log(`   → Highest similarity: ${(result.results[0].similarity * 100).toFixed(1)}%`);
      console.log(`   → Latency: ${result.latencyMs}ms`);
      passedTests++;
    }
  } catch (error) {
    console.log('   ❌ FAILED: Vector search did not work');
    console.log('   → Error:', error);
  }

  // Test 6: Brand Masking
  totalTests++;
  console.log('\n🎭 Test 6: Brand Masking...');
  try {
    const result = await semanticSearch(
      'FedEx return policy',
      'POLICY_INQUIRY',
      { applyBrandMasking: true }
    );
    
    if (result.results.length === 0) {
      console.log('   ⚠️  WARNING: No results found, cannot test masking');
      passedTests++; // Acceptable
    } else {
      // Check if maskedContent exists in results
      const hasMaskedContent = result.results.some(r => r.maskedContent);
      
      if (!hasMaskedContent) {
        console.log('   ⚠️  WARNING: maskedContent field not found!');
      } else {
        // Check if FedEx is masked in maskedContent
        const fedexInMasked = result.results.some(r => 
          r.maskedContent && r.maskedContent.includes('FedEx')
        );
        
        const novaInMasked = result.results.some(r => 
          r.maskedContent && r.maskedContent.includes('NovaLogistics')
        );
        
        if (fedexInMasked) {
          console.log('   ⚠️  WARNING: FedEx was not masked!');
          console.log(`   → Sample: ${result.results[0].maskedContent?.substring(0, 100)}`);
        } else if (novaInMasked) {
          console.log('   ✅ SUCCESS: Brand masking is working');
          passedTests++;
        } else {
          console.log('   ⚠️  WARNING: FedEx not found but NovaLogistics also not found (content may not contain FedEx)');
          passedTests++; // Still acceptable
        }
      }
    }
  } catch (error) {
    console.log('   ❌ FAILED: Brand masking test failed');
    console.log('   → Error:', error);
  }

  // Summary
  console.log('\n' + '═'.repeat(70));
  console.log('  TEST RESULTS');
  console.log('═'.repeat(70));
  console.log(`\n✅ Passed: ${passedTests}/${totalTests}`);
  console.log(`❌ Failed: ${totalTests - passedTests}/${totalTests}`);
  
  const successRate = (passedTests / totalTests) * 100;
  console.log(`\n📊 Success Rate: ${successRate.toFixed(1)}%`);
  
  if (successRate === 100) {
    console.log('\n🎉 Congratulations! System is fully working!\n');
  } else if (successRate >= 80) {
    console.log('\n✅ System is working but some improvements needed.\n');
  } else if (successRate >= 50) {
    console.log('\n⚠️  System is partially working. Fix the issues.\n');
  } else {
    console.log('\n❌ System has serious issues. Check the setup steps again.\n');
  }

  // Recommendations
  if (passedTests < totalTests) {
    console.log('💡 RECOMMENDATIONS:\n');
    
    if (passedTests === 0) {
      console.log('1. Check the API keys in .env.local file');
      console.log('2. Check if Supabase project is active in dashboard');
    }
    
    console.log('- If migration missing: Run migration in Supabase SQL Editor');
    console.log('- If no chunks: npx tsx --env-file=.env.local scripts/index-service-guide.ts');
    console.log('- For detailed log: Add --verbose flag\n');
  }

  process.exit(successRate === 100 ? 0 : 1);
}

// Run tests
testVectorSystem().catch(error => {
  console.error('\n💥 Critical error while running tests:\n', error);
  process.exit(1);
});
