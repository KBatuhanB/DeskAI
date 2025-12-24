# Vector Store

The vector store saves document embeddings for fast similarity search.

## What is a Vector Store?

A database optimized for storing and searching vectors (numerical arrays).

## Our Setup

We use **Supabase** with **pgvector** extension.

### Why Supabase + pgvector?

- PostgreSQL is reliable and well-supported
- pgvector adds vector operations
- No separate vector database needed
- Same database for all data

## Database Schema

### document_chunks Table

```sql
CREATE TABLE document_chunks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id TEXT NOT NULL,
  content TEXT NOT NULL,
  embedding VECTOR(1536),
  metadata JSONB,
  page_number INTEGER,
  section_name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Index for Fast Search

```sql
CREATE INDEX ON document_chunks 
USING ivfflat (embedding vector_cosine_ops)
WITH (lists = 100);
```

## Vector Operations

### Store Embedding

```typescript
async function storeChunk(
  documentId: string,
  content: string,
  embedding: number[],
  metadata: object
) {
  await supabase.from('document_chunks').insert({
    document_id: documentId,
    content: content,
    embedding: embedding,
    metadata: metadata
  })
}
```

### Search by Similarity

```typescript
async function searchSimilar(
  queryEmbedding: number[],
  limit: number = 5
) {
  const { data } = await supabase.rpc('match_documents', {
    query_embedding: queryEmbedding,
    match_count: limit
  })
  return data
}
```

## Supabase Function

The search uses a custom PostgreSQL function:

```sql
CREATE OR REPLACE FUNCTION match_documents(
  query_embedding VECTOR(1536),
  match_count INT DEFAULT 5,
  match_threshold FLOAT DEFAULT 0.7
)
RETURNS TABLE (
  id UUID,
  content TEXT,
  metadata JSONB,
  similarity FLOAT
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    dc.id,
    dc.content,
    dc.metadata,
    1 - (dc.embedding <=> query_embedding) AS similarity
  FROM document_chunks dc
  WHERE 1 - (dc.embedding <=> query_embedding) > match_threshold
  ORDER BY dc.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;
```

## Document Ingestion

### Process

```
1. Load Document (PDF, TXT, etc.)
   ↓
2. Split into Chunks (300-500 words)
   ↓
3. Generate Embedding for Each Chunk
   ↓
4. Store in Vector Store
```

### Chunking Strategy

```typescript
function chunkDocument(text: string): string[] {
  const chunkSize = 500  // words
  const overlap = 50     // overlapping words
  
  // Split by sentences first
  const sentences = text.split(/[.!?]+/)
  
  // Group sentences into chunks
  const chunks = []
  let currentChunk = []
  let wordCount = 0
  
  for (const sentence of sentences) {
    const words = sentence.split(/\s+/).length
    if (wordCount + words > chunkSize) {
      chunks.push(currentChunk.join(' '))
      currentChunk = currentChunk.slice(-overlap)
      wordCount = overlap
    }
    currentChunk.push(sentence)
    wordCount += words
  }
  
  return chunks
}
```

## File Locations

```
lib/ai/vector-store.ts - Vector operations
lib/ai/document-loader.ts - Document processing
scripts/ingest-documents.ts - Batch ingestion
```

## Metadata Structure

Each chunk stores context metadata:

```typescript
interface ChunkMetadata {
  // Source information
  source_file: string
  document_type: 'policy' | 'guide' | 'faq'
  
  // Content information
  category: string
  keywords: string[]
  
  // Position information
  page_number: number
  section_name: string
  chunk_index: number
}
```

## Performance

### Index Types

pgvector supports multiple index types:

| Index | Best For | Trade-off |
|-------|----------|-----------|
| ivfflat | Medium datasets | Good speed, good accuracy |
| hnsw | Large datasets | Better accuracy, more memory |

We use **ivfflat** for our current scale.

### Optimization Tips

1. **Batch inserts** - Insert multiple chunks at once
2. **Regular VACUUM** - Keep index efficient
3. **Appropriate lists** - Match to dataset size

## Testing

```
tests/unit/vector-store.test.ts
```

Tests:
- Chunk storage
- Embedding retrieval
- Similarity search
- Metadata filtering
