# Rate Limiting

Comprehensive guide to rate limiting and DDoS protection in DeskAI.

## Overview

DeskAI implements rate limiting to protect against:
- **DDoS attacks** - Distributed denial of service
- **Brute force attacks** - Password guessing
- **API abuse** - Excessive requests
- **Resource exhaustion** - AI/database overload

## Architecture

### In-Memory Sliding Window

```
┌─────────────────────────────────────────────────────────────────────────┐
│                   RATE LIMIT ALGORITHM                                  │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  Request arrives                                                        │
│       ↓                                                                  │
│  Extract client IP (cf-connecting-ip → x-forwarded-for → x-real-ip)    │
│       ↓                                                                  │
│  Check in-memory store for IP entry                                     │
│       ↓                                                                  │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │ Entry exists?                                                    │   │
│  │   NO  → Create new entry { count: 1, resetAt: now + windowMs }  │   │
│  │   YES → Check if window expired                                  │   │
│  │          Expired → Reset entry                                   │   │
│  │          Active  → Check if count < maxRequests                  │   │
│  │                     Yes → Increment count, allow request         │   │
│  │                     No  → Return 429 Too Many Requests          │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                                                          │
└─────────────────────────────────────────────────────────────────────────┘
```

## Rate Limit Presets

| Preset | Max Requests | Window | Use Case |
|--------|-------------|--------|----------|
| `standard` | 100 | 60s | General API endpoints |
| `strict` | 20 | 60s | Expensive operations (create, update) |
| `ai` | 30 | 60s | AI generation endpoints |
| `auth` | 5 | 60s | Login/authentication |
| `public` | 200 | 60s | Public read-only endpoints |

## Usage

### Basic Usage

```typescript
import { rateLimit, rateLimitPresets } from '@/lib/middleware/rate-limit';
import { NextRequest } from 'next/server';

export async function GET(request: NextRequest) {
  // Apply standard rate limiting
  const rateLimitResult = await rateLimit(request, rateLimitPresets.standard);
  if (rateLimitResult) return rateLimitResult;
  
  // Process request...
  return Response.json({ data: 'ok' });
}
```

### Custom Configuration

```typescript
import { rateLimit } from '@/lib/middleware/rate-limit';

export async function POST(request: NextRequest) {
  const rateLimitResult = await rateLimit(request, {
    maxRequests: 10,
    windowMs: 30000,  // 30 seconds
    // Optional: Custom key generator
    keyGenerator: (req) => req.headers.get('x-api-key') || 'anonymous',
    // Optional: Skip certain requests
    skip: (req) => req.headers.get('x-internal-request') === 'true',
  });
  
  if (rateLimitResult) return rateLimitResult;
  // ...
}
```

### By Endpoint Type

```typescript
// Authentication - very strict
export async function loginHandler(request: NextRequest) {
  const result = await rateLimit(request, rateLimitPresets.auth);
  if (result) return result;
  // Max 5 login attempts per minute
}

// AI Generation - expensive resources
export async function aiHandler(request: NextRequest) {
  const result = await rateLimit(request, rateLimitPresets.ai);
  if (result) return result;
  // Max 30 AI requests per minute
}

// Public API - more lenient
export async function publicHandler(request: NextRequest) {
  const result = await rateLimit(request, rateLimitPresets.public);
  if (result) return result;
  // Max 200 requests per minute
}
```

## Edge Runtime Support

For Edge runtime (e.g., AI Chat), use the in-memory rate limiter:

```typescript
// Edge-compatible rate limiter
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

function checkEdgeRateLimit(ip: string, maxRequests = 30, windowMs = 60000): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);

  if (!entry || entry.resetAt < now) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + windowMs });
    return true;
  }

  if (entry.count >= maxRequests) return false;
  entry.count++;
  return true;
}

// Usage
export async function POST(request: Request) {
  const ip = request.headers.get('cf-connecting-ip') || 'unknown';
  
  if (!checkEdgeRateLimit(ip, 30, 60000)) {
    return new Response(JSON.stringify({ error: 'Too many requests' }), {
      status: 429,
      headers: { 'Retry-After': '60' }
    });
  }
  // ...
}
```

## Response Headers

When rate limited, the following headers are included:

| Header | Description | Example |
|--------|-------------|---------|
| `Retry-After` | Seconds until rate limit resets | `30` |
| `X-RateLimit-Limit` | Maximum requests allowed | `100` |
| `X-RateLimit-Remaining` | Requests remaining | `0` |
| `X-RateLimit-Reset` | Unix timestamp when limit resets | `1705234567890` |

## Rate Limit Response

```json
{
  "success": false,
  "error": "Too many requests. Please try again later.",
  "code": "RATE_LIMIT_EXCEEDED",
  "retryAfter": 30
}
```

HTTP Status: `429 Too Many Requests`

## Current Implementation

### Protected Routes

| Route | Preset | Reason |
|-------|--------|--------|
| `POST /api/ai/chat` | `ai` (30/min) | AI resource intensive |
| `POST /api/ai/stream` | `ai` (30/min) | AI resource intensive |
| `GET /api/tickets` | `standard` (100/min) | Database query |
| `POST /api/tickets` | `strict` (20/min) | Create operation |
| `GET /api/stats` | `standard` (100/min) | Dashboard data |
| `POST /login` | `auth` (5/min) | Brute force protection |

### Server Actions

Server actions don't have direct rate limiting but benefit from:
- Input validation (prevents abuse)
- Session validation (requires authentication)
- Cost tracking (AI daily limits)

## Best Practices

### 1. Apply to All External Endpoints

```typescript
// Every API route should start with rate limiting
export async function POST(request: NextRequest) {
  const rateLimitResult = await rateLimit(request, rateLimitPresets.standard);
  if (rateLimitResult) return rateLimitResult;
  // ...
}
```

### 2. Use Stricter Limits for Sensitive Operations

```typescript
// Login: 5 attempts per minute
await rateLimit(request, rateLimitPresets.auth);

// Password reset: even stricter
await rateLimit(request, { maxRequests: 3, windowMs: 300000 }); // 3 per 5 min
```

### 3. Consider User-Based Rate Limiting

```typescript
// Rate limit per user ID instead of IP
await rateLimit(request, {
  ...rateLimitPresets.standard,
  keyGenerator: (req) => {
    const userId = getUserIdFromSession(req);
    return userId || getClientIP(req);
  }
});
```

### 4. Skip Internal Requests

```typescript
await rateLimit(request, {
  ...rateLimitPresets.standard,
  skip: (req) => {
    // Skip for internal service calls
    return req.headers.get('x-internal-key') === process.env.INTERNAL_KEY;
  }
});
```

## Production Considerations

### Current: In-Memory Store

- ✅ Fast, no external dependencies
- ✅ Works for single instance
- ❌ Not shared across instances (horizontal scaling)
- ❌ Lost on restart

### Recommended for Production: Redis

```typescript
// Example with Upstash Redis (Edge-compatible)
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

const ratelimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(30, '60 s'),
});

export async function POST(request: Request) {
  const ip = request.headers.get('cf-connecting-ip') || 'unknown';
  const { success, remaining, reset } = await ratelimit.limit(ip);
  
  if (!success) {
    return new Response('Rate limited', { status: 429 });
  }
  // ...
}
```

## Monitoring

### Track Rate Limit Events

```typescript
// In rate-limit.ts, add logging
if (!result.success) {
  console.log(`[RateLimit] Client ${key} exceeded limit`, {
    limit: config.maxRequests,
    resetAt: result.resetAt,
    endpoint: request.url,
  });
}
```

### Metrics to Watch

- Rate limit hit rate (% of requests blocked)
- Top blocked IPs
- Endpoints with most rate limit hits
- Pattern detection for attacks

## Testing

Rate limiting tests are in `tests/unit/rate-limit.test.ts`:

```bash
# Run rate limit tests
npm run test:run -- tests/unit/rate-limit.test.ts
```

### Test Scenarios

- ✅ Allows requests under limit
- ✅ Blocks requests over limit
- ✅ Tracks per-IP independently
- ✅ Resets after window expires
- ✅ Protects against brute force

## Related Documentation

- [Input Validation](./validation.md) - Zod schema validation
- [Testing](./testing.md) - Security test coverage
- [Security Overview](./README.md) - Overall security strategy
