# Intent Routing

Intent routing decides which data sources to use based on the customer's question.

## How It Works

The system analyzes the customer message and picks the best approach:

```
Customer Message
      ↓
Intent Detection
      ↓
Route to Data Sources
      ├── Structured (Database)
      ├── Semantic (Vector Search)
      └── Hybrid (Both)
```

## Intent Types

| Intent | Description | Data Source |
|--------|-------------|-------------|
| TRACKING_LOOKUP | Order/tracking queries | Database |
| POLICY_INQUIRY | Policy questions | Knowledge Base |
| PRICING_INQUIRY | Pricing questions | Knowledge Base |
| ZONE_INQUIRY | Delivery area questions | Knowledge Base |
| COMPLAINT | Customer complaints | Hybrid |
| GENERAL_SUPPORT | General help requests | Hybrid |

## Detection Methods

### Pattern Matching

Uses keywords and patterns to identify intent:

```typescript
// Order tracking patterns
const trackingPatterns = [
  /order/i,
  /ORD-\d+/,
  /tracking/i,
  /where is my/i,
  /delivery status/i
]

// Policy patterns
const policyPatterns = [
  /return policy/i,
  /refund/i,
  /exchange/i,
  /cancel/i
]
```

### Entity Extraction

Extracts relevant entities from the message:

- **Order IDs**: `ORD-12345`
- **Tracking Numbers**: `TRK-98765`
- **Email Addresses**: Customer identifiers
- **Phone Numbers**: Alternative contact

## Routing Logic

```typescript
function routeIntent(message: string): RouteResult {
  const entities = extractEntities(message)
  const intent = detectIntent(message)
  
  // Has order ID → Database lookup
  if (entities.orderIds.length > 0) {
    return {
      type: 'STRUCTURED',
      source: 'DATABASE',
      query: entities.orderIds
    }
  }
  
  // Policy question → Semantic search
  if (isPolicyQuestion(message)) {
    return {
      type: 'SEMANTIC',
      source: 'KNOWLEDGE_BASE',
      query: message
    }
  }
  
  // Complex question → Both sources
  return {
    type: 'HYBRID',
    sources: ['DATABASE', 'KNOWLEDGE_BASE']
  }
}
```

## Route Priorities

When multiple intents are detected:

1. **Order lookup** takes priority if order ID present
2. **Policy inquiry** if asking about rules/policies
3. **Semantic search** for general knowledge questions
4. **Fallback** to AI without RAG context

## File Location

```
lib/ai/intent-router.ts
```

## Integration with RAG

Intent routing feeds into the RAG pipeline:

```
Intent Detection
      ↓
Data Retrieval
      ↓
Context Building
      ↓
AI Generation
```

## Examples

### Example 1: Order Query
```
Message: "Where is my order ORD-12345?"

Intent: TRACKING_LOOKUP
Route: STRUCTURED
Action: SELECT * FROM orders WHERE order_id = 'ORD-12345'
```

### Example 2: Policy Question
```
Message: "What is your return policy?"

Intent: POLICY_INQUIRY
Route: SEMANTIC
Action: Vector search for "return policy" in knowledge base
```

### Example 3: Mixed Query
```
Message: "My order ORD-12345 is damaged. Can I get a refund?"

Intent: COMPLAINT + POLICY_INQUIRY
Route: HYBRID
Actions:
  1. Lookup order ORD-12345 in database
  2. Search for refund/damage policies
  3. Combine both contexts for AI
```

## Testing

```
tests/unit/intent-router.test.ts
```

Tests:
- Intent detection accuracy
- Entity extraction
- Route selection logic
- Edge cases handling
