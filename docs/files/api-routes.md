# API Routes Documentation

This document explains the Next.js App Router API endpoints.

## AI API Endpoints

### `app/api/ai/chat/route.ts`
- **What It Does:** Main chat endpoint for AI Assistant - RAG-powered
- **How It Works:**
  - Receives POST request (messages array)
  - Extracts order ID, tracking number via entity extraction
  - Determines query type with hybrid router
  - Builds RAG context (semantic search, order lookup)
  - Returns OpenAI streaming response
- **Why Created:** Backend for AI Assistant page, for order tracking and policy queries

### `app/api/ai/stream/route.ts`
- **What It Does:** AI reply streaming endpoint (for ticket responses)
- **How It Works:**
  - Creates AI response with ticket context
  - Returns chunked response via ReadableStream
  - Tracks costs
- **Why Created:** To stream AI responses on ticket detail page

### `app/api/ai/reply/`
- **What It Does:** Placeholder for AI reply generation
- **Status:** Currently empty, `stream` endpoint is preferred

### `app/api/ai/analyze/`
- **What It Does:** Placeholder for ticket analysis
- **Status:** Currently empty, server action is preferred

---

## Stats API Endpoints

### `app/api/stats/route.ts`
- **What It Does:** Returns dashboard statistics
- **How It Works:**
  - Fetches ticket data from Supabase
  - Calculates total tickets, open tickets, closed tickets
  - Computes response time averages, sentiment distribution
  - Creates category breakdown and trend data
- **Why Created:** To provide aggregated data for dashboard cards and charts

---

## Tickets API Endpoints

### `app/api/tickets/route.ts`
- **What It Does:** Ticket list endpoint
- **How It Works:**
  - GET: Returns filtered ticket list
  - Query params: status, priority, category, search, page, limit
  - Supports pagination
- **Why Created:** For ticket listing and filtering

### `app/api/tickets/[id]/route.ts`
- **What It Does:** Single ticket CRUD operations
- **How It Works:**
  - GET: Returns ticket details
  - PATCH: Updates ticket (status, priority, etc.)
  - DELETE: Deletes ticket
- **Why Created:** RESTful endpoints for ticket management

---

## API Architecture

### Request Flow
```
Client Request
     │
     ▼
API Route Handler
     │
     ├──► Validation (Zod schemas)
     │
     ├──► Business Logic (lib/ modules)
     │
     ├──► Database (Supabase)
     │
     └──► Response
```

### Response Format
All APIs use consistent response format:

**Success:**
```json
{
  "success": true,
  "data": { ... }
}
```

**Error:**
```json
{
  "success": false,
  "error": "Error message"
}
```

---

## File Structure

```
app/api/
├── ai/
│   ├── analyze/    # (empty placeholder)
│   ├── chat/
│   │   └── route.ts    # RAG-powered AI chat
│   ├── reply/      # (empty placeholder)
│   └── stream/
│       └── route.ts    # AI streaming responses
├── stats/
│   └── route.ts        # Dashboard statistics
└── tickets/
    ├── route.ts        # Ticket list CRUD
    └── [id]/
        └── route.ts    # Single ticket CRUD
```

---

## Environment Variables Used

| Variable | Used By | Purpose |
|----------|---------|---------|
| `OPENAI_API_KEY` | AI endpoints | OpenAI API authentication |
| `SUPABASE_URL` | All endpoints | Database connection |
| `SUPABASE_ANON_KEY` | All endpoints | Database auth |
| `NEXT_PUBLIC_SUPABASE_URL` | Client-side | Public Supabase URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Client-side | Public Supabase key |

---

## Related Documentation
- [Server Actions](./actions.md) - Alternative to API routes
- [Database Queries](./lib-files.md#database-libdb) - Supabase queries
- [AI Integration](../features/ai-integration/) - AI system details
