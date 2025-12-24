# Filter System API Reference

## Overview

The filter system provides comprehensive filtering capabilities for the dashboard, including search, date range, status, sentiment, and priority filters with URL persistence and input sanitization.

## Import

```typescript
import {
  useDashboardFilters,
  applyFiltersToTickets,
} from "@/hooks/useDashboardFilters"

import type {
  DashboardFilters,
  DateRange,
  DateRangePreset,
} from "@/types/dashboard"
```

---

## useDashboardFilters Hook

Main hook for managing filter state.

### Signature

```typescript
function useDashboardFilters(): {
  filters: DashboardFilters
  setFilter: <K extends keyof DashboardFilters>(key: K, value: DashboardFilters[K]) => void
  resetFilters: () => void
  setDatePreset: (preset: DateRangePreset) => void
  hasActiveFilters: boolean
  activeFilterCount: number
}
```

### Return Values

| Property | Type | Description |
|----------|------|-------------|
| `filters` | `DashboardFilters` | Current filter state |
| `setFilter` | `function` | Set individual filter value |
| `resetFilters` | `function` | Reset all filters to defaults |
| `setDatePreset` | `function` | Apply a date range preset |
| `hasActiveFilters` | `boolean` | Whether any filters are active |
| `activeFilterCount` | `number` | Count of active filters |

### Example

```tsx
function FilterExample() {
  const {
    filters,
    setFilter,
    resetFilters,
    setDatePreset,
    hasActiveFilters,
    activeFilterCount,
  } = useDashboardFilters()

  return (
    <div>
      <input
        value={filters.search}
        onChange={(e) => setFilter("search", e.target.value)}
        placeholder="Search..."
      />
      
      <button onClick={() => setDatePreset("last7days")}>
        Last 7 Days
      </button>
      
      <select
        value={filters.status[0] || ""}
        onChange={(e) => setFilter("status", [e.target.value as TicketStatus])}
      >
        <option value="">All Status</option>
        <option value="open">Open</option>
        <option value="in_progress">In Progress</option>
        <option value="closed">Closed</option>
      </select>
      
      {hasActiveFilters && (
        <button onClick={resetFilters}>
          Clear ({activeFilterCount})
        </button>
      )}
    </div>
  )
}
```

---

## applyFiltersToTickets

Utility function to filter a ticket array based on current filters.

### Signature

```typescript
function applyFiltersToTickets(
  tickets: Ticket[],
  filters: DashboardFilters
): Ticket[]
```

### Filter Logic

| Filter | Logic |
|--------|-------|
| `search` | Case-insensitive match in subject OR message |
| `dateRange.start` | Ticket created_at >= start date |
| `dateRange.end` | Ticket created_at <= end date |
| `status` | Ticket status in selected values |
| `sentiment` | Ticket ai_sentiment in selected values |
| `priority` | Ticket ai_priority in selected values |

### Example

```typescript
const filteredTickets = applyFiltersToTickets(allTickets, {
  search: "urgent",
  dateRange: { start: new Date("2024-01-01"), end: new Date() },
  status: ["open", "in_progress"],
  sentiment: ["angry"],
  priority: ["urgent", "high"],
})
```

---

## Type Definitions

### DashboardFilters

```typescript
interface DashboardFilters {
  /** Text search query (sanitized) */
  search: string
  
  /** Date range filter */
  dateRange: DateRange
  
  /** Selected ticket statuses */
  status: TicketStatus[]
  
  /** Selected sentiment types */
  sentiment: SentimentType[]
  
  /** Selected priority levels */
  priority: PriorityLevel[]
}
```

### DateRange

```typescript
interface DateRange {
  start: Date | null
  end: Date | null
}
```

### DateRangePreset

```typescript
type DateRangePreset = 
  | "today"
  | "yesterday"
  | "last7days"
  | "last30days"
  | "last90days"
  | "thisMonth"
  | "lastMonth"
  | "custom"
```

### Default Filter Values

```typescript
const DEFAULT_FILTERS: DashboardFilters = {
  search: "",
  dateRange: { start: null, end: null },
  status: [],
  sentiment: [],
  priority: [],
}
```

---

## Date Presets

Built-in date range presets:

| Preset | Description |
|--------|-------------|
| `today` | Current day (00:00 to 23:59) |
| `yesterday` | Previous day |
| `last7days` | Last 7 days including today |
| `last30days` | Last 30 days including today |
| `last90days` | Last 90 days including today |
| `thisMonth` | Current calendar month |
| `lastMonth` | Previous calendar month |
| `custom` | Manual date selection |

### Preset Implementation

```typescript
const getDateRangeFromPreset = (preset: DateRangePreset): DateRange => {
  const now = new Date()
  
  switch (preset) {
    case "today":
      return { start: startOfDay(now), end: endOfDay(now) }
    case "yesterday":
      const yesterday = subDays(now, 1)
      return { start: startOfDay(yesterday), end: endOfDay(yesterday) }
    case "last7days":
      return { start: subDays(now, 6), end: endOfDay(now) }
    case "last30days":
      return { start: subDays(now, 29), end: endOfDay(now) }
    case "last90days":
      return { start: subDays(now, 89), end: endOfDay(now) }
    case "thisMonth":
      return { start: startOfMonth(now), end: endOfMonth(now) }
    case "lastMonth":
      const lastMonth = subMonths(now, 1)
      return { start: startOfMonth(lastMonth), end: endOfMonth(lastMonth) }
    default:
      return { start: null, end: null }
  }
}
```

---

## FilterBar Component

Pre-built UI component for dashboard filtering.

### Import

```tsx
import { FilterBar } from "@/components/dashboard/FilterBar"
```

### Props

| Prop | Type | Description |
|------|------|-------------|
| `filters` | `DashboardFilters` | Current filter state |
| `onFilterChange` | `(key, value) => void` | Filter change handler |
| `onDatePreset` | `(preset) => void` | Date preset handler |
| `onReset` | `() => void` | Reset handler |
| `activeFilterCount` | `number` | Number of active filters |
| `hasActiveFilters` | `boolean` | Whether filters are active |

### Example

```tsx
<FilterBar
  filters={filters}
  onFilterChange={setFilter}
  onDatePreset={setDatePreset}
  onReset={resetFilters}
  activeFilterCount={activeFilterCount}
  hasActiveFilters={hasActiveFilters}
/>
```

---

## Security Features

### Input Sanitization

Search queries are sanitized using the `sanitize` utility:

```typescript
// The hook automatically sanitizes search input
setFilter("search", userInput)

// Internally:
const sanitizedSearch = sanitize.string(value)
```

### Protected Characters

The sanitizer removes or escapes:
- HTML tags
- Script injections
- SQL injection patterns
- XSS vectors

### URL Parameter Safety

When filters are persisted to URL:
- Values are URL-encoded
- Array values are serialized safely
- Dates are stored as ISO strings

---

## Performance Considerations

### Debounced Search

Search input is debounced to prevent excessive filtering:

```typescript
// 300ms debounce on search
const debouncedSearch = useMemo(
  () => debounce((value: string) => {
    setFilter("search", value)
  }, 300),
  [setFilter]
)
```

### Memoized Filtering

Use `useMemo` for filtered results:

```typescript
const filteredTickets = useMemo(
  () => applyFiltersToTickets(allTickets, filters),
  [allTickets, filters]
)
```

### Lazy Evaluation

Filters are only applied when data changes:

```typescript
// Only recalculate when dependencies change
useEffect(() => {
  if (tickets.length > 0) {
    setFilteredTickets(applyFiltersToTickets(tickets, filters))
  }
}, [tickets, filters])
```

---

## URL Persistence

Filters can be persisted to URL for sharing and bookmarking.

### Implementation

```typescript
// Write to URL
const params = new URLSearchParams()
if (filters.search) params.set("q", filters.search)
if (filters.status.length) params.set("status", filters.status.join(","))
window.history.replaceState({}, "", `?${params.toString()}`)

// Read from URL
const params = new URLSearchParams(window.location.search)
const search = params.get("q") || ""
const status = params.get("status")?.split(",") || []
```

---

## Best Practices

### 1. Reset Filters on Navigation

```tsx
useEffect(() => {
  return () => resetFilters()
}, [])
```

### 2. Show Active Filter Count

```tsx
<Button variant={hasActiveFilters ? "secondary" : "ghost"}>
  Filters {activeFilterCount > 0 && `(${activeFilterCount})`}
</Button>
```

### 3. Persist Important Filters

```tsx
// Save to localStorage for user preference
useEffect(() => {
  localStorage.setItem("dashboardFilters", JSON.stringify(filters))
}, [filters])
```

### 4. Handle Empty States

```tsx
{filteredTickets.length === 0 && hasActiveFilters && (
  <EmptyState
    title="No tickets match your filters"
    action={<Button onClick={resetFilters}>Clear Filters</Button>}
  />
)}
```

### 5. Type-Safe Filter Updates

```tsx
// ✅ Good - Type-safe
setFilter("status", ["open", "in_progress"])

// ❌ Bad - Type error
setFilter("status", ["invalid_status"])
```

---

## Integration Example

Complete filter integration:

```tsx
export function TicketList() {
  const { tickets, loading } = useTickets()
  const {
    filters,
    setFilter,
    resetFilters,
    setDatePreset,
    hasActiveFilters,
    activeFilterCount,
  } = useDashboardFilters()

  const filteredTickets = useMemo(
    () => applyFiltersToTickets(tickets, filters),
    [tickets, filters]
  )

  return (
    <div className="space-y-4">
      <FilterBar
        filters={filters}
        onFilterChange={setFilter}
        onDatePreset={setDatePreset}
        onReset={resetFilters}
        activeFilterCount={activeFilterCount}
        hasActiveFilters={hasActiveFilters}
      />

      {loading ? (
        <LoadingSkeleton />
      ) : filteredTickets.length === 0 ? (
        <EmptyState />
      ) : (
        <TicketTable tickets={filteredTickets} />
      )}

      <div className="text-sm text-muted-foreground">
        Showing {filteredTickets.length} of {tickets.length} tickets
      </div>
    </div>
  )
}
```
