# Data Flow

This page explains how data moves through the system.

## Database Schema

### Mail Table (Tickets)
Main table for customer support tickets.

**Columns:**
- `id` - Unique ticket ID
- `customerName` - Customer's name
- `customerEmail` - Customer's email
- `message` - Customer's message
- `status` - OPEN, IN_PROGRESS, RESOLVED, CLOSED
- `sentiment` - ANGRY, NEUTRAL, SATISFIED, POTENTIAL_CHURN
- `priority` - low, normal, high, urgent
- `aiAnalysis` - JSON with AI insights
- `createdAt` - When ticket was created
- `updatedAt` - Last update time

### Orders Table
Real order data from company database.

**Columns:**
- `order_id` - Unique order number (e.g., ORD-12345)
- `tracking_number` - Shipping tracking code
- `status` - IN_TRANSIT, DELIVERED, DELAYED, LOST
- `customer_name` - Customer name
- `customer_email` - Customer email
- `order_date` - When order was placed
- `estimated_delivery` - Expected delivery date
- `actual_delivery` - Real delivery date
- `is_delayed` - Boolean flag
- `delay_days` - How many days delayed
- `delay_reason` - Why it's delayed

### Document_Chunks Table (Vector Search)
Stores document chunks with embeddings for semantic search.

**Columns:**
- `id` - Unique chunk ID
- `document_id` - Parent document reference
- `content` - Text content
- `embedding` - 1536-dimension vector
- `metadata` - JSON with keywords, category, etc.
- `page_number` - Source page
- `section_name` - Section heading

## Read Operations

### Dashboard Stats Query

**Purpose:** Get ticket counts and sentiment distribution

**Flow:**
```
1. Page calls useDashboardStats()
2. Hook fetches /api/stats
3. API route calls getDashboardStats()
4. Query runs:
   - COUNT(*) for total tickets
   - COUNT WHERE status = 'OPEN'
   - COUNT WHERE status = 'RESOLVED'
   - COUNT grouped by sentiment
5. Results aggregated
6. JSON returned to page
```

**SQL Query (simplified):**
```sql
SELECT 
  COUNT(*) as total,
  COUNT(*) FILTER (WHERE status = 'OPEN') as open,
  COUNT(*) FILTER (WHERE status = 'RESOLVED') as resolved,
  sentiment,
  COUNT(*) as sentiment_count
FROM Mail
GROUP BY sentiment
```

### Ticket List Query

**Purpose:** Get paginated list of tickets with filters

**Flow:**
```
1. Page calls useTickets({ status, sentiment, search })
2. Hook fetches /api/tickets?status=OPEN&page=1
3. API route calls getTickets()
4. Query builds WHERE clauses
5. Adds ORDER BY createdAt DESC
6. Adds LIMIT and OFFSET
7. Returns array of tickets
```

**Query Builder:**
```typescript
let query = supabase.from('Mail').select('*')

if (status) {
  query = query.eq('status', status)
}

if (sentiment) {
  query = query.eq('sentiment', sentiment)
}

if (search) {
  query = query.ilike('message', `%${search}%`)
}

query = query
  .order('createdAt', { ascending: false })
  .range(offset, offset + limit - 1)
```

### Order Lookup Query

**Purpose:** Get order details by order ID

**Flow:**
```
1. Entity extractor finds "ORD-12345"
2. lookupOrder("ORD-12345") called
3. Query runs:
   - SELECT * FROM orders WHERE order_id = 'ORD-12345'
4. Single row returned
5. Mapped to OrderData interface
6. Used in RAG context
```

**Query:**
```sql
SELECT * FROM orders
WHERE order_id = 'ORD-12345'
LIMIT 1
```

### Vector Search Query

**Purpose:** Find similar document chunks using embeddings

**Flow:**
```
1. User query converted to embedding
2. Supabase RPC function called
3. pgvector compares embeddings
4. Returns top 5 most similar chunks
5. Used in semantic search
```

**RPC Call:**
```typescript
const { data } = await supabase.rpc('match_documents', {
  query_embedding: embedding,
  match_threshold: 0.7,
  match_count: 5
})
```

**SQL Function (inside Supabase):**
```sql
SELECT 
  *,
  1 - (embedding <=> query_embedding) as similarity
FROM document_chunks
WHERE 1 - (embedding <=> query_embedding) > match_threshold
ORDER BY embedding <=> query_embedding
LIMIT match_count
```

## Write Operations

### Create Ticket

**Purpose:** Insert new ticket into database

**Flow:**
```
1. Form submitted
2. Server action validates data
3. INSERT query runs
4. New row created
5. Returns ticket ID
6. Page revalidates
7. List shows new ticket
```

**Query:**
```sql
INSERT INTO Mail (
  customerName,
  customerEmail,
  message,
  status,
  sentiment,
  priority
) VALUES (
  'John Doe',
  'john@example.com',
  'My order is late',
  'OPEN',
  'NEUTRAL',
  'normal'
)
RETURNING id
```

### Update Ticket Status

**Purpose:** Change ticket status (e.g., OPEN → RESOLVED)

**Flow:**
```
1. User clicks "Resolve" button
2. Server action called
3. UPDATE query runs
4. Row updated
5. updatedAt timestamp set
6. Page revalidates
7. Status badge updates
```

**Query:**
```sql
UPDATE Mail
SET 
  status = 'RESOLVED',
  updatedAt = NOW()
WHERE id = 'ticket-uuid'
```

### Update AI Analysis

**Purpose:** Store AI sentiment/priority analysis

**Flow:**
```
1. AI analyzes ticket
2. Results returned
3. UPDATE query runs
4. JSON stored in aiAnalysis column
5. Next request reads this data
```

**Query:**
```sql
UPDATE Mail
SET aiAnalysis = '{
  "sentiment": "ANGRY",
  "priority": "urgent",
  "confidence": 0.95,
  "reasoning": "Customer mentions lost package"
}'
WHERE id = 'ticket-uuid'
```

## Data Caching

### Server Component Caching
Next.js automatically caches server component data.

**How it works:**
```
1. First request: Fetch from database
2. Cache result for 60 seconds
3. Next requests: Return cached data
4. After 60 seconds: Fetch fresh data
```

**Control caching:**
```typescript
// Disable caching
export const revalidate = 0

// Cache for 5 minutes
export const revalidate = 300
```

### API Route Caching
API routes can use Next.js cache.

**Example:**
```typescript
export async function GET() {
  const data = await getTickets()
  
  return NextResponse.json(data, {
    headers: {
      'Cache-Control': 'public, max-age=60'
    }
  })
}
```

### Client-Side Caching
React hooks can cache data.

**Using SWR (future):**
```typescript
const { data } = useSWR('/api/tickets', fetcher, {
  refreshInterval: 30000 // Refresh every 30 seconds
})
```

## Data Validation

### Input Validation
All inputs validated before queries.

**Using Zod:**
```typescript
const ticketSchema = z.object({
  customerName: z.string().min(1),
  customerEmail: z.string().email(),
  message: z.string().min(10),
  status: z.enum(['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'])
})

// Validate before INSERT
const validatedData = ticketSchema.parse(formData)
```

### Output Validation
API responses validated for type safety.

**Example:**
```typescript
const apiResponseSchema = z.object({
  tickets: z.array(ticketSchema),
  total: z.number(),
  page: z.number()
})

const result = apiResponseSchema.parse(data)
```

## Connection Pooling

Supabase handles connection pooling automatically.

**How it works:**
- Pool of database connections maintained
- Queries reuse existing connections
- No need to open/close connections
- Automatic scaling

## Query Performance

### Current Performance
- Simple queries: ~50ms
- Join queries: ~100ms
- Vector search: ~200ms
- AI pipeline: ~2-3 seconds

### Optimization Strategies

1. **Add indexes:**
```sql
CREATE INDEX idx_mail_status ON Mail(status);
CREATE INDEX idx_mail_created ON Mail(createdAt DESC);
CREATE INDEX idx_orders_id ON orders(order_id);
```

2. **Use select() wisely:**
```typescript
// Bad: Fetch all columns
const { data } = await supabase.from('Mail').select('*')

// Good: Fetch only needed columns
const { data } = await supabase.from('Mail')
  .select('id, customerName, status')
```

3. **Paginate large results:**
```typescript
// Always use LIMIT
const { data } = await supabase
  .from('Mail')
  .select('*')
  .range(0, 49) // Get first 50 results
```

## Real-time Updates (Future)

Supabase supports real-time subscriptions.

**Example:**
```typescript
const subscription = supabase
  .channel('tickets')
  .on(
    'postgres_changes',
    { event: 'INSERT', schema: 'public', table: 'Mail' },
    (payload) => {
      console.log('New ticket:', payload.new)
      // Update UI automatically
    }
  )
  .subscribe()
```

## Next Steps

- See [AI Integration](../features/ai-integration/overview.md) for AI data flow
- Check [RAG Pipeline](../features/ai-integration/rag-pipeline.md) for AI context building
- Read [Order Service](../features/order-service/overview.md) for order lookup details
