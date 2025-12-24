# Dashboard Components

Specialized components for the dashboard page.

## StatsCard

Displays a single metric with icon and trend.

### File Location
```
components/dashboard/StatsCard.tsx
```

### Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| title | string | required | Metric name |
| value | number | required | Current value |
| icon | LucideIcon | required | Icon component |
| trend | number | - | Percentage change |
| description | string | - | Additional info |
| isLoading | boolean | false | Show skeleton |

### Usage

```tsx
<StatsCard
  title="Total Tickets"
  value={328}
  icon={Inbox}
  trend={12.5}
  description="vs. last month"
/>
```

### Trend Display

- Positive trend: Green arrow up
- Negative trend: Red arrow down
- No trend: No indicator

---

## SentimentOverview

Shows sentiment distribution breakdown.

### File Location
```
components/dashboard/SentimentOverview.tsx
```

### Props

| Prop | Type | Description |
|------|------|-------------|
| data | SentimentData | Distribution data |
| isLoading | boolean | Loading state |

### Data Format

```typescript
interface SentimentData {
  ANGRY: number
  NEUTRAL: number
  SATISFIED: number
  POTENTIAL_CHURN: number
}
```

### Colors

| Sentiment | Color |
|-----------|-------|
| ANGRY | Red |
| NEUTRAL | Gray |
| SATISFIED | Green |
| POTENTIAL_CHURN | Orange |

---

## RecentTickets

List of most recent tickets.

### File Location
```
components/dashboard/RecentTickets.tsx
```

### Props

| Prop | Type | Description |
|------|------|-------------|
| tickets | Ticket[] | Ticket array |
| limit | number | Max items to show |
| isLoading | boolean | Loading state |

### Features

- Customer name and email
- Message preview (truncated)
- Status badge
- Time ago display
- Click to view details

---

## FilterBar

Comprehensive filter controls.

### File Location
```
components/dashboard/FilterBar.tsx
```

### Filter Types

| Filter | Component | Options |
|--------|-----------|---------|
| Search | Input | Free text |
| Date Range | DatePicker | Start/End dates |
| Status | Multi-select | Open, In Progress, Closed |
| Sentiment | Multi-select | Angry, Neutral, etc. |
| Priority | Multi-select | Urgent, High, Normal, Low |

### Usage

```tsx
<FilterBar
  filters={filters}
  onFilterChange={setFilters}
  onReset={resetFilters}
/>
```

---

## ExportButton

Dropdown for exporting data.

### File Location
```
components/dashboard/ExportButton.tsx
```

### Export Options

| Format | Description |
|--------|-------------|
| CSV | Comma-separated values |
| PDF | Formatted document |

### Props

| Prop | Type | Description |
|------|------|-------------|
| data | Ticket[] | Data to export |
| disabled | boolean | Disable button |

---

## Charts

### TrendChart

Line/Area chart for time series data.

**File:** `components/dashboard/charts/TrendChart.tsx`

```tsx
<TrendChart
  title="Daily Volume"
  data={volumeData}
  chartType="area"
/>
```

### DistributionChart

Pie/Donut chart for categorical data.

**File:** `components/dashboard/charts/DistributionChart.tsx`

```tsx
<DistributionChart
  title="Sentiment"
  data={sentimentData}
  innerRadius={60}
/>
```

### BarChart

Bar chart for comparisons.

**File:** `components/dashboard/charts/BarChart.tsx`

```tsx
<BarChart
  title="Priority"
  data={priorityData}
  orientation="vertical"
/>
```

---

## Dashboard Grid Layout

Components are arranged in a responsive grid:

```tsx
<div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
  <StatsCard ... />
  <StatsCard ... />
  <StatsCard ... />
  <StatsCard ... />
</div>

<div className="grid gap-6 md:grid-cols-2">
  <TrendChart ... />
  <DistributionChart ... />
</div>

<RecentTickets ... />
```

### Responsive Breakpoints

| Breakpoint | Columns |
|------------|---------|
| Mobile | 1 |
| md (768px) | 2 |
| lg (1024px) | 4 (stats), 2 (charts) |

---

## Loading States

All dashboard components support skeleton loading:

```tsx
<StatsCard isLoading={true} />
```

This shows animated placeholder content while data loads.

---

## Component Index

```typescript
// components/dashboard/index.ts
export { StatsCard } from './StatsCard'
export { SentimentOverview } from './SentimentOverview'
export { RecentTickets } from './RecentTickets'
export { FilterBar } from './FilterBar'
export { ExportButton } from './ExportButton'
export * from './charts'
```

---

## Testing

```
tests/unit/dashboard-components.test.tsx
```

Tests:
- Render with various props
- Loading states
- Click handlers
- Data formatting
- Accessibility
