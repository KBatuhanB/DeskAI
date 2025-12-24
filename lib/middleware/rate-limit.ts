/**
 * Rate Limiting Middleware
 * 
 * Provides protection against DDoS and brute force attacks
 * Uses in-memory sliding window algorithm
 * 
 * @module lib/middleware/rate-limit
 */

import { NextRequest, NextResponse } from 'next/server';
import { RATE_LIMIT_CONFIG, IS_DEVELOPMENT } from '@/lib/config/env';

// ============================================================================
// TYPES
// ============================================================================

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

interface RateLimitConfig {
  /** Maximum requests allowed in window */
  maxRequests: number;
  /** Window duration in milliseconds */
  windowMs: number;
  /** Custom identifier function */
  keyGenerator?: (request: NextRequest) => string;
  /** Skip rate limiting for certain requests */
  skip?: (request: NextRequest) => boolean;
}

interface RateLimitResult {
  success: boolean;
  remaining: number;
  resetAt: number;
  limit: number;
}

// ============================================================================
// IN-MEMORY STORE
// ============================================================================

/**
 * Simple in-memory rate limit store
 * For production, consider using Redis
 */
const rateLimitStore = new Map<string, RateLimitEntry>();

// Cleanup old entries periodically
const CLEANUP_INTERVAL = 60000; // 1 minute
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of rateLimitStore.entries()) {
    if (entry.resetAt < now) {
      rateLimitStore.delete(key);
    }
  }
}, CLEANUP_INTERVAL);

// ============================================================================
// RATE LIMIT IMPLEMENTATION
// ============================================================================

/**
 * Check if request should be rate limited
 */
function checkRateLimit(key: string, config: RateLimitConfig): RateLimitResult {
  const now = Date.now();
  const entry = rateLimitStore.get(key);

  // No existing entry or expired - create new
  if (!entry || entry.resetAt < now) {
    const newEntry: RateLimitEntry = {
      count: 1,
      resetAt: now + config.windowMs,
    };
    rateLimitStore.set(key, newEntry);

    return {
      success: true,
      remaining: config.maxRequests - 1,
      resetAt: newEntry.resetAt,
      limit: config.maxRequests,
    };
  }

  // Existing entry - check limit
  if (entry.count >= config.maxRequests) {
    return {
      success: false,
      remaining: 0,
      resetAt: entry.resetAt,
      limit: config.maxRequests,
    };
  }

  // Increment counter
  entry.count += 1;

  return {
    success: true,
    remaining: config.maxRequests - entry.count,
    resetAt: entry.resetAt,
    limit: config.maxRequests,
  };
}

/**
 * Get client identifier from request
 */
function getClientIdentifier(request: NextRequest): string {
  // Try to get real IP from various headers
  const forwardedFor = request.headers.get('x-forwarded-for');
  const realIp = request.headers.get('x-real-ip');
  const cfConnectingIp = request.headers.get('cf-connecting-ip');
  
  // Prefer Cloudflare header, then forwarded-for, then real-ip
  const ip = cfConnectingIp || 
    (forwardedFor?.split(',')[0]?.trim()) || 
    realIp || 
    'unknown';

  return ip;
}

// ============================================================================
// MIDDLEWARE FUNCTION
// ============================================================================

/**
 * Rate limiting middleware for API routes
 * 
 * @example
 * // In your API route:
 * export async function GET(request: NextRequest) {
 *   const rateLimitResult = await rateLimit(request);
 *   if (rateLimitResult) return rateLimitResult;
 *   // ... handle request
 * }
 */
export async function rateLimit(
  request: NextRequest,
  customConfig?: Partial<RateLimitConfig>
): Promise<NextResponse | null> {
  // Skip rate limiting if disabled
  if (!RATE_LIMIT_CONFIG.enabled) {
    return null;
  }

  // Skip in development for easier testing
  if (IS_DEVELOPMENT && !customConfig) {
    return null;
  }

  const config: RateLimitConfig = {
    maxRequests: customConfig?.maxRequests ?? RATE_LIMIT_CONFIG.maxRequests,
    windowMs: customConfig?.windowMs ?? RATE_LIMIT_CONFIG.windowMs,
    keyGenerator: customConfig?.keyGenerator ?? getClientIdentifier,
    skip: customConfig?.skip,
  };

  // Check if should skip
  if (config.skip?.(request)) {
    return null;
  }

  // Get client identifier
  const key = config.keyGenerator!(request);
  const result = checkRateLimit(key, config);

  // If rate limit exceeded, return 429 response
  if (!result.success) {
    const retryAfter = Math.ceil((result.resetAt - Date.now()) / 1000);
    
    return NextResponse.json(
      {
        success: false,
        error: 'Too many requests. Please try again later.',
        code: 'RATE_LIMIT_EXCEEDED',
        retryAfter,
      },
      {
        status: 429,
        headers: {
          'Retry-After': String(retryAfter),
          'X-RateLimit-Limit': String(result.limit),
          'X-RateLimit-Remaining': String(result.remaining),
          'X-RateLimit-Reset': String(result.resetAt),
        },
      }
    );
  }

  return null;
}

/**
 * Create rate limit headers for successful requests
 */
export function getRateLimitHeaders(key: string, config: RateLimitConfig): Record<string, string> {
  const entry = rateLimitStore.get(key);
  
  if (!entry) {
    return {
      'X-RateLimit-Limit': String(config.maxRequests),
      'X-RateLimit-Remaining': String(config.maxRequests),
    };
  }

  return {
    'X-RateLimit-Limit': String(config.maxRequests),
    'X-RateLimit-Remaining': String(Math.max(0, config.maxRequests - entry.count)),
    'X-RateLimit-Reset': String(entry.resetAt),
  };
}

// ============================================================================
// PRESET CONFIGURATIONS
// ============================================================================

/**
 * Preset rate limit configurations for common use cases
 */
export const rateLimitPresets = {
  /** Standard API rate limit: 100 requests per minute */
  standard: {
    maxRequests: 100,
    windowMs: 60000,
  },
  
  /** Strict limit for expensive operations: 20 requests per minute */
  strict: {
    maxRequests: 20,
    windowMs: 60000,
  },
  
  /** AI operations: 30 requests per minute */
  ai: {
    maxRequests: 30,
    windowMs: 60000,
  },
  
  /** Authentication: 5 requests per minute */
  auth: {
    maxRequests: 5,
    windowMs: 60000,
  },
  
  /** Public endpoints: 200 requests per minute */
  public: {
    maxRequests: 200,
    windowMs: 60000,
  },
} as const;

// ============================================================================
// EXPORTS
// ============================================================================

export type { RateLimitConfig, RateLimitResult };
export default rateLimit;
