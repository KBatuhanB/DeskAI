# Types Documentation

This document explains TypeScript type definitions.

---

## Type Definitions (`types/`)

### `ticket.ts`
- **What It Does:** Defines all ticket-related types
- **How It Works:** Interface and type definitions
- **Why Created:** For type-safe usage of ticket data

**Contents:**
```typescript
// Main Ticket type
interface Ticket {
  id: string;
  subject: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  category: TicketCategory;
  sentiment?: TicketSentiment;
  customer_email: string;
  created_at: string;
  updated_at: string;
  ai_analysis?: AIAnalysis;
}

// Status enum
type TicketStatus = 'open' | 'in_progress' | 'resolved' | 'closed';

// Priority enum
type TicketPriority = 'low' | 'medium' | 'high' | 'urgent';

// Category enum
type TicketCategory = 'shipping' | 'returns' | 'billing' | 'product' | 'other';

// Sentiment enum
type TicketSentiment = 'positive' | 'neutral' | 'negative';
```

---

### `dashboard.ts`
- **What It Does:** Defines dashboard data types
- **How It Works:** Stats, chart data, and filter types
- **Why Created:** For type-safe dashboard components

**Contents:**
```typescript
// Dashboard statistics
interface DashboardStats {
  totalTickets: number;
  openTickets: number;
  closedTickets: number;
  avgResponseTime: number;
  sentimentBreakdown: SentimentBreakdown;
  categoryBreakdown: CategoryBreakdown[];
  trendData: TrendDataPoint[];
}

// Filter options
interface DashboardFilters {
  dateRange?: { from: Date; to: Date };
  status?: TicketStatus;
  category?: TicketCategory;
  sentiment?: TicketSentiment;
}

// Trend chart data
interface TrendDataPoint {
  date: string;
  count: number;
}
```

---

### `api.ts`
- **What It Does:** Defines API request/response types
- **How It Works:** Generic response wrappers
- **Why Created:** For API consistency and type safety

**Contents:**
```typescript
// Standard API response
interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

// Paginated response
interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Error response
interface ApiError {
  success: false;
  error: string;
  code?: string;
}
```

---

### `database.ts`
- **What It Does:** Defines database schema types
- **How It Works:** Compatible with Supabase generated types
- **Why Created:** For type-safe database operations

**Contents:**
```typescript
// Database row types
interface DatabaseTicket {
  id: string;
  subject: string;
  description: string;
  status: string;
  priority: string;
  category: string;
  sentiment: string | null;
  customer_email: string;
  created_at: string;
  updated_at: string;
  ai_analysis: Json | null;
}

// Insert/Update types
type TicketInsert = Omit<DatabaseTicket, 'id' | 'created_at' | 'updated_at'>;
type TicketUpdate = Partial<TicketInsert>;
```

---

## Config Constants (`config/`)

### `constants.ts`
- **What It Does:** Application-wide constant values
- **How It Works:** Exported constant objects
- **Why Created:** To prevent magic strings/numbers

**Contents:**
```typescript
// Status labels
export const STATUS_LABELS = {
  open: 'Open',
  in_progress: 'In Progress',
  resolved: 'Resolved',
  closed: 'Closed'
};

// Priority colors
export const PRIORITY_COLORS = {
  low: 'green',
  medium: 'yellow',
  high: 'orange',
  urgent: 'red'
};

// Pagination defaults
export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;
```

---

## Type Usage Patterns

### Import Pattern
```typescript
// Recommended import
import type { Ticket, TicketStatus } from '@/types/ticket';

// With runtime values
import { STATUS_LABELS } from '@/config/constants';
```

### Generic Components
```typescript
// Type-safe component props
interface Props<T> {
  data: T[];
  renderItem: (item: T) => React.ReactNode;
}
```

### Zod Integration
```typescript
// Runtime validation with Zod
import { z } from 'zod';

const ticketSchema = z.object({
  subject: z.string().min(1),
  status: z.enum(['open', 'in_progress', 'resolved', 'closed']),
});

type Ticket = z.infer<typeof ticketSchema>;
```

---

## File Structure

```
types/
├── api.ts        # API response types
├── dashboard.ts  # Dashboard data types
├── database.ts   # Database schema types
└── ticket.ts     # Ticket entity types

config/
└── constants.ts  # Application constants
```

---

## Type Safety Benefits

1. **Compile-time Error Detection:** Incorrect property usage caught at compile time
2. **IDE Autocomplete:** Faster development with IntelliSense
3. **Refactoring Safety:** Type changes visible across all usage locations
4. **Documentation:** Types are self-documenting

---

## Related Documentation
- [API Routes](./api-routes.md) - Where API types are used
- [Database Queries](./lib-files.md#database-libdb) - Database types
