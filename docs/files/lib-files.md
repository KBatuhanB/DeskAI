# Lib (Library) Documentation

This document explains core business logic and utility modules.

---

## AI Module (`lib/ai/`)

OpenAI integration and AI features.

### `index.ts`
- **What It Does:** AI module barrel export
- **How It Works:** Exports all AI services from single point
- **Why Created:** For clean imports and module organization

### `openai-client.ts`
- **What It Does:** OpenAI API client wrapper
- **How It Works:** Configures OpenAI SDK, provides helper functions for chat completions
- **Why Created:** To centrally manage OpenAI API calls

### `prompts.ts`
- **What It Does:** AI system prompts and templates
- **How It Works:** Defines prompt templates for different use cases
- **Why Created:** To centrally manage prompts, ensure consistent AI behavior

### `services.ts`
- **What It Does:** AI service functions (analyze, generate reply)
- **How It Works:** Applies business logic using OpenAI client
- **Why Created:** To abstract AI operations and make them reusable

### `cost-tracker.ts`
- **What It Does:** OpenAI API cost tracking
- **How It Works:** Monitors token usage, calculates costs, creates daily/monthly reports
- **Why Created:** To control and optimize AI costs

### `cost-comparison.ts`
- **What It Does:** Model cost comparison
- **How It Works:** Compares cost/performance between different OpenAI models
- **Why Created:** Decision support for selecting the most suitable model

### `entity-extractor.ts`
- **What It Does:** Extracts entities from text (order ID, tracking number, email)
- **How It Works:** Analyzes text with regex patterns
- **Why Created:** To extract structured data from user queries (for RAG system)

### `order-service.ts`
- **What It Does:** Order query service
- **How It Works:** Fetches order information from database by order ID or tracking number
- **Why Created:** For order lookups in RAG system

### `rag-context.ts`
- **What It Does:** RAG (Retrieval Augmented Generation) context builder
- **How It Works:** Combines semantic search, order lookup, and structured search results
- **Why Created:** To provide rich context to AI

---

## AI Vector Module (`lib/ai/vector/`)

Vector search and RAG system.

### `index.ts`
- **What It Does:** Vector module barrel export
- **How It Works:** Exports vector services
- **Why Created:** For clean imports

### `types.ts`
- **What It Does:** Vector system type definitions
- **How It Works:** Defines TypeScript interfaces
- **Why Created:** For type safety

### `embeddings.ts`
- **What It Does:** Text embedding creation (OpenAI Ada)
- **How It Works:** Converts text to vector representation
- **Why Created:** For semantic similarity calculations

### `vector-store.ts`
- **What It Does:** Supabase pgvector store management
- **How It Works:** Stores and queries embeddings
- **Why Created:** For vector database operations

### `semantic-search.ts`
- **What It Does:** Semantic search service
- **How It Works:** Creates query embedding, finds similar documents
- **Why Created:** For semantic search in knowledge base

### `hybrid-router.ts`
- **What It Does:** Query routing (vector vs structured search)
- **How It Works:** Analyzes query type, selects appropriate search strategy
- **Why Created:** To route queries to the correct search method

### `brand-masking.ts`
- **What It Does:** Brand name masking
- **How It Works:** Replaces competitor brand names with generic terms
- **Why Created:** To prevent competitive information leakage

### `pdf-processor.ts`
- **What It Does:** PDF parsing and chunking
- **How It Works:** Reads PDF files, extracts text, splits into chunks
- **Why Created:** To process service guide PDFs

### `service-guide-content.ts`
- **What It Does:** Hardcoded service guide content
- **How It Works:** Contains text version of PDF content
- **Why Created:** For testing and development without PDF reading

---

## Database Module (`lib/db/`)

Supabase database operations.

### `supabase.ts`
- **What It Does:** Supabase client initialization
- **How It Works:** Creates server and client Supabase clients
- **Why Created:** For database connection

### `queries.ts`
- **What It Does:** Database query functions
- **How It Works:** Optimized queries for tickets, orders, stats
- **Why Created:** To centrally manage database operations

---

## Middleware Module (`lib/middleware/`)

Request/Response middlewares.

### `rate-limit.ts`
- **What It Does:** Rate limiting middleware
- **How It Works:** Applies IP-based request limits
- **Why Created:** To prevent API abuse

---

## Services Module (`lib/services/`)

Business services.

### `export-service.ts`
- **What It Does:** Data export service (CSV, Excel)
- **How It Works:** Converts ticket data to different formats
- **Why Created:** For data export in reporting

---

## Utils Module (`lib/utils/`)

Utility functions.

### `api-response.ts`
- **What It Does:** Standard API response builders
- **How It Works:** Creates success/error responses in consistent format
- **Why Created:** For API response consistency

### `errors.ts`
- **What It Does:** Custom error classes and error handling
- **How It Works:** Defines typed errors like AppError, ValidationError
- **Why Created:** For consistent error handling

### `logger.ts`
- **What It Does:** Logging utility
- **How It Works:** Different log levels for development and production
- **Why Created:** For debugging and monitoring

### `sanitize.ts`
- **What It Does:** Input/output sanitization
- **How It Works:** XSS protection, sensitive data masking
- **Why Created:** For security

---

## Config Module (`lib/config/`)

Configuration management.

### `env.ts`
- **What It Does:** Environment variable validation and typing
- **How It Works:** Validates env variables with Zod
- **Why Created:** For type-safe configuration

---

## Root Utils

### `lib/utils.ts`
- **What It Does:** General utility functions (cn function)
- **How It Works:** className merging with clsx + tailwind-merge
- **Why Created:** For Tailwind className management

---

## File Structure

```
lib/
├── utils.ts            # Root utility (cn function)
├── ai/                 # AI & ML features
│   ├── index.ts
│   ├── openai-client.ts
│   ├── prompts.ts
│   ├── services.ts
│   ├── cost-tracker.ts
│   ├── cost-comparison.ts
│   ├── entity-extractor.ts
│   ├── order-service.ts
│   ├── rag-context.ts
│   └── vector/         # Vector search system
│       ├── index.ts
│       ├── types.ts
│       ├── embeddings.ts
│       ├── vector-store.ts
│       ├── semantic-search.ts
│       ├── hybrid-router.ts
│       ├── brand-masking.ts
│       ├── pdf-processor.ts
│       └── service-guide-content.ts
├── db/                 # Database layer
│   ├── supabase.ts
│   └── queries.ts
├── middleware/         # Request middleware
│   └── rate-limit.ts
├── services/           # Business services
│   └── export-service.ts
├── utils/              # Utilities
│   ├── api-response.ts
│   ├── errors.ts
│   ├── logger.ts
│   └── sanitize.ts
└── config/             # Configuration
    └── env.ts
```

---

## Related Documentation
- [AI Integration](../features/ai-integration/)
- [Hybrid RAG](../features/hybrid-rag/)
- [Data Flow](../architecture/data-flow.md)
