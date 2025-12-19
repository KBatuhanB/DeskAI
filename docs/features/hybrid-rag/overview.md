# Hybrid RAG Overview

Hybrid RAG combines two different types of data retrieval: **Structured Search** and **Semantic Search**.

## Why "Hybrid"?

Not all questions are the same. Some need database lookups, others need knowledge base search.

### Example 1: Factual Question
```
Customer: "Where is my order ORD-12345?"
```

**Best answer source:** Database (orders table)  
**Method:** SQL query by order_id  
**Why:** Need exact, real-time order status

### Example 2: Knowledge Question
```
Customer: "What is your return policy?"
```

**Best answer source:** Knowledge base (policies document)  
**Method:** Vector similarity search  
**Why:** Need general company policy information

### Example 3: Mixed Question
```
Customer: "My order ORD-12345 is late. Can I return it?"
```

**Best answer source:** BOTH  
- Database for order status
- Knowledge base for return policy

**Method:** Hybrid approach  
**Why:** Question has both factual and knowledge components

## Two Search Types

### 1. Structured Search

**What it does:** Looks up exact data from databases

**When to use:**
- Order status queries
- Tracking number lookups
- Customer account info
- Delivery dates

**How it works:**
- Extract order ID with regex
- Query SQL database
- Return exact match

**Example:**
```sql
SELECT * FROM orders WHERE order_id = 'ORD-12345'
```

### 2. Semantic Search

**What it does:** Finds similar content using AI embeddings

**When to use:**
- Policy questions
- Pricing inquiries
- Zone information
- Procedure questions

**How it works:**
- Convert question to vector embedding
- Compare with document embeddings
- Return most similar chunks

**Example:**
```typescript
const embedding = await generateEmbedding("return policy")
const results = await vectorSearch(embedding, { match_count: 5 })
```

## Intent Routing

The system automatically decides which search type to use.

### Intent Types

| Intent | Search Type | Example |
|--------|-------------|---------|
| TRACKING_LOOKUP | Structured | "Where is my order?" |
| POLICY_INQUIRY | Semantic | "What is your return policy?" |
| PRICING_INQUIRY | Semantic | "How much does express shipping cost?" |
| ZONE_INQUIRY | Semantic | "Do you deliver to Istanbul?" |
| COMPLAINT | Hybrid | "My late order is defective" |
| GENERAL_SUPPORT | Hybrid | "Need help with delivery" |

### How Routing Works

```
1. Analyze customer message
   ↓
2. Look for patterns:
   - Order IDs → Structured
   - Policy keywords → Semantic
   - Both → Hybrid
   ↓
3. Route to appropriate search
   ↓
4. Combine results
   ↓
5. Give to AI
```

## System Components

### Files in `lib/ai/vector/`

1. **types.ts** - TypeScript interfaces
2. **embeddings.ts** - Generate vectors from text
3. **hybrid-router.ts** - Decide which search to use
4. **semantic-search.ts** - Orchestrate vector search
5. **vector-store.ts** - Supabase pgvector operations
6. **brand-masking.ts** - Replace FedEx → Nova Logistics

## Vector Embeddings

### What Are Embeddings?

Embeddings convert text into numbers (vectors) that capture meaning.

**Example:**
```
"return policy" → [0.23, -0.45, 0.67, ..., 0.12]  (1536 numbers)
"refund process" → [0.24, -0.43, 0.65, ..., 0.11] (1536 numbers)
```

Similar meanings = similar vectors

### Similarity Search

Find documents with similar meaning:

```
Query: "How do I return an item?"
Embedding: [0.23, -0.45, ...]

Compare with database:
Doc 1: "Return Policy" → Similarity: 0.92 ✓
Doc 2: "Shipping Rates" → Similarity: 0.31 ✗
Doc 3: "Refund Process" → Similarity: 0.88 ✓
```

Return top matches (Doc 1, Doc 3)

## Vector Store (Supabase pgvector)

### Database Table: document_chunks

Stores text chunks with embeddings:

| Column | Type | Purpose |
|--------|------|---------|
| id | UUID | Unique identifier |
| content | TEXT | Actual text content |
| embedding | vector(1536) | AI-generated vector |
| metadata | JSONB | Keywords, category, etc. |
| document_id | TEXT | Parent document |
| page_number | INTEGER | Source page |

### Vector Index

Uses HNSW (Hierarchical Navigable Small World) algorithm for fast similarity search.

**Performance:**
- Search 1000 chunks: ~200ms
- Accuracy: ~95%
- Scale: Can handle millions of chunks

## Hybrid Pipeline Flow

Complete workflow when handling a ticket:

```
1. Customer message arrives
   "My order ORD-12345 is late. What's your return policy?"
   ↓

2. Intent Analysis
   Detects: Order ID + Policy question
   Decision: Use HYBRID approach
   ↓

3. Structured Path (Parallel)
   Extract: ORD-12345
   Query: orders table
   Result: Order is DELAYED, 5 days late
   ↓

4. Semantic Path (Parallel)
   Embed: "return policy"
   Search: document_chunks table
   Result: Return policy text from knowledge base
   ↓

5. Combine Results
   {
     orderData: { status: "DELAYED", delayDays: 5 },
     policyData: { text: "30-day return policy..." }
   }
   ↓

6. Build RAG Context
   Inject both data sources into prompt
   ↓

7. AI Generation
   "I see your order ORD-12345 is delayed by 5 days.
    You can return it within 30 days of delivery per our policy..."
```

## Brand Masking

Documents from FedEx are converted to Nova Logistics brand.

### Why?

We use FedEx Service Guide for policies but need to present as Nova Logistics.

### How It Works

**Before:**
```
"FedEx Express shipping to Zone 1-3 costs $8.99"
```

**After:**
```
"Nova Logistics Express shipping to Zone 1-3 costs $8.99"
```

**Patterns replaced:** 150+ FedEx mentions

## Benefits of Hybrid RAG

1. **Accurate Facts** - Database queries are 100% accurate
2. **Rich Knowledge** - Semantic search finds relevant policies
3. **Smart Routing** - Uses right source for each question
4. **Cost Efficient** - Only searches what's needed
5. **Scalable** - Can add more data sources easily

## Limitations

1. **Setup Complexity** - Requires vector database
2. **Embedding Cost** - Must generate embeddings for all documents
3. **Storage** - Vectors take space (~6KB per chunk)
4. **Latency** - Vector search adds ~200ms

## Future Enhancements

1. **More Data Sources** - Add tracking API, weather data
2. **Smarter Routing** - ML model for intent classification
3. **Caching** - Cache frequent queries
4. **Reranking** - Improve search result quality
5. **Metadata Filters** - Search within specific categories

## Next Steps

- Learn about [Intent Routing](./intent-routing.md)
- Explore [Semantic Search](./semantic-search.md)
- Check [Vector Store](./vector-store.md) details
- See [Order Service](../order-service/overview.md) for structured search
