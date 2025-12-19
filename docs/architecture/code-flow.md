# Code Flow

This page shows exactly what happens when a user interacts with the app.

## Scenario 1: Opening the Dashboard

### Step-by-Step Flow

```
1. User opens localhost:3000
   ↓
2. Next.js loads app/layout.tsx
   - Sets up HTML structure
   - Loads Inter font
   - Applies theme variables
   ↓
3. Next.js loads app/page.tsx
   - Calls redirect('/dashboard')
   ↓
4. Next.js loads app/dashboard/layout.tsx
   - Renders <Sidebar /> component
   - Renders <Header /> component
   - Sets up dashboard container
   ↓
5. Next.js loads app/dashboard/page.tsx
   - Calls useDashboardStats() hook
   - Calls useTickets() hook
   ↓
6. Hooks make API requests
   - fetch('/api/stats')
   - fetch('/api/tickets?limit=5')
   ↓
7. API routes handle requests
   - app/api/stats/route.ts: getDashboardStats()
   - app/api/tickets/route.ts: getTickets()
   ↓
8. Database queries execute
   - lib/db/queries.ts functions
   - Supabase queries run
   ↓
9. Data returns through layers
   - Database → Queries → API → Hooks → Page
   ↓
10. Components render with data
    - <StatsCard /> shows metrics
    - <SentimentOverview /> shows chart
    - <RecentTickets /> shows list
```

### File Execution Order

```
app/layout.tsx                  (Root HTML)
  ↓
app/page.tsx                    (Redirect)
  ↓
app/dashboard/layout.tsx        (Dashboard layout)
  ├─ components/layout/Sidebar.tsx
  └─ components/layout/Header.tsx
  ↓
app/dashboard/page.tsx          (Dashboard page)
  ├─ hooks/useDashboardStats.ts
  │   └─ app/api/stats/route.ts
  │       └─ lib/db/queries.ts
  │           └─ Supabase
  └─ hooks/useTickets.ts
      └─ app/api/tickets/route.ts
          └─ lib/db/queries.ts
              └─ Supabase
  ↓
components/dashboard/StatsCard.tsx        (Render stats)
components/dashboard/SentimentOverview.tsx (Render chart)
components/dashboard/RecentTickets.tsx     (Render tickets)
```

## Scenario 2: Viewing Ticket Details

### User Journey
User clicks on a ticket in the list → Detail page opens

### Code Flow

```
1. User clicks ticket row
   - Link to /dashboard/tickets/[id]
   ↓
2. Next.js loads app/dashboard/tickets/[id]/page.tsx
   - Reads `id` from URL params
   ↓
3. Page fetches ticket data
   - Calls getTicketById(id)
   ↓
4. Query runs
   - lib/db/queries.ts: getTicketById()
   - Supabase SELECT query
   ↓
5. Data returns
   - Ticket details loaded
   ↓
6. Page renders
   - Shows customer info
   - Shows message content
   - Shows AI analysis
   - Shows reply button
```

### File Execution Order

```
app/dashboard/tickets/[id]/page.tsx
  ↓
lib/db/queries.ts (getTicketById)
  ↓
lib/db/supabase.ts (Supabase client)
  ↓
Supabase Database
  ↓
← Data returns ←
  ↓
Page renders with:
  - Customer name, email
  - Ticket status badge
  - Sentiment badge
  - Priority badge
  - Message content
  - AI reply button
```

## Scenario 3: Generating AI Reply

### User Journey
User clicks "Generate AI Reply" button

### Code Flow

```
1. User clicks button
   ↓
2. Component calls useAIReply() hook
   - Passes ticket message
   ↓
3. Hook calls API endpoint
   - POST /api/ai/stream
   ↓
4. API route starts AI pipeline
   - app/api/ai/stream/route.ts
   ↓
5. RAG Pipeline executes (this is complex!)
   a. Extract entities
      - lib/ai/entity-extractor.ts
      - Find order IDs using regex
   
   b. Lookup orders
      - lib/ai/order-service.ts
      - Query Supabase orders table
   
   c. Build RAG context
      - lib/ai/rag-context.ts
      - Combine ticket + order data
   
   d. Generate prompt
      - lib/ai/prompts.ts
      - Inject RAG context into template
   
   e. Call OpenAI
      - lib/ai/openai-client.ts
      - Stream response from GPT-4o-mini
   ↓
6. Response streams to UI
   - Vercel AI SDK handles streaming
   - Text appears word-by-word
   ↓
7. User sees AI reply
   - Can copy or edit
   - Can send to customer
```

### File Execution Order (AI Reply)

```
Component (button click)
  ↓
hooks/useAIReply.ts
  ↓
app/api/ai/stream/route.ts
  ├─ lib/ai/entity-extractor.ts  (Find order IDs)
  ├─ lib/ai/order-service.ts     (Get order data)
  │   └─ lib/db/supabase.ts
  │       └─ Supabase orders table
  ├─ lib/ai/rag-context.ts       (Build context)
  ├─ lib/ai/prompts.ts           (Generate prompt)
  └─ lib/ai/openai-client.ts     (Call OpenAI)
      └─ OpenAI API
  ↓
← Stream response ←
  ↓
UI updates in real-time
```

## Scenario 4: Filtering Tickets

### User Journey
User selects status filter → Table updates

### Code Flow

```
1. User selects "Open" in filter dropdown
   ↓
2. Component updates state
   - useState hook changes filter value
   ↓
3. useEffect triggers
   - Detects filter change
   ↓
4. Hook refetches data
   - useTickets({ status: 'OPEN' })
   ↓
5. API called with filter
   - GET /api/tickets?status=OPEN
   ↓
6. Query runs with WHERE clause
   - lib/db/queries.ts adds filter
   - Supabase WHERE status = 'OPEN'
   ↓
7. Filtered data returns
   - Only open tickets
   ↓
8. Table re-renders
   - Shows filtered results
```

## Common Patterns

### Pattern 1: Server Component (Read-Only)
```
Page (Server Component)
  → Direct database call
  → Render with data
```

**When to use:** Simple pages that just show data

### Pattern 2: Client Component with Hook
```
Component (Client Component)
  → Hook (useEffect + fetch)
  → API Route
  → Database
  → Update state
  → Re-render
```

**When to use:** Interactive pages with filters, sorting

### Pattern 3: Server Action (Mutation)
```
Component (Client Component)
  → Server Action
  → Database UPDATE/INSERT
  → Revalidate cache
  → Page refreshes automatically
```

**When to use:** Forms, buttons that change data

### Pattern 4: Streaming Response
```
Component (Client Component)
  → API Route
  → Stream generator
  → Yield chunks
  → UI updates in real-time
```

**When to use:** AI responses, long operations

## Loading States

### Server Components
```
Loading.tsx renders while page loads
→ Actual page replaces it when ready
```

### Client Components
```
useState to track loading
→ Show <Skeleton /> while loading
→ Show data when ready
```

## Error States

### Server Components
```
Error.tsx renders on error
→ Shows error message
→ Retry button
```

### Client Components
```
Try-catch in API call
→ setError() in catch block
→ Show error message
→ Retry button
```

## Next Steps

- See [Data Flow](./data-flow.md) for database details
- Check [AI Integration](../features/ai-integration/overview.md) for AI pipeline
- Read [RAG Pipeline](../features/ai-integration/rag-pipeline.md) for detailed AI flow
