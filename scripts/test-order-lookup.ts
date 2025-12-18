/**
 * Test Script for Order Lookup with Supabase
 * 
 * This script tests the order-service.ts Supabase integration
 * by looking up sample orders from the database.
 * 
 * Run with: npm run test:order
 */

import { lookupOrder, formatOrderSummary, getOrderStatusSummary } from '@/lib/ai/order-service';

async function testOrderLookup() {
  console.log('🧪 Testing Order Lookup with Supabase\n');
  console.log('='.repeat(60));

  // Test cases: Sample order IDs from the imported CSV
  const testOrderIds = [
    'ORD-12121',   // Should exist (first order in CSV)
    'ORD-99999',   // May not exist
    'ORD-77300',   // Should exist
    'ORD-88112',   // Should exist
    'invalid-id',  // Invalid format test
  ];

  for (const orderId of testOrderIds) {
    console.log(`\n📦 Testing Order: ${orderId}`);
    console.log('-'.repeat(60));

    const result = await lookupOrder(orderId);

    if (result.success && result.order) {
      console.log('✅ Order Found!');
      console.log(formatOrderSummary(result.order));
      
      const summary = getOrderStatusSummary(result.order);
      console.log(`\n🔍 Status Summary:`);
      console.log(`   Problematic: ${summary.isProblematic ? 'YES' : 'NO'}`);
      console.log(`   Severity: ${summary.problemSeverity}`);
      console.log(`   Summary: ${summary.summaryText}`);
      if (summary.suggestedAction) {
        console.log(`   Action: ${summary.suggestedAction}`);
      }
    } else {
      console.log(`❌ Order Not Found: ${result.error}`);
    }

    console.log(`⏱️  Lookup Time: ${result.lookupTimeMs.toFixed(2)}ms`);
  }

  console.log('\n' + '='.repeat(60));
  console.log('✅ Test Complete!');
}

// Run the test
testOrderLookup().catch(error => {
  console.error('❌ Test Failed:', error);
  process.exit(1);
});
