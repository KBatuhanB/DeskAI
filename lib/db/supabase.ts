/**
 * Supabase Client Configuration
 * 
 * This module initializes and exports the Supabase client instance
 * with proper TypeScript typing for database operations.
 * 
 * The client is configured to work with Next.js App Router and
 * includes automatic authentication state management.
 */

import { createClient } from '@supabase/supabase-js';
import { Database } from '@/types/database';

// Environment variable validation
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing Supabase environment variables. Please check your .env.local file.\n' +
    'Required: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY'
  );
}

/**
 * Supabase Client Instance
 * 
 * Typed with Database schema for full IntelliSense support.
 * Use this client for all database operations throughout the app.
 * 
 * @example
 * ```ts
 * import { supabase } from '@/lib/db/supabase';
 * 
 * const { data, error } = await supabase
 *   .from('tickets')
 *   .select('*')
 *   .eq('status', 'open');
 * ```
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
