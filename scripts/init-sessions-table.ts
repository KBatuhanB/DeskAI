/**
 * Initialize Sessions Table
 * 
 * Creates the sessions table in Supabase for persistent session storage.
 * Run this script once to set up the table.
 * 
 * Usage: npm run init:sessions
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase environment variables');
  console.error('Please ensure NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set in .env.local');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});

async function initSessionsTable() {
  console.log('🚀 Initializing sessions table...\n');

  try {
    // Create sessions table using raw SQL
    const { error: createError } = await supabase.rpc('exec_sql', {
      sql: `
        CREATE TABLE IF NOT EXISTS public.sessions (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          token TEXT UNIQUE NOT NULL,
          user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
          expires_at TIMESTAMPTZ NOT NULL,
          created_at TIMESTAMPTZ DEFAULT NOW(),
          updated_at TIMESTAMPTZ DEFAULT NOW(),
          user_agent TEXT,
          ip_address TEXT
        );

        -- Create indexes
        CREATE INDEX IF NOT EXISTS idx_sessions_token ON public.sessions(token);
        CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON public.sessions(user_id);
        CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON public.sessions(expires_at);
      `
    });

    // If RPC doesn't exist, try direct insert to check table
    if (createError) {
      console.log('ℹ️  RPC not available, checking if table exists...');
      
      // Try to select from sessions to see if table exists
      const { error: selectError } = await supabase
        .from('sessions')
        .select('id')
        .limit(1);

      if (selectError && selectError.code === '42P01') {
        console.error('❌ Sessions table does not exist.');
        console.error('\n📋 Please run the following SQL in Supabase SQL Editor:\n');
        console.log(`
-- Create sessions table
CREATE TABLE IF NOT EXISTS public.sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    token TEXT UNIQUE NOT NULL,
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    user_agent TEXT,
    ip_address TEXT
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_sessions_token ON public.sessions(token);
CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON public.sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON public.sessions(expires_at);

-- Disable RLS for service role access
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;

-- Allow service role full access
CREATE POLICY "Service role can manage sessions" ON public.sessions
    FOR ALL
    USING (true)
    WITH CHECK (true);
        `);
        process.exit(1);
      } else if (!selectError) {
        console.log('✅ Sessions table already exists!');
      } else {
        console.error('❌ Error checking sessions table:', selectError.message);
        process.exit(1);
      }
    } else {
      console.log('✅ Sessions table created successfully!');
    }

    // Clean up any expired sessions
    const { data: deleted, error: cleanupError } = await supabase
      .from('sessions')
      .delete()
      .lt('expires_at', new Date().toISOString())
      .select('id');

    if (!cleanupError && deleted && deleted.length > 0) {
      console.log(`🧹 Cleaned up ${deleted.length} expired session(s)`);
    }

    console.log('\n✅ Sessions table initialization complete!');
    console.log('\nYou can now use the application with persistent sessions.');

  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

initSessionsTable();
