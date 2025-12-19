# Folder Structure

This page explains how the code is organized and where to find things.

## Top Level Structure

```
desk-ai/
├── app/              # Pages and routes
├── components/       # React components
├── lib/              # Business logic and utilities
├── actions/          # Server actions
├── hooks/            # React hooks
├── types/            # TypeScript types
├── config/           # Configuration files
├── scripts/          # Helper scripts
├── docs/             # Documentation (you are here!)
├── tests/            # Test files
└── supabase/         # Database migrations
```

## App Directory (`app/`)

This is where all pages live. Next.js uses file-based routing.

```
app/
├── layout.tsx           # Root HTML wrapper
├── page.tsx            # Home page (redirects to /dashboard)
├── globals.css         # Global styles and theme
├── api/                # API endpoints
│   ├── stats/
│   │   └── route.ts    # GET /api/stats
│   ├── tickets/
│   │   └── route.ts    # GET /api/tickets
│   └── ai/
│       └── stream/
│           └── route.ts # POST /api/ai/stream
└── dashboard/          # Dashboard section
    ├── layout.tsx      # Dashboard layout (Sidebar + Header)
    ├── page.tsx        # Dashboard home
    └── tickets/
        ├── page.tsx    # Ticket list
        └── [id]/
            └── page.tsx # Ticket detail
```

**What each file does:**
- `layout.tsx` files create shared layouts for multiple pages
- `page.tsx` files are actual pages users see
- `route.ts` files are API endpoints

## Components Directory (`components/`)

All reusable UI components.

```
components/
├── ui/                 # Base UI components (from shadcn/ui)
│   ├── button.tsx      # Button component
│   ├── card.tsx        # Card container
│   ├── badge.tsx       # Status badge
│   ├── input.tsx       # Text input
│   ├── textarea.tsx    # Multi-line input
│   ├── select.tsx      # Dropdown
│   ├── table.tsx       # Data table
│   ├── dialog.tsx      # Modal dialog
│   └── ...
├── layout/             # Layout components
│   ├── Sidebar.tsx     # Left navigation
│   └── Header.tsx      # Top bar
├── dashboard/          # Dashboard widgets
│   ├── StatsCard.tsx   # Stat display card
│   ├── SentimentOverview.tsx  # Sentiment chart
│   └── RecentTickets.tsx      # Recent tickets list
└── tickets/            # Ticket components
    ├── TicketTable.tsx       # Main ticket table
    └── TicketFilters.tsx     # Filter controls
```

**Component types:**
- `ui/` - Generic components used everywhere
- `layout/` - Page structure components
- `dashboard/` - Only used on dashboard
- `tickets/` - Only used on ticket pages

## Lib Directory (`lib/`)

Business logic, utilities, and external service integrations.

```
lib/
├── ai/                 # AI integration
│   ├── openai-client.ts      # OpenAI API client
│   ├── services.ts           # Main AI functions
│   ├── prompts.ts            # AI prompt templates
│   ├── cost-tracker.ts       # Cost tracking
│   ├── entity-extractor.ts   # Extract order IDs
│   ├── order-service.ts      # Order lookup
│   ├── rag-context.ts        # RAG context builder
│   ├── vector/               # Hybrid RAG system
│   │   ├── index.ts
│   │   ├── types.ts
│   │   ├── embeddings.ts     # Generate embeddings
│   │   ├── hybrid-router.ts  # Intent routing
│   │   ├── semantic-search.ts
│   │   ├── vector-store.ts   # Supabase pgvector
│   │   ├── brand-masking.ts  # FedEx → Nova
│   │   └── pdf-processor.ts  # PDF chunking
│   └── index.ts
├── db/                 # Database
│   ├── supabase.ts     # Supabase client
│   └── queries.ts      # Database queries
└── utils.ts            # Helper functions
```

**AI module breakdown:**
- `services.ts` - Main entry point, orchestrates everything
- `prompts.ts` - Text templates for AI
- `entity-extractor.ts` - Find order IDs in text
- `order-service.ts` - Get order from database
- `rag-context.ts` - Combine data for AI
- `vector/` - Advanced semantic search system

## Actions Directory (`actions/`)

Server actions for data mutations.

```
actions/
├── ticket-actions.ts   # Ticket CRUD operations
└── ai-actions.ts       # AI operations
```

**What are server actions?**
Functions that run on the server but can be called from client components.

## Hooks Directory (`hooks/`)

React hooks for data fetching and state.

```
hooks/
├── useTickets.ts           # Fetch tickets
├── useDashboardStats.ts    # Fetch stats
└── useAIReply.ts           # Stream AI reply
```

**Why hooks?**
They encapsulate data fetching logic so components stay clean.

## Types Directory (`types/`)

TypeScript type definitions.

```
types/
├── ticket.ts       # Ticket types
└── database.ts     # Supabase database types
```

## Config Directory (`config/`)

Application configuration.

```
config/
└── constants.ts    # Status, sentiment, priority configs
```

## Scripts Directory (`scripts/`)

Helper scripts for development and setup.

```
scripts/
├── inspect-db.ts              # View database contents
├── test-order-lookup.ts       # Test order service
├── test-vector-system.ts      # Test vector search
├── index-service-guide.ts     # Index PDF to vector store
└── read-pdf.ts                # PDF parsing
```

**Run with:** `npx tsx scripts/filename.ts`

## Tests Directory (`tests/`)

Test files for all features.

```
tests/
├── fixtures.ts         # Test data
└── unit/              # Unit tests
    ├── embeddings.test.ts
    ├── hybrid-router.test.ts
    ├── semantic-search.test.ts
    └── prompts.test.ts
```

**Run tests:** `npm run test`

## Supabase Directory (`supabase/`)

Database migrations.

```
supabase/
└── migrations/
    └── 20250115_vector_search.sql  # Vector search setup
```

## How to Find What You Need

### I want to add a new page
→ Create file in `app/` directory

### I want to create a reusable component
→ Add to `components/` directory

### I want to add AI functionality
→ Edit files in `lib/ai/`

### I want to add a database query
→ Edit `lib/db/queries.ts`

### I want to add a type
→ Edit files in `types/`

### I want to add a test
→ Add file in `tests/`

## File Naming Conventions

- **Components:** PascalCase (e.g., `StatsCard.tsx`)
- **Utilities:** kebab-case (e.g., `openai-client.ts`)
- **Types:** kebab-case (e.g., `ticket.ts`)
- **Hooks:** camelCase starting with "use" (e.g., `useTickets.ts`)

## Import Paths

We use the `@/` alias for imports:

```typescript
// Instead of this:
import { Button } from '../../components/ui/button'

// We write this:
import { Button } from '@/components/ui/button'
```

This makes imports cleaner and easier to refactor.

## Next Steps

- Check [Architecture Overview](../architecture/overview.md) to see how these pieces work together
- Read [Code Flow](../architecture/code-flow.md) to understand request handling
