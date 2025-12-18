/**
 * OpenAI Client Configuration
 * 
 * Configures and exports the OpenAI client instance with:
 * - Environment-based configuration
 * - Error handling utilities
 * - Rate limiting setup
 * 
 * @module lib/ai/openai-client
 */

import OpenAI from 'openai';
import { createOpenAI } from '@ai-sdk/openai';
import pLimit from 'p-limit';

// ============================================================================
// CONFIGURATION
// ============================================================================

/**
 * OpenAI API Configuration
 * Uses environment variables for security
 */
const OPENAI_CONFIG = {
  apiKey: process.env.OPENAI_API_KEY || '',
  organization: process.env.OPENAI_ORG_ID,
  maxRetries: 3,
  timeout: 30000, // 30 seconds
} as const;

/**
 * Model Configuration - gpt-4o-mini for all operations (cost optimized)
 */
export const AI_MODELS = {
  PRIMARY: 'gpt-4o-mini',
  FAST: 'gpt-4o-mini',
  EMBEDDING: 'text-embedding-3-small',
} as const;

/**
 * Rate Limiting Configuration
 * Prevents API abuse and manages costs
 */
export const RATE_LIMITS = {
  // Maximum concurrent API requests
  MAX_CONCURRENT: 5,
  // Requests per minute limit
  REQUESTS_PER_MINUTE: 60,
  // Tokens per minute limit (approximate)
  TOKENS_PER_MINUTE: 90000,
} as const;

// ============================================================================
// CLIENT INSTANCES
// ============================================================================

/**
 * Standard OpenAI Client
 * Used for direct API calls (non-streaming)
 */
export const openai = new OpenAI({
  apiKey: OPENAI_CONFIG.apiKey,
  organization: OPENAI_CONFIG.organization,
  maxRetries: OPENAI_CONFIG.maxRetries,
  timeout: OPENAI_CONFIG.timeout,
});

/**
 * Vercel AI SDK OpenAI Provider
 * Used for streaming responses with Next.js
 */
export function openaiProvider(model: string) {
  const provider = createOpenAI({
    apiKey: OPENAI_CONFIG.apiKey,
    organization: OPENAI_CONFIG.organization,
  });
  return provider(model);
}

/**
 * Rate Limiter Instance
 * Limits concurrent API requests to prevent rate limit errors
 */
export const rateLimiter = pLimit(RATE_LIMITS.MAX_CONCURRENT);

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Check if OpenAI is properly configured
 * @returns Boolean indicating if API key is set
 */
export function isOpenAIConfigured(): boolean {
  return Boolean(OPENAI_CONFIG.apiKey && OPENAI_CONFIG.apiKey.length > 0);
}

/**
 * OpenAI Error Types for better error handling
 */
export enum OpenAIErrorType {
  AUTHENTICATION = 'AUTHENTICATION',
  RATE_LIMIT = 'RATE_LIMIT',
  INVALID_REQUEST = 'INVALID_REQUEST',
  SERVER_ERROR = 'SERVER_ERROR',
  TIMEOUT = 'TIMEOUT',
  UNKNOWN = 'UNKNOWN',
}

/**
 * Parsed OpenAI Error with additional context
 */
export interface ParsedOpenAIError {
  type: OpenAIErrorType;
  message: string;
  retryable: boolean;
  retryAfter?: number;
}

/**
 * Parse OpenAI errors into actionable error objects
 * @param error - The caught error
 * @returns Parsed error object with type and retry information
 */
export function parseOpenAIError(error: unknown): ParsedOpenAIError {
  // Handle OpenAI SDK errors
  if (error instanceof OpenAI.APIError) {
    const status = error.status;
    
    // Authentication errors (401)
    if (status === 401) {
      return {
        type: OpenAIErrorType.AUTHENTICATION,
        message: 'Invalid API key. Please check your OPENAI_API_KEY.',
        retryable: false,
      };
    }
    
    // Rate limit errors (429)
    if (status === 429) {
      const retryAfter = error.headers?.['retry-after'];
      return {
        type: OpenAIErrorType.RATE_LIMIT,
        message: 'Rate limit exceeded. Please wait before retrying.',
        retryable: true,
        retryAfter: retryAfter ? parseInt(retryAfter, 10) : 60,
      };
    }
    
    // Bad request errors (400)
    if (status === 400) {
      return {
        type: OpenAIErrorType.INVALID_REQUEST,
        message: error.message || 'Invalid request to OpenAI API.',
        retryable: false,
      };
    }
    
    // Server errors (500+)
    if (status && status >= 500) {
      return {
        type: OpenAIErrorType.SERVER_ERROR,
        message: 'OpenAI service is temporarily unavailable.',
        retryable: true,
        retryAfter: 5,
      };
    }
  }
  
  // Handle timeout errors
  if (error instanceof Error && error.message.includes('timeout')) {
    return {
      type: OpenAIErrorType.TIMEOUT,
      message: 'Request timed out. Please try again.',
      retryable: true,
      retryAfter: 2,
    };
  }
  
  // Unknown errors
  return {
    type: OpenAIErrorType.UNKNOWN,
    message: error instanceof Error ? error.message : 'An unexpected error occurred.',
    retryable: false,
  };
}

/**
 * Validate that OpenAI is configured before making requests
 * @throws Error if OpenAI is not configured
 */
export function validateOpenAIConfig(): void {
  if (!isOpenAIConfigured()) {
    throw new Error(
      'OpenAI API key is not configured. Please set OPENAI_API_KEY environment variable.'
    );
  }
}
