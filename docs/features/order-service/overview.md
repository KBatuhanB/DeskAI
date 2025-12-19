# Order Service Overview

This page explains how we look up order information from the database.

## What It Does

The order service finds order details when a customer mentions an order ID.

## Why We Need It

When a customer says "Where is my order ORD-12345?", we need to:
1. Find that specific order in our database
2. Get its current status
3. See if there are any problems
4. Give this info to AI for the response

## How It Works

### Step 1: Order ID Extraction

First, we find order IDs in the customer's message.

**Example:**
```typescript
Message: "My order ORD-12345 is late!"

Entity Extractor finds: "ORD-12345"
```

### Step 2: Database Query

Then we query Supabase orders table.

**Query:**
```sql
SELECT * FROM orders 
WHERE order_id = 'ORD-12345'
```

### Step 3: Data Mapping

Convert database row to our OrderData format.

**Database row:**
```
order_id: "ORD-12345"
status: "IN_TRANSIT"
is_delayed: true
delay_days: 5
```

**Mapped to:**
```typescript
{
  orderId: "ORD-12345",
  status: "IN_TRANSIT",
  statusSummary: {
    isProblematic: true,
    problemSeverity: "MEDIUM"
  },
  delayInfo: {
    isDelayed: true,
    delayDays: 5,
    reason: "Weather conditions"
  }
}
```

### Step 4: Problem Analysis

System automatically detects issues.

**Rules:**
- Status = LOST → Problem severity: CRITICAL
- Delayed 7+ days → Problem severity: HIGH
- Delayed 3-6 days → Problem severity: MEDIUM
- Delayed 1-2 days → Problem severity: LOW
- On time → Problem severity: NONE

## Main Function

**File:** `lib/ai/order-service.ts`

**Function:** `lookupOrder(orderId)`

**Input:**
```typescript
orderId: string  // e.g., "ORD-12345"
```

**Output:**
```typescript
{
  found: boolean,
  order?: OrderData,
  source: 'DATABASE' | 'NOT_FOUND',
  lookupTimeMs: number
}
```

## Real Database Connection

### Before (Mock Data)
```typescript
// Had 400+ lines of hardcoded orders
const MOCK_ORDERS = {
  "ORD-12345": { status: "IN_TRANSIT", ... },
  "ORD-67890": { status: "DELIVERED", ... },
  // ... 100 more orders
}
```

### After (Supabase)
```typescript
// Real database query
const { data } = await supabase
  .from('orders')
  .select('*')
  .eq('order_id', orderId)
  .single()
```

## Benefits of Real Database

1. **Always Current** - Data is real-time
2. **No Maintenance** - Don't need to update mock data
3. **Unlimited Orders** - Can handle any number
4. **Accurate** - No fake or outdated info

## Database Schema

**Table:** `orders`

**Key Columns:**
- `order_id` (TEXT) - Primary key, e.g., "ORD-12345"
- `tracking_number` (TEXT) - Carrier tracking code
- `status` (TEXT) - IN_TRANSIT, DELIVERED, DELAYED, LOST
- `customer_name` (TEXT)
- `customer_email` (TEXT)
- `order_date` (DATE)
- `estimated_delivery` (DATE)
- `actual_delivery` (DATE)
- `is_delayed` (BOOLEAN)
- `delay_days` (INTEGER)
- `delay_reason` (TEXT)

## Error Handling

### Order Not Found
```typescript
const result = await lookupOrder("ORD-99999")

// Returns:
{
  found: false,
  source: 'NOT_FOUND',
  lookupTimeMs: 45
}

// AI knows to ask for correct order number
```

### Database Error
```typescript
try {
  const result = await lookupOrder("ORD-12345")
} catch (error) {
  console.error('Database error:', error)
  // Fall back to generic response
}
```

### Invalid Order ID Format
```typescript
// Order IDs are normalized before query
lookupOrder("ord-12345") → "ORD-12345"
lookupOrder("ORD 12345") → "ORD-12345"
lookupOrder("12345") → "ORD-12345"
```

## Performance

**Typical lookup time:** 50-100ms

**Breakdown:**
- Database query: ~40ms
- Data mapping: ~5ms
- Problem analysis: ~5ms

## Integration with RAG

Order data flows into RAG context:

```
1. Extract order ID from message
   ↓
2. Look up order in database
   ↓
3. Add order data to RAG context
   ↓
4. Include in AI prompt
   ↓
5. AI uses real order info in response
```

## Testing

**Test script:** `scripts/test-order-lookup.ts`

**Run with:**
```bash
npm run test:order
```

**Tests:**
- Order found scenario
- Order not found scenario
- Database connection
- Performance timing

## Priority Override

Order status affects ticket priority:

| Status | Delay | Auto Priority |
|--------|-------|---------------|
| LOST | Any | URGENT |
| DELAYED | 7+ days | URGENT |
| DELAYED | 3-6 days | HIGH |
| DELAYED | 1-2 days | NORMAL |
| IN_TRANSIT | On time | NORMAL |
| DELIVERED | Any | LOW |

**Why important:**
Even if customer is polite, a lost package gets urgent priority.

## Future Enhancements

1. **Caching** - Cache frequent order lookups
2. **Batch Queries** - Look up multiple orders at once
3. **Tracking API** - Get real-time carrier updates
4. **History** - Show order status changes over time
5. **Predictions** - Predict delivery delays

## Next Steps

- See [Supabase Integration](./supabase-integration.md) for database setup
- Check [RAG Pipeline](../ai-integration/rag-pipeline.md) for context building
- Learn about [Entity Extraction](../ai-integration/rag-pipeline.md#entity-extraction)
