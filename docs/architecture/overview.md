# System Overview

This page explains the big picture of how DeskAI works.

## High-Level Architecture

```
┌─────────────┐
│   Browser   │
│  (User UI)  │
└──────┬──────┘
       │
       ↓
┌─────────────────────────────────────┐
│         Next.js App                 │
│  ┌──────────┐      ┌────────────┐  │
│  │  Pages   │ ←──→ │ Components │  │
│  └──────────┘      └────────────┘  │
│       ↓                             │
│  ┌──────────┐      ┌────────────┐  │
│  │   API    │ ←──→ │   Hooks    │  │
│  └──────────┘      └────────────┘  │
│       ↓                    ↓        │
│  ┌──────────────────────────────┐  │
│  │       Server Actions         │  │
│  └──────────────────────────────┘  │
└───────────┬──────────────┬──────────┘
            │              │
            ↓              ↓
    ┌──────────────┐  ┌──────────┐
    │   Supabase   │  │  OpenAI  │
    │  (Database)  │  │   (AI)   │
    └──────────────┘  └──────────┘
```

## Three Main Layers

### 1. Presentation Layer (Frontend)
**What it does:** Shows data to users and handles clicks

**Components:**
- Pages in `app/`
- UI components in `components/`
- React hooks in `hooks/`

**Technologies:**
- Next.js for rendering
- React for components
- Tailwind for styling

### 2. Business Logic Layer (Backend)
**What it does:** Processes data and makes decisions

**Components:**
- API routes in `app/api/`
- Server actions in `actions/`
- Services in `lib/`

**Technologies:**
- Next.js server components
- TypeScript for logic
- Zod for validation

### 3. Data Layer (External Services)
**What it does:** Stores and retrieves data

**Components:**
- Supabase (PostgreSQL database)
- OpenAI (AI models)

**Technologies:**
- SQL for queries
- REST API for OpenAI
- Realtime subscriptions

## Key Design Patterns

### Server Components by Default
Most pages are server components that fetch data on the server.

**Why?**
- Faster initial page load
- SEO friendly
- Secure API keys

**When we use client components:**
- Interactive elements (buttons, forms)
- Real-time updates
- Browser-only features

### API Routes for Data Fetching
All data goes through API endpoints.

**Why?**
- Centralized data logic
- Easy to cache
- Reusable by multiple pages

**Example flow:**
```
Page → Hook → API Route → Database → Response
```

### Server Actions for Mutations
Creating/updating data uses server actions.

**Why?**
- Type-safe
- No need to create API endpoint
- Automatic revalidation

**Example:**
```typescript
// In component
const handleSubmit = async () => {
  await updateTicket(ticketId, data)
  // Page automatically refreshes
}
```

### Optimistic Updates
UI updates before server responds.

**Why?**
- Feels instant to users
- Better user experience
- Automatic rollback on error

## Data Flow

### Reading Data (GET)
```
1. User opens page
2. Page calls React hook
3. Hook fetches from API route
4. API route queries Supabase
5. Data returned to page
6. Page renders with data
```

### Writing Data (POST/PUT)
```
1. User clicks save button
2. Component calls server action
3. Server action validates data
4. Server action updates Supabase
5. Next.js revalidates cache
6. Page shows updated data
```

### AI Processing
```
1. User requests AI reply
2. Component calls AI action
3. AI action extracts entities
4. AI action looks up order
5. AI action builds RAG context
6. AI action calls OpenAI
7. Stream response to user
```

## Security Model

### API Keys
- Stored in `.env.local` file
- Never sent to browser
- Only accessible on server

### Authentication (Future)
- Supabase Auth integration
- Row-level security
- Role-based access

### Data Validation
- All inputs validated with Zod
- TypeScript prevents type errors
- SQL injection prevented by Supabase client

## Scalability Considerations

### Current Capacity
- Handles 100-1000 tickets/day easily
- ~500ms average response time
- Cost: ~$0.25 per 1000 tickets

### Scale Strategies
1. **Add caching** - Redis for frequent queries
2. **Add queue** - BullMQ for background jobs
3. **Add CDN** - Cloudflare for static assets
4. **Optimize AI** - Batch embeddings, use smaller models

### Known Limitations
- No realtime updates yet (polling needed)
- Single database instance
- No load balancing

## Error Handling

### Frontend Errors
- Toast notifications for user errors
- Error boundaries for React crashes
- Retry buttons for failed requests

### Backend Errors
- Try-catch blocks everywhere
- Detailed error logging
- Graceful degradation

### AI Errors
- Fallback to simpler models
- Return partial results
- Show "AI unavailable" message

## Monitoring (Future)

Plans for production monitoring:
- Vercel Analytics for page views
- Sentry for error tracking
- Custom dashboard for AI costs
- Supabase logs for database queries

## Next Steps

- See [Code Flow](./code-flow.md) for detailed request handling
- Check [Data Flow](./data-flow.md) for database interactions
- Read [AI Integration](../features/ai-integration/overview.md) for AI details
