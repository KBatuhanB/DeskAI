/**
 * Supabase Client Configuration
 * 
 * This module initializes and exports Supabase client instances:
 * - supabase: Uses anon key for client-side operations (respects RLS)
 * - supabaseAdmin: Uses service role key for server-side operations (bypasses RLS)
 * 
 * The client is configured to work with Next.js App Router.
 */

import { createClient } from '@supabase/supabase-js';
import { Database } from '@/types/database';

// Environment variable validation
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing Supabase environment variables. Please check your .env.local file.\n' +
    'Required: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY'
  );
}

// Log service role key status (important for debugging)
if (typeof window === 'undefined') { // Server-side only
  if (!supabaseServiceRoleKey) {
    console.warn('⚠️ [Supabase] SERVICE_ROLE_KEY missing - using anon key (RLS applies!)');
    console.warn('⚠️ [Supabase] Admin operations (user deletion, etc.) may fail');
  } else {
    console.log('✅ [Supabase] SERVICE_ROLE_KEY loaded - RLS bypassed for admin operations');
  }
}

/**
 * Supabase Client Instance (Anon Key)
 * 
 * Uses anon key - respects Row Level Security policies.
 * Use for client-side operations and realtime subscriptions.
 */
export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
  global: {
    headers: {
      'X-Client-Info': 'deskai-app',
    },
  },
});

/**
 * Supabase Admin Client (Service Role Key)
 * 
 * Uses service role key - BYPASSES Row Level Security.
 * ONLY use this for server-side operations (API routes, server actions).
 * NEVER expose this to the client!
 */
export const supabaseAdmin = supabaseServiceRoleKey 
  ? createClient<Database>(supabaseUrl, supabaseServiceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })
  : supabase; // Fallback to anon if service role not available

/**
 * Helper function to handle Supabase errors consistently
 * @param error - The error from Supabase operation
 * @returns Formatted error message
 */
export function handleSupabaseError(error: any): string {
  if (!error) return 'Unknown error occurred';
  
  // PostgreSQL error codes
  if (error.code === '23505') return 'This record already exists';
  if (error.code === '23503') return 'Related record not found';
  if (error.code === '42501') return 'Permission denied';
  
  return error.message || 'Database operation failed';
}
