# Database & Migrations Documentation

This document explains Supabase database structure and migrations.

---

## Supabase (`supabase/`)

Supabase database configuration and migration files.

---

## Migrations (`supabase/migrations/`)

### `20250115_vector_search.sql`
- **What It Does:** Creates pgvector extension and vector search tables
- **How It Works:**
  1. Enables pgvector extension
  2. Creates `document_chunks` table
  3. Adds vector similarity search function
  4. Creates necessary indexes
- **Why Created:** Semantic search infrastructure for RAG system

**Table Structure:**
```sql
-- document_chunks table
CREATE TABLE document_chunks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content TEXT NOT NULL,
  embedding vector(1536),  -- OpenAI Ada-002 dimension
  metadata JSONB,
  source TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Similarity search function
CREATE FUNCTION match_documents(
  query_embedding vector(1536),
  match_threshold FLOAT,
  match_count INT
) RETURNS TABLE (
  id UUID,
  content TEXT,
  metadata JSONB,
  similarity FLOAT
)
```

---

## Database Tables

### `tickets`
- **Purpose:** Stores support tickets
- **Columns:**
  - `id` - UUID primary key
  - `subject` - Ticket title
  - `description` - Ticket content
  - `status` - open, in_progress, resolved, closed
  - `priority` - low, medium, high, urgent
  - `category` - shipping, returns, billing, product, other
  - `sentiment` - positive, neutral, negative
  - `customer_email` - Customer email
  - `ai_analysis` - JSON AI analysis results
  - `created_at`, `updated_at` - Timestamps

### `orders`
- **Purpose:** Stores order information
- **Columns:**
  - `id` - UUID primary key
  - `order_id` - Order number
  - `tracking_number` - Shipping tracking number
  - `status` - Order status
  - `customer_email` - Customer email
  - `items` - JSON product list
  - `shipping_address` - Delivery address
  - `created_at`, `updated_at` - Timestamps

### `document_chunks`
- **Purpose:** Vector embeddings for RAG
- **Columns:**
  - `id` - UUID primary key
  - `content` - Text content
  - `embedding` - 1536D vector (pgvector)
  - `metadata` - JSON metadata
  - `source` - Source document
  - `created_at` - Timestamp

---

## Database Functions

### `match_documents`
- **Purpose:** Semantic similarity search
- **Parameters:**
  - `query_embedding` - Query vector
  - `match_threshold` - Minimum similarity score
  - `match_count` - Number of results to return
- **Return:** Similar documents and similarity scores

---

## Running Migrations

```bash
# Migration with Supabase CLI
supabase db push

# Specific migration
supabase migration up 20250115_vector_search
```

---

## Environment Configuration

```env
# .env.local
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...  # Server-side only
```

---

## File Structure

```
supabase/
└── migrations/
    └── 20250115_vector_search.sql  # Vector search setup
```

---

## Related Documentation
- [Database Queries](./lib-files.md#database-module-libdb)
- [Vector System](./lib-files.md#ai-vector-module-libaivector)
