/**
 * Test Script for Database Connection
 * 
 * Run this to verify:
 * 1. Supabase connection is working
 * 2. Tables exist and are accessible
 * 3. Sample data can be fetched
 * 
 * Usage: node --loader ts-node/esm scripts/test-db.ts
 * Or add to package.json: "test:db": "tsx scripts/test-db.ts"
 */

import { supabase } from '../lib/db/supabase';
import { getTickets, getDashboardStats } from '../lib/db/queries';

async function testDatabaseConnection() {
  console.log('🔍 Testing Supabase Connection...\n');

  try {
    // Test 1: Raw Supabase query
    console.log('📋 Test 1: Fetching tickets directly from Supabase...');
    const { data, error, count } = await supabase
      .from('Mail')
      .select('*', { count: 'exact' })
      .limit(5);

    if (error) {
      throw error;
    }

    console.log(`✅ Success! Found ${count} total tickets in database`);
    console.log(`📦 Sample tickets (first 5):`);
    console.table(data?.map(t => ({
      id: t.id,
      customer: t.customer_name,
      status: t.status,
      created: new Date(t.created_at).toLocaleDateString('tr-TR'),
    })));

    // Test 2: Query helper functions
    console.log('\n📋 Test 2: Using query helper functions...');
    const tickets = await getTickets(undefined, 5);
    console.log(`✅ getTickets() returned ${tickets.length} tickets`);

    // Test 3: Dashboard stats
    console.log('\n📋 Test 3: Fetching dashboard statistics...');
    const stats = await getDashboardStats();
    console.log('✅ Dashboard Stats:');
    console.log({
      total: stats.total_tickets,
      open: stats.open_tickets,
      urgent: stats.urgent_tickets,
      sentiment_breakdown: stats.sentiment_breakdown,
    });

    console.log('\n✅ All tests passed! Database connection is working perfectly.\n');

  } catch (error: any) {
    console.error('\n❌ Database test failed:');
    console.error('Error:', error.message);
    console.error('\nPossible causes:');
    console.error('1. Check your .env.local file has correct credentials');
    console.error('2. Verify Supabase URL is correct');
    console.error('3. Ensure Mail table exists in Supabase');
    console.error('4. Check if anon key has proper permissions\n');
    process.exit(1);
  }
}

// Run the test
testDatabaseConnection();
