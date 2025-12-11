/**
 * Quick Database Inspection Script
 * 
 * Checks what tables are available in Supabase
 */

import { supabase } from '../lib/db/supabase';

async function inspectDatabase() {
  console.log('🔍 Inspecting Supabase Schema...\n');

  try {
    // Try to get schema information
    console.log('📋 Attempting to query Mail table...\n');
    
    const { data, error, count } = await supabase
      .from('Mail')
      .select('*', { count: 'exact' })
      .limit(1);

    if (error) {
      console.error('❌ Error querying Mail table:');
      console.error('Message:', error.message);
      console.error('Details:', error.details);
      console.error('Hint:', error.hint);
      console.error('Code:', error.code);
      
      console.log('\n📝 Please check:');
      console.log('1. Table name in Supabase (should be "Mail")');
      console.log('2. RLS (Row Level Security) policies');
      console.log('3. API permissions in Supabase dashboard\n');
      process.exit(1);
    }

    console.log(`✅ Table exists! Found ${count} total records`);
    
    if (data && data.length > 0) {
      console.log('\n📦 Sample record structure:');
      console.log('Columns:', Object.keys(data[0]).join(', '));
      console.log('\n📄 First record:');
      console.log(JSON.stringify(data[0], null, 2));
    }

    console.log('\n✅ Database inspection complete!\n');

  } catch (error: any) {
    console.error('\n❌ Unexpected error:');
    console.error(error);
    process.exit(1);
  }
}

inspectDatabase();
