# React Query (TanStack Query)

This document explains how React Query is integrated into DeskAI for efficient data fetching and state management.

## Overview

React Query (TanStack Query) provides:
- **Automatic Caching**: Reduces unnecessary API calls
- **Background Refetching**: Keeps data fresh automatically
- **Optimistic Updates**: Instant UI feedback
- **Loading/Error States**: Built-in state management
- **DevTools**: Debugging tools in development

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    QueryProvider                         │
│  (Wraps entire app with QueryClient)                    │
└─────────────────────┬───────────────────────────────────┘
                      │
         ┌────────────┼────────────┐
         │            │            │
         ▼            ▼            ▼
    ┌─────────┐  ┌─────────┐  ┌─────────┐
    │  Query  │  │  Query  │  │Mutation │
    │  Hook   │  │  Hook   │  │  Hook   │
    └────┬────┘  └────┬────┘  └────┬────┘
         │            │            │
         ▼            ▼            ▼
    ┌─────────────────────────────────────┐
    │         Query Cache                  │
    │  (Shared across components)         │
    └─────────────────────────────────────┘
```

## File Structure

```
lib/
├── providers/
│   └── query-provider.tsx    # Global provider & query keys
└── hooks/
    ├── use-tickets-query.ts  # Ticket data hooks
    └── use-dashboard-query.ts # Dashboard data hooks
```

## Setup

### 1. Provider Configuration

The `QueryProvider` wraps the entire application in `app/layout.tsx`:

```tsx
// app/layout.tsx
import { QueryProvider } from '@/lib/providers/query-provider';

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        <QueryProvider>
          <AuthProvider>
            {children}
          </AuthProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
```

### 2. Default Configuration

```typescript
const queryClientConfig = {
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,      // 5 minutes
      gcTime: 30 * 60 * 1000,        // 30 minutes garbage collection
      retry: 3,                       // Retry failed requests 3 times
      refetchOnWindowFocus: true,    // Refetch when window gains focus
      refetchOnMount: false,         // Don't refetch on mount (SSR)
    },
    mutations: {
      retry: 1,                       // Retry mutations once
    },
  },
};
```

## Query Keys

Query keys are the unique identifiers for cached data. We use a factory pattern for type-safe keys:

```typescript
// lib/providers/query-provider.tsx
export const queryKeys = {
  tickets: {
    all: ['tickets'] as const,
    lists: () => [...queryKeys.tickets.all, 'list'] as const,
    list: (filters) => [...queryKeys.tickets.lists(), filters] as const,
    detail: (id) => [...queryKeys.tickets.all, 'detail', id] as const,
  },
  dashboard: {
    stats: () => ['dashboard', 'stats'] as const,
    trends: (period) => ['dashboard', 'trends', period] as const,
  },
  // ... other keys
};
```

**Why Query Keys Matter:**
- **Cache Identification**: Same key = same cached data
- **Invalidation**: Invalidate specific or groups of queries
- **Hierarchy**: Parent keys invalidate child keys

## Usage Examples

### Basic Query Hook

```tsx
import { useTicketsQuery } from '@/lib/hooks/use-tickets-query';

function TicketList() {
  const { 
    tickets, 
    isLoading, 
    error, 
    refetch 
  } = useTicketsQuery({ status: 'open' });

  if (isLoading) return <Spinner />;
  if (error) return <ErrorMessage error={error} />;

  return (
    <div>
      {tickets.map(ticket => (
        <TicketCard key={ticket.id} ticket={ticket} />
      ))}
      <Button onClick={() => refetch()}>Refresh</Button>
    </div>
  );
}
```

### Mutation with Optimistic Update

```tsx
import { useUpdateTicketMutation } from '@/lib/hooks/use-tickets-query';

function TicketActions({ ticket }) {
  const { updateTicket, isUpdating } = useUpdateTicketMutation();

  const handleClose = async () => {
    try {
      await updateTicket({ 
        id: ticket.id, 
        status: 'closed' 
      });
      // UI updates immediately (optimistic)
      // Cache invalidates automatically
    } catch (error) {
      // UI rolls back automatically
      toast.error('Failed to close ticket');
    }
  };

  return (
    <Button 
      onClick={handleClose} 
      disabled={isUpdating}
    >
      {isUpdating ? <Spinner /> : 'Close Ticket'}
    </Button>
  );
}
```

### Prefetching Data

```tsx
import { useQueryClient } from '@tanstack/react-query';
import { prefetchTicket } from '@/lib/hooks/use-tickets-query';

function TicketListItem({ ticket }) {
  const queryClient = useQueryClient();

  return (
    <Link 
      href={`/tickets/${ticket.id}`}
      onMouseEnter={() => prefetchTicket(queryClient, ticket.id)}
    >
      {ticket.subject}
    </Link>
  );
}
```

## Cache Invalidation

### Manual Invalidation

```typescript
const queryClient = useQueryClient();

// Invalidate all ticket queries
queryClient.invalidateQueries({ queryKey: queryKeys.tickets.all });

// Invalidate specific ticket
queryClient.invalidateQueries({ queryKey: queryKeys.tickets.detail('123') });

// Invalidate all list queries
queryClient.invalidateQueries({ queryKey: queryKeys.tickets.lists() });
```

### Automatic Invalidation (Mutations)

```typescript
useMutation({
  mutationFn: updateTicketAction,
  onSuccess: () => {
    // Automatically invalidate related queries
    queryClient.invalidateQueries({ queryKey: queryKeys.tickets.lists() });
  },
});
```

## Best Practices

### 1. Keep Queries Small
```typescript
// ✅ Good: Specific query
useQuery({ queryKey: ['tickets', 'list', { status: 'open' }] });

// ❌ Bad: Large generic query
useQuery({ queryKey: ['all-data'] });
```

### 2. Use staleTime Wisely
```typescript
// Frequently changing data
staleTime: 30 * 1000  // 30 seconds

// Rarely changing data
staleTime: 60 * 60 * 1000  // 1 hour
```

### 3. Handle Loading and Error States
```typescript
const { data, isLoading, isError, error } = useQuery(...);

if (isLoading) return <Skeleton />;
if (isError) return <Error message={error.message} />;
return <Component data={data} />;
```

### 4. Use Suspense for Cleaner Code (Optional)
```typescript
// With Suspense
const { data } = useSuspenseQuery(...);
return <Component data={data} />; // No loading/error handling needed

// Wrap in Suspense boundary
<Suspense fallback={<Skeleton />}>
  <ErrorBoundary fallback={<Error />}>
    <Component />
  </ErrorBoundary>
</Suspense>
```

## DevTools

In development mode, React Query DevTools are available in the bottom-left corner of the screen.

**Features:**
- View all active queries
- Inspect cache contents
- Manually refetch queries
- Clear cache
- Time travel through query states

## Common Patterns

### Dependent Queries
```typescript
// Wait for user before fetching tickets
const { data: user } = useQuery({ queryKey: ['user'] });
const { data: tickets } = useQuery({
  queryKey: ['tickets', user?.id],
  enabled: !!user, // Only run when user exists
});
```

### Parallel Queries
```typescript
// Fetch multiple data sources simultaneously
const [statsQuery, trendsQuery] = useQueries({
  queries: [
    { queryKey: queryKeys.dashboard.stats() },
    { queryKey: queryKeys.dashboard.trends('30d') },
  ],
});
```

### Infinite Scroll
```typescript
const {
  data,
  fetchNextPage,
  hasNextPage,
  isFetchingNextPage,
} = useInfiniteQuery({
  queryKey: ['tickets', 'infinite'],
  queryFn: ({ pageParam = 1 }) => fetchTickets({ page: pageParam }),
  getNextPageParam: (lastPage) => lastPage.nextPage,
});
```

## Related Documentation

- [Architecture Overview](../architecture/overview.md)
- [Data Flow](../architecture/data-flow.md)
- [Error Handling](./error-handling.md)
