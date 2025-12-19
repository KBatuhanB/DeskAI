# AI Integration Overview

This page explains how artificial intelligence is used in DeskAI.

## What AI Does

DeskAI uses OpenAI's GPT models for three main tasks:

1. **Sentiment Analysis** - Is the customer happy or angry?
2. **Priority Detection** - How urgent is this ticket?
3. **Reply Generation** - What should we tell the customer?

## Why We Use AI

### Traditional Approach Problems
- Support agents read tickets manually
- Hard to tell which tickets need immediate attention
- Writing responses takes time
- Quality varies between agents

### AI Solution Benefits
- Instant analysis of every ticket
- Consistent quality
- Agents save 70% of their time
- Never misses urgent issues

## Models We Use

### GPT-4o-mini
**Used for:** Sentiment, priority, replies

**Why this model:**
- 10x cheaper than GPT-4
- Fast responses (1-2 seconds)
- Good enough for our needs
- $0.15 per 1 million input tokens

**Cost per ticket:** ~$0.00025 (¼ of a cent)

### text-embedding-3-small
**Used for:** Vector embeddings for semantic search

**Why this model:**
- Converts text to 1536-dimension vectors
- $0.02 per 1 million tokens
- Good similarity matching
- Small enough to store efficiently

## Key Features

### 1. Streaming Responses
AI replies appear word-by-word, not all at once.

**How it works:**
```
User clicks "Generate Reply"
  ↓
AI starts generating
  ↓
Words stream to UI as they're generated
  ↓
User sees response building in real-time
```

**Why streaming:**
- Feels faster to users
- Shows progress
- Can stop generation if needed
- Better user experience

### 2. Cost Tracking
We track every API call and its cost.

**What we track:**
- Input tokens used
- Output tokens used
- Total cost in dollars
- Model used
- Timestamp

**Why track:**
- Know exactly how much we spend
- Find expensive operations
- Optimize prompts
- Budget planning

### 3. Rate Limiting
We limit how many AI requests run at once.

**Why limit:**
- Prevent hitting OpenAI rate limits
- Save money (fewer concurrent calls)
- Prevent accidental overuse
- More predictable costs

**Current limit:** 5 concurrent requests

### 4. Error Handling
AI can fail - we handle it gracefully.

**Error types:**
- Rate limit exceeded
- Network timeout
- Invalid API key
- Model unavailable

**How we handle:**
- Retry with exponential backoff
- Show user-friendly error message
- Fall back to simpler model if needed
- Log error for debugging

## AI Workflow

### Complete Flow
```
1. Ticket arrives
   ↓
2. Sentiment Analysis
   - Is customer angry?
   - Confidence score
   ↓
3. Priority Detection
   - Extract order ID
   - Look up order status
   - Calculate priority based on data
   ↓
4. Store Analysis
   - Save to database
   - Show on dashboard
   ↓
5. Agent Reviews
   - Sees AI analysis
   - Clicks "Generate Reply"
   ↓
6. Reply Generation
   - Build context with real data
   - Call GPT-4o-mini
   - Stream response
   ↓
7. Agent Sends
   - Reviews AI reply
   - Edits if needed
   - Sends to customer
```

## Prompt Engineering

We carefully design prompts to get good results.

### Principles We Follow

1. **Be specific** - Tell AI exactly what we want
2. **Use examples** - Show AI the format we need
3. **Set constraints** - Limit response length, tone
4. **Inject data** - Give AI real facts to use
5. **Test variations** - Try different prompts, pick best

### Prompt Structure
```
System Instructions
  ↓
Data Context (RAG)
  ↓
User Input
  ↓
Output Format
```

**Example:**
```
You are a helpful support agent for Nova Logistics.

VERIFIED ORDER DATA:
Order: ORD-12345
Status: IN_TRANSIT
Location: Ankara

Customer Message:
"Where is my order?"

Write a friendly response using the order data above.
Keep it under 100 words.
```

## Cost Optimization

We've reduced AI costs by 90% through smart optimizations.

### What We Did

1. **Use smaller model**
   - Changed from GPT-4 to GPT-4o-mini
   - Savings: 10x reduction

2. **Shorter prompts**
   - Removed unnecessary instructions
   - Savings: 60% fewer input tokens

3. **Limit output**
   - Set max_tokens to reasonable amount
   - Savings: 50% fewer output tokens

4. **Batch operations**
   - Process multiple tickets together
   - Savings: Fewer API calls

5. **Cache responses**
   - Reuse similar analyses
   - Savings: Skip redundant calls

### Cost Breakdown

**Before optimization:**
- $2.50 per 1000 tickets

**After optimization:**
- $0.25 per 1000 tickets

**Savings:** 90% reduction

## RAG (Retrieval-Augmented Generation)

This is our secret weapon for accurate AI responses.

**What is RAG?**
Instead of just asking AI to make up an answer, we:
1. Extract order IDs from ticket
2. Look up real order data
3. Give that data to AI
4. AI uses facts, not imagination

**Why RAG?**
- AI can't make up fake order numbers
- Responses are factually correct
- No hallucinations
- Customers get real information

**Example:**

**Without RAG:**
```
Customer: "Where is order ORD-12345?"
AI: "Your order is on the way! It should arrive soon."
(Generic, no real info)
```

**With RAG:**
```
Customer: "Where is order ORD-12345?"
System: [Looks up ORD-12345 in database]
System: [Finds: IN_TRANSIT, Ankara, ETA Dec 20]
AI: "Your order ORD-12345 is currently in Ankara 
     distribution center and will arrive on December 20."
(Specific, uses real data)
```

## Hybrid RAG

We use TWO types of data sources.

### Structured Search
For factual data from databases:
- Order status
- Tracking numbers
- Customer info
- Delivery dates

**Method:** SQL queries

### Semantic Search
For policy and knowledge:
- Return policies
- Shipping zones
- Pricing information
- Procedures

**Method:** Vector similarity search

### Why Both?

Some questions need facts (order status), others need knowledge (return policy). Hybrid RAG uses the right source for each question.

## Security

### API Key Protection
- Stored in `.env.local`
- Never sent to browser
- Only accessible on server

### Data Privacy
- Customer data stays in our database
- OpenAI doesn't train on our data
- We use OpenAI's zero-retention API

### Content Filtering
- OpenAI moderates responses
- We validate outputs
- Reject inappropriate content

## Monitoring

### What We Monitor
- API usage (calls per hour)
- Token consumption
- Error rates
- Response times
- Cost per ticket

### Alerts (Future)
- Daily cost exceeds budget
- Error rate above 5%
- Average response time > 3s
- Rate limit warnings

## Next Steps

- Learn about [RAG Pipeline](./rag-pipeline.md) in detail
- Understand [Prompt Engineering](./prompt-engineering.md)
- Explore [Hybrid RAG System](../hybrid-rag/overview.md)
