/**
 * Environment Configuration
 * 
 * Centralized environment configuration with validation
 * and type-safe access to environment variables
 * 
 * @module lib/config/env
 */

import { z } from 'zod';

// ============================================================================
// ENVIRONMENT SCHEMA
// ============================================================================

/**
 * Schema for environment variables with validation
 */
const envSchema = z.object({
  // Node environment
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),

  // Supabase configuration
  NEXT_PUBLIC_SUPABASE_URL: z.string().url('Invalid Supabase URL'),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1, 'Supabase anon key is required'),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),

  // OpenAI configuration
  OPENAI_API_KEY: z.string().optional(),
  OPENAI_ORG_ID: z.string().optional(),

  // Rate limiting
  RATE_LIMIT_ENABLED: z.string().optional().default('true').transform(v => v === 'true'),
  RATE_LIMIT_MAX_REQUESTS: z.string().optional().default('100').transform(Number),
  RATE_LIMIT_WINDOW_MS: z.string().optional().default('60000').transform(Number),

  // Logging
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error', 'none']).default('info'),

  // Feature flags
  ENABLE_VECTOR_SEARCH: z.string().optional().default('true').transform(v => v === 'true'),
  ENABLE_AI_ANALYSIS: z.string().optional().default('true').transform(v => v !== 'false'),
});

// ============================================================================
// PARSED CONFIGURATION
// ============================================================================

/**
 * Parse and validate environment variables
 * Throws detailed error if validation fails
 */
function parseEnv() {
  const parsed = envSchema.safeParse(process.env);

  if (!parsed.success) {
    const errors = parsed.error.issues.map(issue => 
      `  - ${issue.path.join('.')}: ${issue.message}`
    ).join('\n');
    
    console.error('❌ Environment validation failed:\n' + errors);
    
    // In production, throw; in development, warn and use defaults
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Invalid environment configuration');
    }
  }

  return parsed.success ? parsed.data : envSchema.parse({
    NODE_ENV: process.env.NODE_ENV || 'development',
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL || '',
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '',
  });
}

/**
 * Validated environment configuration
 */
export const env = parseEnv();

// ============================================================================
// ENVIRONMENT HELPERS
// ============================================================================

/**
 * Environment detection helpers
 */
export const IS_PRODUCTION = env.NODE_ENV === 'production';
export const IS_DEVELOPMENT = env.NODE_ENV === 'development';
export const IS_TEST = env.NODE_ENV === 'test';

/**
 * Feature flags
 */
export const FEATURES = {
  vectorSearch: env.ENABLE_VECTOR_SEARCH,
  aiAnalysis: env.ENABLE_AI_ANALYSIS,
  rateLimiting: env.RATE_LIMIT_ENABLED,
} as const;

/**
 * Supabase configuration
 */
export const SUPABASE_CONFIG = {
  url: env.NEXT_PUBLIC_SUPABASE_URL,
  anonKey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  serviceRoleKey: env.SUPABASE_SERVICE_ROLE_KEY,
  hasServiceRole: Boolean(env.SUPABASE_SERVICE_ROLE_KEY),
} as const;

/**
 * OpenAI configuration
 */
export const OPENAI_CONFIG = {
  apiKey: env.OPENAI_API_KEY,
  orgId: env.OPENAI_ORG_ID,
  isConfigured: Boolean(env.OPENAI_API_KEY),
} as const;

/**
 * Rate limiting configuration
 */
export const RATE_LIMIT_CONFIG = {
  enabled: env.RATE_LIMIT_ENABLED,
  maxRequests: env.RATE_LIMIT_MAX_REQUESTS,
  windowMs: env.RATE_LIMIT_WINDOW_MS,
} as const;

// ============================================================================
// TYPE EXPORTS
// ============================================================================

export type Environment = z.infer<typeof envSchema>;

export default env;
