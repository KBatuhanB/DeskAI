# Input Validation with Zod

Comprehensive guide to input validation and sanitization in DeskAI.

## Overview

DeskAI uses [Zod](https://zod.dev/) for runtime type validation across all inputs:
- API request bodies
- Query parameters
- Server action arguments
- Form submissions

## Core Concepts

### Why Zod?

1. **Type-Safe**: Validates at runtime AND provides TypeScript types
2. **Composable**: Schemas can be combined and reused
3. **Transformative**: Can modify data during validation (trim, lowercase)
4. **Descriptive Errors**: Clear error messages for each field

### Validation Flow

```
User Input → Zod Schema → Valid? → Yes → Process Request
                              ↓ No
                         Return 400 Error with Details
```

## Available Schemas

### Authentication Schemas

```typescript
// Login credentials
loginSchema.safeParse({
  email: 'user@example.com',
  password: 'password123'
});

// Create user (admin only)
createUserSchema.safeParse({
  email: 'new@example.com',
  password: 'Password123',  // Requires uppercase, lowercase, number
  name: 'John Doe',
  role: 'user'
});

// Update password
updatePasswordSchema.safeParse({
  currentPassword: 'old',
  newPassword: 'New123',
  confirmPassword: 'New123'  // Must match
});
```

### AI Request Schemas

```typescript
// AI chat request
aiChatRequestSchema.safeParse({
  message: 'Where is my order?',
  context: 'support_assistant',  // optional
  history: [                      // optional, max 20
    { role: 'user', content: 'Hi' },
    { role: 'assistant', content: 'Hello!' }
  ]
});

// AI reply stream
aiReplyStreamSchema.safeParse({
  ticketId: 'TKT-001',
  customerMessage: 'I need help',
  customerName: 'John',      // optional, defaults to 'Müşterimiz'
  sentiment: 'neutral',      // optional
  priority: 'medium',        // optional
  ticketStatus: 'open'       // optional
});
```

### Ticket Schemas

```typescript
// Create ticket
createTicketSchema.safeParse({
  customer_name: 'John Doe',
  customer_email: 'john@example.com',  // optional
  message_text: 'I need help with my order'
});

// Update ticket
updateTicketSchema.safeParse({
  status: 'closed',
  ai_sentiment: 'positive'
});
```

### Evaluation Schemas

```typescript
// Test case
testCaseSchema.safeParse({
  name: 'Order Tracking Test',
  category: 'Delivery',
  question: 'Where is my order ORD-12345?',
  ground_truth: 'The order is in transit...',
  order_id: 'ORD-12345'  // optional
});

// Evaluation run
evaluationRunSchema.safeParse({
  testCaseIds: ['uuid-1', 'uuid-2'],
  forceReEvaluate: true
});
```

### Common Validation Schemas

Located in `validationSchemas` object:

| Schema | Description | Example |
|--------|-------------|---------|
| `email` | Valid email format | `user@example.com` |
| `url` | Valid URL | `https://example.com` |
| `orderId` | Order ID (5-50 chars, alphanumeric) | `ORD-12345` |
| `trackingNumber` | Tracking number (8-50 chars) | `1Z999AA10123456784` |
| `customerName` | Customer name (1-200 chars, sanitized) | `John Doe` |
| `messageText` | Message (1-10000 chars, sanitized) | Any message |
| `ticketStatus` | Enum: open, in_progress, closed | `open` |
| `sentiment` | Enum: positive, neutral, negative | `neutral` |
| `priority` | Enum: low, medium, high, urgent | `high` |
| `uuid` | Standard UUID format | `123e4567-e89b-...` |
| `ticketId` | UUID, TKT-XXX, or numeric | `TKT-001` |
| `pageNumber` | Positive integer, default 1 | `1` |
| `limit` | 1-100, default 50 | `50` |

### Query Parameter Schemas

```typescript
// Pagination
paginationSchema.safeParse({
  page: '2',      // coerced to number
  limit: '25',    // coerced to number
  sortBy: 'created_at',
  sortOrder: 'desc'
});

// Date range
dateRangeSchema.safeParse({
  startDate: '2024-01-01T00:00:00Z',
  endDate: '2024-12-31T23:59:59Z'
  // Validates that startDate <= endDate
});

// Ticket filters
ticketFilterSchema.safeParse({
  status: 'open',
  priority: 'high',
  search: 'order',
  page: 1,
  limit: 50
});
```

## Sanitization Functions

### XSS Prevention

```typescript
import { escapeHtml, stripHtml, sanitizeHtml } from '@/lib/utils/sanitize';

// Escape HTML entities
escapeHtml('<script>alert("xss")</script>');
// → '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;'

// Remove all HTML tags
stripHtml('<p>Hello <b>World</b></p>');
// → 'Hello World'

// Remove dangerous elements (scripts, event handlers)
sanitizeHtml('<img onerror="alert(1)" src="x">');
// → '' (dangerous element removed)
```

### SQL Injection Prevention

```typescript
import { escapeSql } from '@/lib/utils/sanitize';

// Escape SQL special characters
escapeSql("O'Reilly");
// → "O''Reilly"

// Note: Always prefer parameterized queries over escaping
```

### General Input Sanitization

```typescript
import { sanitizeInput, sanitizeForDisplay } from '@/lib/utils/sanitize';

// Full sanitization pipeline
sanitizeInput('  <script>bad</script>Hello  ', {
  maxLength: 100,
  stripHtml: true,
  normalizeWhitespace: true,
  removeControlChars: true
});
// → 'badHello' (trimmed, no tags, no control chars)

// Safe display (escape for HTML)
sanitizeForDisplay('<div>User content</div>');
// → '&lt;div&gt;User content&lt;/div&gt;'
```

## Helper Functions

### Validate and Parse

```typescript
import { validateInput, safeValidateInput } from '@/lib/utils/sanitize';

// Throws on error
try {
  const data = validateInput(mySchema, input);
} catch (error) {
  // ZodError
}

// Returns result object (recommended)
const result = safeValidateInput(mySchema, input);
if (result.success) {
  console.log(result.data);  // typed data
} else {
  console.log(result.error); // ZodError
}
```

### Format Errors for API

```typescript
import { formatValidationErrors } from '@/lib/utils/sanitize';

const result = safeValidateInput(schema, input);
if (!result.success) {
  const errors = formatValidationErrors(result.error);
  // { 'email': 'Invalid email format', 'password': 'Too short' }
}
```

## Usage Examples

### API Route

```typescript
// app/api/tickets/route.ts
import { NextRequest } from 'next/server';
import { createTicketSchema, safeValidateInput, formatValidationErrors } from '@/lib/utils/sanitize';

export async function POST(request: NextRequest) {
  const body = await request.json();
  
  const validation = safeValidateInput(createTicketSchema, body);
  if (!validation.success) {
    return Response.json({
      error: 'Validation failed',
      details: formatValidationErrors(validation.error)
    }, { status: 400 });
  }
  
  // validation.data is fully typed and sanitized
  const ticket = await createTicket(validation.data);
  return Response.json(ticket, { status: 201 });
}
```

### Server Action

```typescript
// actions/ticket-actions.ts
'use server';

import { createTicketSchema, safeValidateInput, validationSchemas } from '@/lib/utils/sanitize';

export async function createTicketAction(ticketData: unknown) {
  // Validate input
  const validation = safeValidateInput(createTicketSchema, ticketData);
  if (!validation.success) {
    return { success: false, error: 'Invalid ticket data' };
  }
  
  const ticket = await createTicket(validation.data);
  return { success: true, data: ticket };
}
```

## Best Practices

### 1. Validate Early

```typescript
// Good: Validate at the entry point
export async function POST(request: Request) {
  const validation = safeValidateInput(schema, await request.json());
  if (!validation.success) return errorResponse(validation.error);
  // Now work with validated data
}

// Bad: Validate deep in business logic
```

### 2. Use Transform for Normalization

```typescript
const emailSchema = z.string()
  .email()
  .transform(s => s.toLowerCase().trim());
// Input: "  USER@EXAMPLE.COM  "
// Output: "user@example.com"
```

### 3. Compose Schemas

```typescript
// Reuse common patterns
const baseUserSchema = z.object({
  email: validationSchemas.email,
  name: validationSchemas.customerName,
});

const createUserSchema = baseUserSchema.extend({
  password: z.string().min(8),
});

const updateUserSchema = baseUserSchema.partial();
```

### 4. Add Custom Error Messages

```typescript
const schema = z.object({
  age: z.number()
    .min(18, { message: 'Must be 18 or older' })
    .max(120, { message: 'Invalid age' }),
});
```

### 5. Use Refinements for Complex Validation

```typescript
const passwordSchema = z.object({
  password: z.string(),
  confirmPassword: z.string(),
}).refine(
  data => data.password === data.confirmPassword,
  { message: 'Passwords must match', path: ['confirmPassword'] }
);
```

## Testing

Validation tests are in `tests/unit/validation-schemas.test.ts`:

```bash
# Run validation tests
npm run test:run -- tests/unit/validation-schemas.test.ts
```

## Related Documentation

- [Rate Limiting](./rate-limiting.md) - Request throttling
- [Testing](./testing.md) - Security test coverage
- [Security Overview](./README.md) - Overall security strategy
