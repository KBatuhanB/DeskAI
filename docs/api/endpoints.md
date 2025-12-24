# API Endpoints

This page documents all REST API endpoints in the application.

## Base URL

Development: `http://localhost:3000/api`

## Endpoints

### GET /api/stats

**Purpose:** Get dashboard statistics

**Response:**
```json
{
  "totalTickets": 328,
  "openTickets": 156,
  "resolvedTickets": 150,
  "closedTickets": 22,
  "averageAIScore": 87.5,
  "sentimentDistribution": {
    "ANGRY": 45,
    "NEUTRAL": 120,
    "SATISFIED": 150,
    "POTENTIAL_CHURN": 13
  }
}
```

**File:** `app/api/stats/route.ts`

**Usage:**
```typescript
const response = await fetch('/api/stats')
const data = await response.json()
```

---

### GET /api/tickets

**Purpose:** Get list of tickets with optional filters

**Query Parameters:**
- `status` - Filter by status (OPEN, IN_PROGRESS, RESOLVED, CLOSED)
- `sentiment` - Filter by sentiment
- `priority` - Filter by priority
- `search` - Search in message text
- `page` - Page number (default: 1)
- `limit` - Results per page (default: 20)

**Example Request:**
```
GET /api/tickets?status=OPEN&page=1&limit=20
```

**Response:**
```json
{
  "tickets": [
    {
      "id": "uuid-1",
      "customerName": "John Doe",
      "customerEmail": "john@example.com",
      "message": "My order is late",
      "status": "OPEN",
      "sentiment": "NEUTRAL",
      "priority": "normal",
      "createdAt": "2025-12-15T10:00:00Z"
    }
  ],
  "total": 156,
  "page": 1,
  "totalPages": 8
}
```

**File:** `app/api/tickets/route.ts`

---

### GET /api/tickets/[id]

**Purpose:** Get single ticket details

**URL Parameter:**
- `id` - Ticket UUID

**Example Request:**
```
GET /api/tickets/uuid-123
```

**Response:**
```json
{
  "id": "uuid-123",
  "customerName": "John Doe",
  "customerEmail": "john@example.com",
  "message": "My order ORD-12345 is late",
  "status": "OPEN",
  "sentiment": "ANGRY",
  "priority": "high",
  "aiAnalysis": {
    "sentiment": "ANGRY",
    "confidence": 0.95,
    "orderIds": ["ORD-12345"]
  },
  "createdAt": "2025-12-15T10:00:00Z",
  "updatedAt": "2025-12-15T10:00:00Z"
}
```

**File:** `app/api/tickets/[id]/route.ts`

---

### POST /api/ai/stream

**Purpose:** Generate AI reply with streaming

**Request Body:**
```json
{
  "messageText": "Where is my order ORD-12345?",
  "ticketId": "uuid-123"
}
```

**Response:** Server-Sent Events (SSE)

**Stream Format:**
```
data: {"type": "text", "content": "Your "}
data: {"type": "text", "content": "order "}
data: {"type": "text", "content": "is "}
...
data: {"type": "done"}
```

**File:** `app/api/ai/stream/route.ts`

**Usage:**
```typescript
const response = await fetch('/api/ai/stream', {
  method: 'POST',
  body: JSON.stringify({ messageText, ticketId })
})

const reader = response.body.getReader()
// Read stream chunks
```

---

### POST /api/ai/chat

**Purpose:** AI Assistant chat with RAG integration

**Request Body:**
```json
{
  "message": "Where is order ORD-12345?",
  "context": "support_assistant"
}
```

**Response:** Server-Sent Events (SSE) with streaming text

**Features:**
- Entity extraction (finds order IDs automatically)
- Order lookup from database
- Semantic search in knowledge base
- Streaming AI responses

**Stream Format:**
```
data: {"type": "text", "content": "Your "}
data: {"type": "text", "content": "order "}
...
data: {"type": "done"}
```

**RAG Pipeline:**
1. Extract entities from message (order IDs, etc.)
2. Lookup order data from database if order ID found
3. Search knowledge base for relevant policies
4. Build context with retrieved data
5. Generate AI response with context
6. Stream response to client

**File:** `app/api/ai/chat/route.ts`

**Usage:**
```typescript
const response = await fetch('/api/ai/chat', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ 
    message: "What is the status of order ORD-12345?",
    context: "support_assistant"
  })
})

// Read streaming response
const reader = response.body.getReader()
const decoder = new TextDecoder()

while (true) {
  const { done, value } = await reader.read()
  if (done) break
  console.log(decoder.decode(value))
}
```

---

## Error Responses

All endpoints return consistent error format:

**Format:**
```json
{
  "error": "Error message",
  "code": "ERROR_CODE",
  "details": {}
}
```

**Common Error Codes:**
- `400` - Bad Request (invalid parameters)
- `404` - Not Found
- `500` - Internal Server Error

**Example:**
```json
{
  "error": "Ticket not found",
  "code": "TICKET_NOT_FOUND",
  "details": { "ticketId": "uuid-123" }
}
```

## Rate Limiting

Currently no rate limiting implemented.

**Future:** Will add rate limiting:
- 100 requests per minute per IP
- 1000 requests per hour per IP

## Authentication

Currently no authentication required (development only).

**Future:** Will add:
- JWT tokens
- Session-based auth
- Role-based access

## Caching

### API Response Caching

**Cache-Control headers:**
```typescript
// Cache for 60 seconds
headers: {
  'Cache-Control': 'public, max-age=60'
}
```

**Which endpoints are cached:**
- `/api/stats` - 60 seconds
- `/api/tickets` - 30 seconds
- `/api/tickets/[id]` - 5 minutes

**Streaming endpoints:**
- `/api/ai/stream` - Not cached

## CORS

Development: All origins allowed

Production: Will restrict to specific domains

## Testing APIs

### Using cURL

**Get stats:**
```bash
curl http://localhost:3000/api/stats
```

**Get tickets:**
```bash
curl "http://localhost:3000/api/tickets?status=OPEN&limit=5"
```

**Generate AI reply:**
```bash
curl -X POST http://localhost:3000/api/ai/stream \
  -H "Content-Type: application/json" \
  -d '{"messageText": "Where is my order?", "ticketId": "uuid-123"}'
```

### Using Postman

Import these as collection:

```json
{
  "info": { "name": "DeskAI API" },
  "item": [
    {
      "name": "Get Stats",
      "request": {
        "method": "GET",
        "url": "http://localhost:3000/api/stats"
      }
    }
  ]
}
```

## Next Steps

- See [Server Actions](./server-actions.md) for mutation operations
- Check [Data Flow](../architecture/data-flow.md) for query details
- Learn about [AI Integration](../features/ai-integration/overview.md)
