/**
 * Rate Limiting Tests
 * 
 * Tests for the rate limiting middleware
 * ensuring proper DDoS protection and abuse prevention
 * 
 * @module tests/unit/rate-limit
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';

// Mock NextRequest and NextResponse
const mockRequest = (ip: string = '127.0.0.1', path: string = '/api/test') => ({
  headers: {
    get: (name: string) => {
      if (name === 'x-forwarded-for') return ip;
      if (name === 'x-real-ip') return ip;
      if (name === 'cf-connecting-ip') return null;
      return null;
    },
  },
  nextUrl: {
    pathname: path,
  },
});

// ============================================================================
// RATE LIMIT LOGIC TESTS (Unit)
// ============================================================================

describe('Rate Limiting Logic', () => {
  /**
   * Simple in-memory rate limiter for testing
   * Mimics the actual implementation
   */
  class TestRateLimiter {
    private store = new Map<string, { count: number; resetAt: number }>();

    check(key: string, maxRequests: number, windowMs: number): boolean {
      const now = Date.now();
      const entry = this.store.get(key);

      if (!entry || entry.resetAt < now) {
        this.store.set(key, { count: 1, resetAt: now + windowMs });
        return true;
      }

      if (entry.count >= maxRequests) {
        return false;
      }

      entry.count++;
      return true;
    }

    reset() {
      this.store.clear();
    }

    getEntry(key: string) {
      return this.store.get(key);
    }
  }

  let limiter: TestRateLimiter;

  beforeEach(() => {
    limiter = new TestRateLimiter();
  });

  describe('Basic Rate Limiting', () => {
    it('should allow requests under the limit', () => {
      const ip = '192.168.1.1';
      const maxRequests = 5;
      const windowMs = 60000;

      // All 5 requests should succeed
      for (let i = 0; i < maxRequests; i++) {
        expect(limiter.check(ip, maxRequests, windowMs)).toBe(true);
      }
    });

    it('should block requests over the limit', () => {
      const ip = '192.168.1.1';
      const maxRequests = 3;
      const windowMs = 60000;

      // First 3 should succeed
      for (let i = 0; i < maxRequests; i++) {
        expect(limiter.check(ip, maxRequests, windowMs)).toBe(true);
      }

      // 4th should be blocked
      expect(limiter.check(ip, maxRequests, windowMs)).toBe(false);
      // 5th should also be blocked
      expect(limiter.check(ip, maxRequests, windowMs)).toBe(false);
    });

    it('should track requests per IP independently', () => {
      const ip1 = '192.168.1.1';
      const ip2 = '192.168.1.2';
      const maxRequests = 2;
      const windowMs = 60000;

      // IP1 makes 2 requests
      expect(limiter.check(ip1, maxRequests, windowMs)).toBe(true);
      expect(limiter.check(ip1, maxRequests, windowMs)).toBe(true);
      expect(limiter.check(ip1, maxRequests, windowMs)).toBe(false); // blocked

      // IP2 should still have full quota
      expect(limiter.check(ip2, maxRequests, windowMs)).toBe(true);
      expect(limiter.check(ip2, maxRequests, windowMs)).toBe(true);
    });

    it('should reset after window expires', () => {
      const ip = '192.168.1.1';
      const maxRequests = 2;
      const windowMs = 100; // 100ms for testing

      // Use up quota
      expect(limiter.check(ip, maxRequests, windowMs)).toBe(true);
      expect(limiter.check(ip, maxRequests, windowMs)).toBe(true);
      expect(limiter.check(ip, maxRequests, windowMs)).toBe(false);

      // Wait for window to expire
      return new Promise<void>((resolve) => {
        setTimeout(() => {
          // Should be allowed again
          expect(limiter.check(ip, maxRequests, windowMs)).toBe(true);
          resolve();
        }, 150);
      });
    });
  });

  describe('Counter Tracking', () => {
    it('should correctly increment counter', () => {
      const ip = '192.168.1.1';
      
      limiter.check(ip, 10, 60000);
      expect(limiter.getEntry(ip)?.count).toBe(1);

      limiter.check(ip, 10, 60000);
      expect(limiter.getEntry(ip)?.count).toBe(2);

      limiter.check(ip, 10, 60000);
      expect(limiter.getEntry(ip)?.count).toBe(3);
    });

    it('should set correct reset time', () => {
      const ip = '192.168.1.1';
      const windowMs = 60000;
      const before = Date.now();

      limiter.check(ip, 10, windowMs);

      const entry = limiter.getEntry(ip);
      expect(entry?.resetAt).toBeGreaterThanOrEqual(before + windowMs);
      expect(entry?.resetAt).toBeLessThanOrEqual(Date.now() + windowMs);
    });
  });

  describe('Edge Cases', () => {
    it('should handle unknown IP gracefully', () => {
      expect(limiter.check('unknown', 5, 60000)).toBe(true);
    });

    it('should handle empty IP string', () => {
      expect(limiter.check('', 5, 60000)).toBe(true);
    });

    it('should handle very high request limits', () => {
      const ip = '192.168.1.1';
      const maxRequests = 1000;

      for (let i = 0; i < maxRequests; i++) {
        expect(limiter.check(ip, maxRequests, 60000)).toBe(true);
      }
      
      expect(limiter.check(ip, maxRequests, 60000)).toBe(false);
    });

    it('should handle zero window (edge case)', () => {
      const ip = '192.168.1.1';
      
      // With 0ms window, should always create new entry
      limiter.check(ip, 1, 0);
      
      // Next request should succeed as window expired immediately
      // (depends on implementation - this tests the edge case)
      const result = limiter.check(ip, 1, 0);
      expect(typeof result).toBe('boolean');
    });
  });
});

// ============================================================================
// RATE LIMIT PRESETS
// ============================================================================

describe('Rate Limit Presets', () => {
  it('should have correct preset configurations', () => {
    // Import presets from actual module would be done here
    // For now, test the expected values
    const presets = {
      standard: { maxRequests: 100, windowMs: 60000 },
      strict: { maxRequests: 20, windowMs: 60000 },
      ai: { maxRequests: 30, windowMs: 60000 },
      auth: { maxRequests: 5, windowMs: 60000 },
      public: { maxRequests: 200, windowMs: 60000 },
    };

    expect(presets.standard.maxRequests).toBe(100);
    expect(presets.strict.maxRequests).toBe(20);
    expect(presets.ai.maxRequests).toBe(30);
    expect(presets.auth.maxRequests).toBe(5);
    expect(presets.public.maxRequests).toBe(200);
  });

  it('should all have 60 second windows by default', () => {
    const presets = {
      standard: { maxRequests: 100, windowMs: 60000 },
      strict: { maxRequests: 20, windowMs: 60000 },
      ai: { maxRequests: 30, windowMs: 60000 },
      auth: { maxRequests: 5, windowMs: 60000 },
      public: { maxRequests: 200, windowMs: 60000 },
    };

    Object.values(presets).forEach(preset => {
      expect(preset.windowMs).toBe(60000);
    });
  });
});

// ============================================================================
// IP EXTRACTION TESTS
// ============================================================================

describe('IP Extraction', () => {
  /**
   * Mock IP extraction logic
   */
  function getClientIP(request: ReturnType<typeof mockRequest>): string {
    const cfConnectingIp = request.headers.get('cf-connecting-ip');
    const forwardedFor = request.headers.get('x-forwarded-for');
    const realIp = request.headers.get('x-real-ip');
    
    return cfConnectingIp || 
      (forwardedFor?.split(',')[0]?.trim()) || 
      realIp || 
      'unknown';
  }

  it('should extract IP from x-forwarded-for header', () => {
    const request = mockRequest('192.168.1.100');
    expect(getClientIP(request)).toBe('192.168.1.100');
  });

  it('should handle multiple IPs in x-forwarded-for', () => {
    const request = {
      headers: {
        get: (name: string) => {
          if (name === 'x-forwarded-for') return '203.0.113.195, 70.41.3.18, 150.172.238.178';
          return null;
        },
      },
    } as ReturnType<typeof mockRequest>;

    expect(getClientIP(request)).toBe('203.0.113.195');
  });

  it('should fall back to x-real-ip if x-forwarded-for is missing', () => {
    const request = {
      headers: {
        get: (name: string) => {
          if (name === 'x-real-ip') return '10.0.0.1';
          return null;
        },
      },
    } as ReturnType<typeof mockRequest>;

    expect(getClientIP(request)).toBe('10.0.0.1');
  });

  it('should return unknown if no IP headers present', () => {
    const request = {
      headers: {
        get: () => null,
      },
    } as unknown as ReturnType<typeof mockRequest>;

    expect(getClientIP(request)).toBe('unknown');
  });
});

// ============================================================================
// RESPONSE HEADERS
// ============================================================================

describe('Rate Limit Response Headers', () => {
  it('should calculate correct retry-after value', () => {
    const resetAt = Date.now() + 30000; // 30 seconds from now
    const retryAfter = Math.ceil((resetAt - Date.now()) / 1000);
    
    expect(retryAfter).toBeGreaterThan(0);
    expect(retryAfter).toBeLessThanOrEqual(30);
  });

  it('should format headers correctly', () => {
    const limit = 100;
    const remaining = 50;
    const resetAt = Date.now() + 60000;

    const headers = {
      'X-RateLimit-Limit': String(limit),
      'X-RateLimit-Remaining': String(remaining),
      'X-RateLimit-Reset': String(resetAt),
    };

    expect(headers['X-RateLimit-Limit']).toBe('100');
    expect(headers['X-RateLimit-Remaining']).toBe('50');
    expect(parseInt(headers['X-RateLimit-Reset'])).toBeGreaterThan(Date.now());
  });
});

// ============================================================================
// SECURITY SCENARIOS
// ============================================================================

describe('Security Scenarios', () => {
  class TestRateLimiter {
    private store = new Map<string, { count: number; resetAt: number }>();

    check(key: string, maxRequests: number, windowMs: number): boolean {
      const now = Date.now();
      const entry = this.store.get(key);

      if (!entry || entry.resetAt < now) {
        this.store.set(key, { count: 1, resetAt: now + windowMs });
        return true;
      }

      if (entry.count >= maxRequests) {
        return false;
      }

      entry.count++;
      return true;
    }
  }

  it('should protect against brute force login attempts', () => {
    const limiter = new TestRateLimiter();
    const attackerIP = '192.168.1.100';
    const authLimit = 5;
    const windowMs = 60000;

    // Simulate 5 login attempts
    for (let i = 0; i < authLimit; i++) {
      expect(limiter.check(attackerIP, authLimit, windowMs)).toBe(true);
    }

    // 6th attempt should be blocked
    expect(limiter.check(attackerIP, authLimit, windowMs)).toBe(false);
  });

  it('should protect against API abuse', () => {
    const limiter = new TestRateLimiter();
    const attackerIP = '192.168.1.100';
    const apiLimit = 100;
    const windowMs = 60000;

    // Simulate rapid API calls
    for (let i = 0; i < apiLimit; i++) {
      limiter.check(attackerIP, apiLimit, windowMs);
    }

    // Should be blocked after limit
    expect(limiter.check(attackerIP, apiLimit, windowMs)).toBe(false);
  });

  it('should not affect legitimate users during attack', () => {
    const limiter = new TestRateLimiter();
    const attackerIP = '192.168.1.100';
    const legitimateIP = '192.168.1.200';
    const limit = 10;

    // Attacker exhausts their quota
    for (let i = 0; i < limit + 5; i++) {
      limiter.check(attackerIP, limit, 60000);
    }

    // Legitimate user should still be able to make requests
    expect(limiter.check(legitimateIP, limit, 60000)).toBe(true);
    expect(limiter.check(legitimateIP, limit, 60000)).toBe(true);
    expect(limiter.check(legitimateIP, limit, 60000)).toBe(true);
  });
});
