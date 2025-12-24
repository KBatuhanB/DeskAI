# Hooks Documentation

This document explains custom React hooks.

---

## Custom Hooks (`hooks/`)

### `useAIReply.ts`
- **What It Does:** AI reply generation hook
- **How It Works:**
  - Takes ticket context
  - Makes POST request to `/api/ai/stream` endpoint
  - Processes streaming response
  - Manages loading, error, streaming text states
- **Used In:** Ticket detail page for generating AI responses
- **Why Created:** To separate AI reply logic from components, make it reusable

**Example Usage:**
```tsx
const { generateReply, streamingText, isLoading, error } = useAIReply();

const handleGenerate = () => {
  generateReply(ticket, previousMessages);
};
```

---

### `useDashboardFilters.ts`
- **What It Does:** Dashboard filtering state management
- **How It Works:**
  - Manages date range, status, category, sentiment filters
  - Updates URL params on filter changes
  - Provides debounced search
- **Used In:** Dashboard and Analytics pages
- **Why Created:** To centrally manage filter logic, provide URL sync

**Example Usage:**
```tsx
const { 
  filters, 
  setFilter, 
  clearFilters, 
  isFiltered 
} = useDashboardFilters();

// Apply filter
setFilter('status', 'open');
setFilter('dateRange', { from: startDate, to: endDate });
```

---

### `useDashboardStats.ts`
- **What It Does:** Fetches dashboard statistics data
- **How It Works:**
  - Fetches data from `/api/stats` endpoint
  - Re-fetches based on filters
  - Applies SWR or React Query-like caching pattern
  - Manages loading and error states
- **Used In:** Dashboard page, Analytics page
- **Why Created:** To abstract stats fetching logic, provide caching

**Return Values:**
```tsx
{
  stats: {
    totalTickets: number;
    openTickets: number;
    closedTickets: number;
    avgResponseTime: number;
    sentimentBreakdown: { positive, neutral, negative };
    categoryBreakdown: { category: count }[];
    trendData: { date, count }[];
  };
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
}
```

---

### `useTickets.ts`
- **What It Does:** Ticket list and CRUD operations hook
- **How It Works:**
  - Fetches ticket list from `/api/tickets` endpoint
  - Supports pagination, filtering, sorting
  - Performs create, update, delete operations
  - Applies optimistic updates
- **Used In:** Tickets page, Ticket detail
- **Why Created:** To centralize ticket data management

**Example Usage:**
```tsx
const { 
  tickets, 
  isLoading, 
  error,
  pagination,
  updateTicket,
  deleteTicket,
  refetch 
} = useTickets(filters);

// Update ticket
await updateTicket(ticketId, { status: 'closed' });
```

---

## Hook Patterns

### State Management
All hooks follow this pattern:
- Loading state (`isLoading`)
- Error state (`error`)
- Data state
- Mutation/Action functions
- Refetch/Refresh function

### Error Handling
```tsx
// Error handling in hooks
try {
  const response = await fetch(url);
  if (!response.ok) throw new Error('Request failed');
  setData(await response.json());
} catch (err) {
  setError(err instanceof Error ? err : new Error('Unknown error'));
} finally {
  setIsLoading(false);
}
```

### Cleanup
```tsx
// Request cancellation with AbortController
useEffect(() => {
  const controller = new AbortController();
  
  fetchData(controller.signal);
  
  return () => controller.abort();
}, [deps]);
```

---

## File Structure

```
hooks/
├── useAIReply.ts         # AI reply streaming
├── useDashboardFilters.ts # Dashboard filter state
├── useDashboardStats.ts   # Dashboard statistics fetch
└── useTickets.ts          # Ticket list & CRUD
```

---

## Dependencies

| Hook | API Endpoint | Related Components |
|------|--------------|-------------------|
| `useAIReply` | `/api/ai/stream` | Ticket detail page |
| `useDashboardFilters` | (URL params) | FilterBar, Dashboard |
| `useDashboardStats` | `/api/stats` | StatsCard, Charts |
| `useTickets` | `/api/tickets` | TicketTable, TicketFilters |

---

## Related Documentation
- [API Routes](./api-routes.md)
- [Components](./components.md)
- [App Files](./app-files.md)
