# RAG Pipeline

RAG stands for **Retrieval-Augmented Generation**. It means we fetch real data before asking AI to generate a response.

## The Problem RAG Solves

**Without RAG:**
```
User: "Where is my order ORD-12345?"
AI: "I don't have access to order information. Please check your email."
```

AI doesn't know anything about the order.

**With RAG:**
```
User: "Where is my order ORD-12345?"
[System looks up ORD-12345 in database]
[System finds: IN_TRANSIT, Ankara, arrives Dec 20]
AI: "Your order ORD-12345 is in Ankara and will arrive December 20."
```

AI now has real facts to work with.

## How RAG Pipeline Works

### Step-by-Step Process

```
1. Customer Message Arrives
   "My order ORD-12345 hasn't arrived yet"
   ↓

2. Entity Extraction
   Find patterns in text:
   - Order IDs (ORD-xxxxx)
   - Tracking numbers (TRK-xxxxx)
   - Emails
   - Phone numbers
   
   Result: ["ORD-12345"]
   ↓

3. Data Lookup
   Query database:
   SELECT * FROM orders WHERE order_id = 'ORD-12345'
   
   Result: {
     status: "IN_TRANSIT",
     location: "Ankara Distribution Center",
     estimatedDelivery: "2025-12-20",
     isDelayed: false
   }
   ↓

4. Context Building
   Combine ticket + order data:
   - Customer message
   - Order status
   - Tracking info
   - Problem analysis
   
   Result: Structured RAG context
   ↓

5. Prompt Generation
   Build AI prompt with context:
   
   "You are a support agent.
    
    VERIFIED ORDER DATA:
    Order: ORD-12345
    Status: IN_TRANSIT
    Location: Ankara
    Expected: Dec 20, 2025
    
    Customer says: 'My order hasn't arrived yet'
    
    Write a helpful response using the data above."
   ↓

6. AI Generation
   Send prompt to GPT-4o-mini
   Stream response back
   ↓

7. Display to Agent
   Agent sees:
   - Customer message
   - Order data (highlighted)
   - AI suggested reply
   - Can edit before sending
```

## Files Involved

### 1. entity-extractor.ts
**Purpose:** Find order IDs and other entities in text

**What it does:**
- Uses regex patterns to find ORD-xxxxx
- Extracts tracking numbers, emails, phones
- Returns confidence score for each match

**Example:**
```typescript
const message = "My order ORD-12345 is late"
const result = extractEntities(message)

// Returns:
{
  hasOrderReferences: true,
  primaryOrderId: "ORD-12345",
  entities: [
    { type: 'ORDER_ID', value: 'ORD-12345', confidence: 0.95 }
  ]
}
```

### 2. order-service.ts
**Purpose:** Look up order data from Supabase

**What it does:**
- Takes order ID
- Queries orders table
- Maps database row to OrderData interface
- Calculates problem severity

**Example:**
```typescript
const order = await lookupOrder("ORD-12345")

// Returns:
{
  found: true,
  order: {
    orderId: "ORD-12345",
    status: "IN_TRANSIT",
    statusSummary: {
      isProblematic: false,
      problemSeverity: "NONE"
    },
    ...
  }
}
```

### 3. rag-context.ts
**Purpose:** Build structured context for AI

**What it does:**
- Combines ticket message
- Adds order data if found
- Calculates priority recommendation
- Creates prompt injection string

**Example:**
```typescript
const context = buildRAGContext({
  extractionResult,
  orderData,
  messageText
})

// Returns:
{
  hasSystemData: true,
  priorityRecommendation: {
    level: "high",
    reasoning: "Order delayed 5 days"
  },
  promptInjection: {
    systemDataSection: "...",
    factualContext: "...",
    priorityGuidance: "..."
  }
}
```

### 4. prompts.ts
**Purpose:** Generate AI prompts with RAG context

**What it does:**
- Takes base prompt template
- Injects RAG context
- Adds reply guidelines
- Returns complete prompt

**Example:**
```typescript
const prompt = getReplyGenerationPrompt({
  messageText,
  ragContext
})

// Returns formatted prompt with:
// - System instructions
// - Order data section
// - Customer message
// - Response guidelines
```

### 5. services.ts
**Purpose:** Orchestrate the entire pipeline

**What it does:**
- Calls entity extractor
- Calls order service
- Builds RAG context
- Generates prompt
- Calls OpenAI
- Streams response

**Main function:**
```typescript
async function executeRAGPipeline(message) {
  // 1. Extract entities
  const entities = extractEntities(message)
  
  // 2. Lookup orders
  let orderData = null
  if (entities.hasOrderReferences) {
    orderData = await lookupOrder(entities.primaryOrderId)
  }
  
  // 3. Build context
  const ragContext = buildRAGContext({
    extractionResult: entities,
    orderData,
    messageText: message
  })
  
  // 4. Generate prompt
  const prompt = getReplyGenerationPrompt({
    messageText: message,
    ragContext
  })
  
  // 5. Call AI
  const response = await callOpenAI(prompt)
  
  return response
}
```

## Priority Override Logic

This is critical - RAG affects priority calculation.

### Traditional Approach (Sentiment Only)
```
Customer: "Hi, my order is late, can you help?"
(Polite tone)
  ↓
Sentiment: NEUTRAL
Priority: normal
```

**Problem:** Order might be lost but still gets normal priority because customer was polite.

### RAG Approach (Data-Driven)
```
Customer: "Hi, my order is late, can you help?"
  ↓
Extract: ORD-12345
  ↓
Lookup: order status = LOST
  ↓
Priority Override: URGENT
```

**Result:** Even though customer was polite, system knows order is lost and marks it urgent.

### Override Rules

| Order Status | Delay | Priority |
|--------------|-------|----------|
| LOST | Any | URGENT |
| DELAYED | 7+ days | URGENT |
| DELAYED | 3-6 days | HIGH |
| DELAYED | 1-2 days | NORMAL |
| IN_TRANSIT | Past ETA | NORMAL |
| DELIVERED | Any | LOW |

## RAG Context Structure

The RAG context has several parts:

### 1. System Data Section
Shows agent the facts:
```
═══════════════════════════════
📊 VERIFIED ORDER DATA
═══════════════════════════════
Order ID: ORD-12345
Status: DELAYED (5 days)
Last Location: Ankara
Customer: John Doe
```

### 2. Factual Context
Details for AI to use:
```
The order is currently delayed by 5 days due to weather.
Expected delivery was Dec 15, now estimated Dec 20.
Customer has not been notified of delay yet.
```

### 3. Priority Guidance
Helps AI understand urgency:
```
This is a HIGH priority ticket because:
- Order is significantly delayed
- Customer hasn't been updated
- Delay is beyond control (weather)

Recommend: Apologize, explain delay, offer compensation
```

### 4. Reply Guidelines
Instructions for response:
```
- Use factual order data in response
- Acknowledge the delay
- Explain weather situation
- Provide new estimated date
- Offer sincere apology
- Suggest tracking updates
```

## Benefits of RAG

### 1. Accurate Information
- AI can't make up fake order numbers
- All order details are real
- Delivery dates are actual estimates

### 2. Consistent Responses
- All agents get same data
- Responses follow same pattern
- Quality doesn't vary

### 3. Handles Missing Data
- If order not found, AI knows
- Can ask for correct order number
- Never guesses

### 4. Context-Aware
- Knows if order is problematic
- Adjusts tone for urgent issues
- References specific details

## Common Scenarios

### Scenario 1: Order Found, All Good
```
Input: "Where is my order ORD-12345?"
Lookup: Status = IN_TRANSIT, On time
Context: Order is on schedule
AI: "Your order is on the way and will arrive as scheduled on Dec 20."
```

### Scenario 2: Order Found, Delayed
```
Input: "Where is my order ORD-12345?"
Lookup: Status = DELAYED, 5 days late
Context: Order is significantly delayed
AI: "I apologize - your order is delayed by 5 days due to weather.
     New estimated delivery is Dec 20. We're monitoring it closely."
```

### Scenario 3: Order Not Found
```
Input: "Where is my order ORD-99999?"
Lookup: Order not found in database
Context: No order data available
AI: "I couldn't find order ORD-99999 in our system.
     Could you double-check the order number?"
```

### Scenario 4: No Order Mentioned
```
Input: "What are your shipping rates?"
Extract: No order IDs found
Context: General inquiry, no order data
AI: [Uses semantic search for pricing policy instead]
```

## Performance

### Speed
- Entity extraction: ~5ms
- Order lookup: ~50ms
- Context building: ~10ms
- AI generation: ~2000ms
- **Total: ~2 seconds**

### Accuracy
- Entity extraction: 98% accurate
- Order lookup: 100% (database query)
- Priority override: 95% accurate

## Next Steps

- Learn about [Prompt Engineering](./prompt-engineering.md)
- Explore [Hybrid RAG](../hybrid-rag/overview.md) for advanced features
- Check [Order Service](../order-service/overview.md) for lookup details
