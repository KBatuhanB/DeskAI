# Supabase Integration

How we connect to and use Supabase for order data.

## Overview

Supabase provides our PostgreSQL database where order information is stored.

## Connection Setup

### Environment Variables

```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

### Client Initialization

```typescript
// lib/supabase/client.ts
import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)
```

## Orders Table

### Schema

```sql
CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id TEXT UNIQUE NOT NULL,
  tracking_number TEXT,
  status TEXT NOT NULL,
  customer_name TEXT,
  customer_email TEXT,
  order_date TIMESTAMPTZ,
  estimated_delivery TIMESTAMPTZ,
  actual_delivery TIMESTAMPTZ,
  is_delayed BOOLEAN DEFAULT FALSE,
  delay_days INTEGER DEFAULT 0,
  delay_reason TEXT,
  last_location TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Status Values

| Status | Description |
|--------|-------------|
| PENDING | Order placed, not shipped |
| IN_TRANSIT | Order on the way |
| OUT_FOR_DELIVERY | With delivery driver |
| DELIVERED | Successfully delivered |
| DELAYED | Behind schedule |
| LOST | Cannot locate package |

## Query Functions

### Get Order by ID

```typescript
// lib/db/queries.ts
export async function getOrderByOrderId(orderId: string) {
  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .eq('order_id', orderId)
    .single()
  
  if (error) throw error
  return data
}
```

### Get Orders by Customer Email

```typescript
export async function getOrdersByEmail(email: string) {
  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .eq('customer_email', email)
    .order('order_date', { ascending: false })
  
  if (error) throw error
  return data
}
```

### Get Delayed Orders

```typescript
export async function getDelayedOrders() {
  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .eq('is_delayed', true)
    .order('delay_days', { ascending: false })
  
  if (error) throw error
  return data
}
```

## Integration with Order Service

The order service uses Supabase queries:

```typescript
// lib/ai/order-service.ts
import { getOrderByOrderId } from '@/lib/db/queries'

export async function lookupOrder(orderId: string): Promise<OrderLookupResult> {
  try {
    const order = await getOrderByOrderId(orderId)
    
    if (!order) {
      return {
        found: false,
        source: 'NOT_FOUND'
      }
    }
    
    return {
      found: true,
      order: mapToOrderData(order),
      source: 'DATABASE'
    }
  } catch (error) {
    console.error('Order lookup failed:', error)
    throw error
  }
}
```

## Data Mapping

Convert database rows to application types:

```typescript
function mapToOrderData(row: DatabaseOrder): OrderData {
  return {
    orderId: row.order_id,
    trackingNumber: row.tracking_number,
    status: row.status,
    customerName: row.customer_name,
    customerEmail: row.customer_email,
    orderDate: new Date(row.order_date),
    estimatedDelivery: row.estimated_delivery 
      ? new Date(row.estimated_delivery) 
      : null,
    actualDelivery: row.actual_delivery 
      ? new Date(row.actual_delivery) 
      : null,
    delayInfo: {
      isDelayed: row.is_delayed,
      delayDays: row.delay_days,
      reason: row.delay_reason
    },
    lastLocation: row.last_location
  }
}
```

## Real-time Subscriptions (Optional)

Subscribe to order updates:

```typescript
const subscription = supabase
  .channel('order-updates')
  .on(
    'postgres_changes',
    {
      event: 'UPDATE',
      schema: 'public',
      table: 'orders',
      filter: `order_id=eq.${orderId}`
    },
    (payload) => {
      console.log('Order updated:', payload.new)
    }
  )
  .subscribe()
```

## Error Handling

```typescript
import { PostgrestError } from '@supabase/supabase-js'

async function safeQuery<T>(
  queryFn: () => Promise<{ data: T; error: PostgrestError | null }>
): Promise<T | null> {
  try {
    const { data, error } = await queryFn()
    
    if (error) {
      console.error('Supabase error:', error.message)
      return null
    }
    
    return data
  } catch (err) {
    console.error('Query failed:', err)
    return null
  }
}
```

## File Locations

```
lib/supabase/client.ts - Supabase client
lib/db/queries.ts - Database queries
lib/ai/order-service.ts - Order lookup service
```

## Testing

For tests, we mock Supabase:

```typescript
// tests/mocks/supabase.ts
export const mockSupabase = {
  from: vi.fn(() => ({
    select: vi.fn(() => ({
      eq: vi.fn(() => ({
        single: vi.fn(() => ({
          data: mockOrderData,
          error: null
        }))
      }))
    }))
  }))
}
```

## Security

- Use service role key only on server
- Never expose keys to client
- Row Level Security (RLS) for production
- Input validation before queries
