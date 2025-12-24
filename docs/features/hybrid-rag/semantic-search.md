# Semantic Search

Semantic search finds similar content using AI embeddings instead of exact text matching.

## How It Works

Traditional search finds exact words. Semantic search finds similar meanings.

### Traditional Search
```
Query: "return policy"
Finds: Documents containing "return policy"
Misses: Documents about "refund procedures" (same meaning, different words)
```

### Semantic Search
```
Query: "return policy"
Finds: 
  - Documents about "return policy"
  - Documents about "refund procedures"
  - Documents about "exchange guidelines"
  - Any related content by meaning
```

## Embeddings

Embeddings convert text into numbers (vectors) that capture meaning.

### What is an Embedding?

A 1536-dimension vector that represents text meaning:

```
"return policy" → [0.023, -0.145, 0.892, ..., 0.034]
"refund rules"  → [0.021, -0.148, 0.885, ..., 0.031]

These vectors are similar because meanings are similar.
```

### Model Used

**text-embedding-3-small** from OpenAI

- 1536 dimensions
- Fast generation
- Low cost ($0.02 per million tokens)

## Vector Similarity

### Cosine Similarity

Measures how similar two vectors are (0 to 1):

```
similarity("return policy", "refund rules") = 0.92 (very similar)
similarity("return policy", "pizza recipe") = 0.15 (not similar)
```

### PostgreSQL pgvector

We use pgvector extension for similarity search:

```sql
SELECT content, 1 - (embedding <=> query_embedding) as similarity
FROM document_chunks
ORDER BY embedding <=> query_embedding
LIMIT 5
```

The `<=>` operator calculates cosine distance.

## Search Process

```
1. User Query: "How do I return an item?"
   ↓
2. Generate Embedding
   Query → OpenAI → [0.023, -0.145, ...]
   ↓
3. Vector Search in Database
   Find chunks with similar embeddings
   ↓
4. Return Top Results
   - "Return Policy: Items can be returned within 30 days..."
   - "Refund Process: To request a refund..."
   - "Exchange Guidelines: If you need to exchange..."
```

## Implementation

### Generate Query Embedding

```typescript
import { openai } from "@/lib/ai/openai-client"

async function generateEmbedding(text: string): Promise<number[]> {
  const response = await openai.embeddings.create({
    model: "text-embedding-3-small",
    input: text
  })
  return response.data[0].embedding
}
```

### Search Similar Content

```typescript
async function semanticSearch(
  query: string,
  limit: number = 5
): Promise<SearchResult[]> {
  const embedding = await generateEmbedding(query)
  
  const { data } = await supabase.rpc('match_documents', {
    query_embedding: embedding,
    match_count: limit,
    match_threshold: 0.7
  })
  
  return data
}
```

## File Locations

```
lib/ai/embeddings.ts - Embedding generation
lib/ai/semantic-search.ts - Search implementation
lib/ai/rag-context.ts - Context building
```

## Search Parameters

| Parameter | Default | Description |
|-----------|---------|-------------|
| match_count | 5 | Number of results to return |
| match_threshold | 0.7 | Minimum similarity score |

## Content Chunking

Documents are split into smaller chunks for better search:

```
Original Document (2000 words)
      ↓
Chunks (200-300 words each)
      ↓
Each chunk gets its own embedding
```

### Why Chunk?

- More precise matching
- Better context extraction
- Smaller context windows
- Improved relevance

## Metadata

Each chunk stores metadata for filtering:

```typescript
interface ChunkMetadata {
  document_id: string
  section_name: string
  page_number: number
  category: string
  keywords: string[]
}
```

## Testing

```
tests/unit/semantic-search.test.ts
```

Tests:
- Embedding generation
- Similarity scoring
- Search result ranking
- Threshold filtering
