# Security Documentation

This section covers all security-related features and best practices in DeskAI.

## Overview

DeskAI implements a comprehensive security strategy with three core pillars:

1. **Input Validation (Zod)** - Type-safe schema validation for all inputs
2. **Rate Limiting** - DDoS and brute force protection
3. **Testing** - Comprehensive security test coverage

## Documentation Index

### Security Features

- [Input Validation](./validation.md) - Zod schemas, sanitization, XSS/SQL injection prevention
- [Rate Limiting](./rate-limiting.md) - Request throttling, presets, and DDoS protection
- [Testing](./testing.md) - Unit tests, integration tests, security test coverage

## Security Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        SECURITY LAYERS                                   │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  [Incoming Request]                                                      │
│         ↓                                                                │
│  ┌─────────────────┐                                                    │
│  │  Rate Limiting  │ ← IP-based throttling (5-200 req/min)             │
│  └────────┬────────┘                                                    │
│           ↓                                                              │
│  ┌─────────────────┐                                                    │
│  │  Authentication │ ← JWT session validation                          │
│  └────────┬────────┘                                                    │
│           ↓                                                              │
│  ┌─────────────────┐                                                    │
│  │  Zod Validation │ ← Schema-based input validation                   │
│  └────────┬────────┘                                                    │
│           ↓                                                              │
│  ┌─────────────────┐                                                    │
│  │  Sanitization   │ ← XSS, SQL injection prevention                   │
│  └────────┬────────┘                                                    │
│           ↓                                                              │
│  [Business Logic]                                                        │
│                                                                          │
└─────────────────────────────────────────────────────────────────────────┘
```

## Quick Start

### Adding Validation to a New Endpoint

```typescript
import { 
  safeValidateInput, 
  formatValidationErrors, 
  validationSchemas 
} from '@/lib/utils/sanitize';
import { z } from 'zod';

// Define schema
const mySchema = z.object({
  email: validationSchemas.email,
  message: z.string().min(1).max(1000),
});

// In your API route
export async function POST(request: Request) {
  const body = await request.json();
  const validation = safeValidateInput(mySchema, body);
  
  if (!validation.success) {
    return Response.json({ 
      error: 'Invalid request',
      details: formatValidationErrors(validation.error)
    }, { status: 400 });
  }
  
  // validation.data is now type-safe
  const { email, message } = validation.data;
  // ... rest of your logic
}
```

### Adding Rate Limiting

```typescript
import { rateLimit, rateLimitPresets } from '@/lib/middleware/rate-limit';
import { NextRequest } from 'next/server';

export async function POST(request: NextRequest) {
  // Apply rate limiting
  const rateLimitResult = await rateLimit(request, rateLimitPresets.ai);
  if (rateLimitResult) return rateLimitResult;
  
  // ... rest of your logic
}
```

## Security Checklist

- [ ] All API routes have rate limiting applied
- [ ] All inputs are validated with Zod schemas
- [ ] User-provided content is sanitized before display
- [ ] Authentication is required for protected routes
- [ ] Admin-only routes check user role
- [ ] Error messages don't expose sensitive information
- [ ] Tests cover security edge cases

## Related Files

| File | Purpose |
|------|---------|
| `lib/utils/sanitize.ts` | Validation schemas and sanitization functions |
| `lib/middleware/rate-limit.ts` | Rate limiting middleware |
| `tests/unit/validation-schemas.test.ts` | Validation tests |
| `tests/unit/rate-limit.test.ts` | Rate limiting tests |
| `tests/integration/security.test.ts` | Security integration tests |
