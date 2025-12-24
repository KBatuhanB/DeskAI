# Chart Components API Reference

## Overview

The dashboard includes three chart components built with Recharts library, providing interactive and responsive data visualization.

## TrendChart

A line or area chart for displaying time-series data.

### Import

```tsx
import { TrendChart } from "@/components/dashboard/charts"
```

### Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `title` | `string` | **required** | Chart title displayed in header |
| `description` | `string` | - | Optional subtitle/description |
| `data` | `TimeSeriesDataPoint[]` | **required** | Array of data points |
| `dataKey` | `string` | `"value"` | Key for the Y-axis value |
| `xAxisKey` | `string` | `"date"` | Key for the X-axis value |
| `color` | `string` | `CHART_COLORS.primary` | Line/area fill color |
| `height` | `number` | `300` | Chart height in pixels |
| `showGrid` | `boolean` | `true` | Show grid lines |
| `chartType` | `"line" \| "area"` | `"area"` | Chart visualization type |
| `isLoading` | `boolean` | `false` | Show loading skeleton |
| `emptyMessage` | `string` | `"No data available"` | Message when data is empty |

### Data Format

```typescript
interface TimeSeriesDataPoint {
  date: string      // ISO date string or formatted date
  value: number     // Numeric value
  label?: string    // Optional display label
}
```

### Example

```tsx
<TrendChart
  title="Daily Ticket Volume"
  description="Last 7 days"
  data={[
    { date: "2024-01-01", value: 45 },
    { date: "2024-01-02", value: 52 },
    { date: "2024-01-03", value: 38 },
  ]}
  chartType="area"
  height={250}
/>
```

---

## DistributionChart

A pie or donut chart for displaying categorical distributions.

### Import

```tsx
import { DistributionChart } from "@/components/dashboard/charts"
```

### Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `title` | `string` | **required** | Chart title displayed in header |
| `description` | `string` | - | Optional subtitle/description |
| `data` | `CategoryDataPoint[]` | **required** | Array of category data |
| `height` | `number` | `300` | Chart height in pixels |
| `innerRadius` | `number` | `60` | Donut hole size (0 for pie) |
| `outerRadius` | `number` | `80` | Chart outer radius |
| `showLegend` | `boolean` | `true` | Display legend below chart |
| `showLabel` | `boolean` | `true` | Show labels on segments |
| `isLoading` | `boolean` | `false` | Show loading skeleton |
| `emptyMessage` | `string` | `"No data available"` | Message when data is empty |

### Data Format

```typescript
interface CategoryDataPoint {
  name: string        // Category name
  value: number       // Numeric value
  color?: string      // Optional custom color
  percentage?: number // Pre-calculated percentage
}
```

### Example

```tsx
<DistributionChart
  title="Sentiment Distribution"
  description="Customer feedback breakdown"
  data={[
    { name: "Satisfied", value: 45, color: "#22c55e" },
    { name: "Neutral", value: 30, color: "#3b82f6" },
    { name: "Angry", value: 25, color: "#ef4444" },
  ]}
  innerRadius={50}
  outerRadius={90}
  height={300}
/>
```

### Customization

#### Pie Chart (no hole)
```tsx
<DistributionChart data={data} innerRadius={0} />
```

#### Donut with Legend
```tsx
<DistributionChart data={data} showLegend={true} showLabel={false} />
```

---

## BarChart

A bar chart for comparing categorical data.

### Import

```tsx
import { BarChart } from "@/components/dashboard/charts"
```

### Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `title` | `string` | **required** | Chart title displayed in header |
| `description` | `string` | - | Optional subtitle/description |
| `data` | `CategoryDataPoint[]` | **required** | Array of category data |
| `dataKey` | `string` | `"value"` | Key for the bar value |
| `xAxisKey` | `string` | `"name"` | Key for the X-axis category |
| `color` | `string` | `CHART_COLORS.primary` | Default bar color |
| `height` | `number` | `300` | Chart height in pixels |
| `layout` | `"horizontal" \| "vertical"` | `"vertical"` | Bar orientation |
| `showGrid` | `boolean` | `true` | Show grid lines |
| `useIndividualColors` | `boolean` | `false` | Use per-item colors from data |
| `isLoading` | `boolean` | `false` | Show loading skeleton |
| `emptyMessage` | `string` | `"No data available"` | Message when data is empty |

### Data Format

```typescript
interface CategoryDataPoint {
  name: string        // Category name
  value: number       // Numeric value
  color?: string      // Color (used if useIndividualColors=true)
}
```

### Example

```tsx
<BarChart
  title="Priority Distribution"
  description="Tickets by priority level"
  data={[
    { name: "Urgent", value: 12, color: "#dc2626" },
    { name: "High", value: 28, color: "#ea580c" },
    { name: "Normal", value: 45, color: "#2563eb" },
    { name: "Low", value: 15, color: "#6b7280" },
  ]}
  useIndividualColors={true}
  height={250}
/>
```

### Horizontal Layout

```tsx
<BarChart
  data={data}
  layout="horizontal"
  height={400}
/>
```

---

## Color Constants

Pre-defined color palettes for consistent styling:

```typescript
import {
  CHART_COLORS,
  SENTIMENT_COLORS,
  PRIORITY_COLORS,
  STATUS_COLORS,
} from "@/types/dashboard"

// Chart palette
CHART_COLORS.primary   // #2563eb (blue)
CHART_COLORS.secondary // #8b5cf6 (purple)
CHART_COLORS.success   // #22c55e (green)
CHART_COLORS.warning   // #f59e0b (amber)
CHART_COLORS.danger    // #ef4444 (red)
CHART_COLORS.info      // #06b6d4 (cyan)

// Sentiment colors
SENTIMENT_COLORS.angry      // #ef4444
SENTIMENT_COLORS.neutral    // #3b82f6
SENTIMENT_COLORS.satisfied  // #22c55e
SENTIMENT_COLORS.potential  // #f59e0b

// Priority colors
PRIORITY_COLORS.urgent // #dc2626
PRIORITY_COLORS.high   // #ea580c
PRIORITY_COLORS.normal // #2563eb
PRIORITY_COLORS.low    // #6b7280

// Status colors
STATUS_COLORS.open        // #eab308
STATUS_COLORS.in_progress // #3b82f6
STATUS_COLORS.closed      // #22c55e
```

---

## Common Patterns

### Loading State

All chart components accept an `isLoading` prop that displays a skeleton:

```tsx
<TrendChart
  title="Loading..."
  data={[]}
  isLoading={true}
/>
```

### Empty State

When data is empty, charts display a centered message:

```tsx
<DistributionChart
  title="No Data"
  data={[]}
  emptyMessage="No sentiment data available yet"
/>
```

### Responsive Design

Charts automatically resize based on container width. For best results, wrap in a responsive container:

```tsx
<div className="w-full lg:w-1/2">
  <TrendChart data={data} />
</div>
```

### Combining Charts

Use CSS Grid for dashboard layouts:

```tsx
<div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
  <div className="lg:col-span-2">
    <TrendChart data={trendData} />
  </div>
  <DistributionChart data={sentimentData} />
</div>
```

---

## Styling

Charts are wrapped in a Card component with consistent styling:

- **Border**: `border` class
- **Background**: `bg-card`
- **Rounded corners**: `rounded-lg`
- **Padding**: `p-4` (content area)

### Custom Styling

Override card styles with className:

```tsx
<TrendChart
  data={data}
  className="shadow-lg border-primary"
/>
```

---

## Accessibility

All charts include:

- `aria-label` on interactive elements
- Keyboard-accessible tooltips
- High-contrast color options
- Screen reader support via Recharts AccessibilityManager

### Best Practices

1. Always provide meaningful `title` and `description`
2. Use consistent color schemes for related data
3. Avoid more than 7 categories in pie/bar charts
4. Include data labels for important values
