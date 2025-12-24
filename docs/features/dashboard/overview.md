# Dashboard Feature Documentation

## Overview

The Dashboard provides a comprehensive view of support ticket metrics, trends, and recent activity. It features real-time statistics, interactive charts, filtering capabilities, and data export functionality.

## Features

### 1. Statistics Cards

Five key metric cards displayed at the top of the dashboard:

| Card | Description | Icon |
|------|-------------|------|
| **Total Tickets** | All-time ticket count | Inbox |
| **Open Tickets** | Tickets awaiting response | Clock |
| **Urgent** | Tickets requiring immediate attention | AlertTriangle |
| **AI Resolved** | Tickets resolved using AI suggestions | Zap |
| **Resolved Today** | Tickets completed today | CheckCircle2 |

**Component:** `StatsCard`
**Location:** `components/dashboard/StatsCard.tsx`

### 2. Charts

Three types of charts visualize different aspects of the data:

#### Trend Chart (Line/Area)
- Shows daily ticket volume over the last 7 days
- Supports both line and area visualization
- Responsive and interactive with tooltips

**Component:** `TrendChart`
**Location:** `components/dashboard/charts/TrendChart.tsx`

#### Distribution Chart (Pie/Donut)
- Displays sentiment distribution
- Shows percentage breakdown
- Color-coded by sentiment type

**Component:** `DistributionChart`
**Location:** `components/dashboard/charts/DistributionChart.tsx`

#### Bar Chart
- Shows priority and status distributions
- Individual colors per category
- Horizontal or vertical orientation

**Component:** `BarChart`
**Location:** `components/dashboard/charts/BarChart.tsx`

### 3. Filtering & Search

The FilterBar component provides comprehensive filtering:

| Filter | Type | Description |
|--------|------|-------------|
| **Search** | Text | Full-text search in subject and message |
| **Date Range** | Date Picker | Start and end date selection |
| **Date Presets** | Quick Select | Today, Yesterday, Last 7/30/90 days |
| **Status** | Multi-select | Open, In Progress, Closed |
| **Sentiment** | Multi-select | Angry, Neutral, Satisfied, Potential |
| **Priority** | Multi-select | Urgent, High, Normal, Low |

**Component:** `FilterBar`
**Location:** `components/dashboard/FilterBar.tsx`

**Hook:** `useDashboardFilters`
**Location:** `hooks/useDashboardFilters.ts`

### 4. Export Functionality

Export dashboard data in multiple formats:

#### CSV Export
- Tickets list with all fields
- Proper escaping for special characters
- CSV injection prevention

#### PDF Export
- Formatted document with title and timestamp
- Tickets table with columns
- Professional styling

**Component:** `ExportButton`
**Location:** `components/dashboard/ExportButton.tsx`

**Service:** `export-service`
**Location:** `lib/services/export-service.ts`

## File Structure

```
components/dashboard/
├── index.ts                    # Re-exports all dashboard components
├── StatsCard.tsx              # Statistics card component
├── SentimentOverview.tsx      # Sentiment breakdown component
├── RecentTickets.tsx          # Recent tickets list
├── FilterBar.tsx              # Filter controls
├── ExportButton.tsx           # Export dropdown
└── charts/
    ├── index.ts               # Chart exports
    ├── TrendChart.tsx         # Line/area chart
    ├── DistributionChart.tsx  # Pie/donut chart
    └── BarChart.tsx           # Bar chart

hooks/
├── useDashboardStats.ts       # Dashboard statistics hook
├── useDashboardFilters.ts     # Filter state management
└── useTickets.ts              # Tickets data hook

lib/services/
└── export-service.ts          # CSV/PDF export utilities

types/
└── dashboard.ts               # Dashboard type definitions
```

## Usage

### Basic Dashboard Page

```tsx
import {
  StatsCard,
  SentimentOverview,
  RecentTickets,
  FilterBar,
  ExportButton,
  TrendChart,
  DistributionChart,
  BarChart,
} from "@/components/dashboard"
import { useDashboardStats } from "@/hooks/useDashboardStats"
import { useDashboardFilters } from "@/hooks/useDashboardFilters"

export default function Dashboard() {
  const { stats, loading } = useDashboardStats()
  const { filters, setFilter, resetFilters } = useDashboardFilters()

  return (
    <div>
      <FilterBar
        filters={filters}
        onFilterChange={setFilter}
        onReset={resetFilters}
      />
      
      <TrendChart
        title="Daily Trend"
        data={stats?.daily_trend || []}
        isLoading={loading}
      />
    </div>
  )
}
```

### Using the Export Service

```tsx
import { exportToCSV, exportToPDF } from "@/lib/services/export-service"

// Export as CSV
const result = await exportToCSV(
  data,
  columns,
  { filename: "tickets", title: "Support Tickets" }
)

// Export as PDF
const result = await exportToPDF(
  data,
  columns,
  { filename: "report", title: "Dashboard Report" }
)
```

### Filter State Management

```tsx
import { useDashboardFilters, applyFiltersToTickets } from "@/hooks/useDashboardFilters"

const {
  filters,
  setFilter,
  resetFilters,
  setDatePreset,
  hasActiveFilters,
  activeFilterCount,
} = useDashboardFilters()

// Apply filters to tickets
const filteredTickets = applyFiltersToTickets(allTickets, filters)

// Set individual filter
setFilter('status', ['open', 'in_progress'])

// Set date preset
setDatePreset('last7days')

// Reset all filters
resetFilters()
```

## Security Considerations

### CSV Export Security
- **CSV Injection Prevention**: Values starting with `=`, `+`, `-`, `@` are escaped with a leading single quote
- **Max Record Limit**: Exports are limited to 10,000 records to prevent memory issues
- **Input Sanitization**: All values are properly escaped

### PDF Export Security
- **HTML Escaping**: All values are escaped to prevent XSS
- **Filename Sanitization**: Special characters removed from filenames

### Filter Security
- **Input Sanitization**: Search queries are sanitized using the `sanitize` utility
- **Type Validation**: All filter values are validated against expected types
- **URL Parameter Safety**: Filters are safely encoded when persisted to URL

## Type Definitions

```typescript
// Filter types
interface DashboardFilters {
  search: string
  dateRange: DateRange
  status: TicketStatus[]
  sentiment: SentimentType[]
  priority: PriorityLevel[]
}

// Chart data types
interface TimeSeriesDataPoint {
  date: string
  value: number
  label?: string
}

interface CategoryDataPoint {
  name: string
  value: number
  color?: string
  percentage?: number
}

// Export types
interface ExportConfig {
  filename: string
  title?: string
  subtitle?: string
  dateFormat?: string
  includeTimestamp?: boolean
  maxRecords?: number
}
```

## Color Schemes

### Sentiment Colors
| Sentiment | Color | Hex |
|-----------|-------|-----|
| Angry | Red | `#ef4444` |
| Neutral | Blue | `#3b82f6` |
| Satisfied | Green | `#22c55e` |
| Potential | Amber | `#f59e0b` |

### Priority Colors
| Priority | Color | Hex |
|----------|-------|-----|
| Urgent | Red | `#dc2626` |
| High | Orange | `#ea580c` |
| Normal | Blue | `#2563eb` |
| Low | Gray | `#6b7280` |

### Status Colors
| Status | Color | Hex |
|--------|-------|-----|
| Open | Yellow | `#eab308` |
| In Progress | Blue | `#3b82f6` |
| Closed | Green | `#22c55e` |

## Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| `recharts` | ^2.x | Chart rendering |
| `date-fns` | ^3.x | Date manipulation |
| `jspdf` | ^2.x | PDF generation |
| `jspdf-autotable` | ^3.x | PDF tables |
| `@radix-ui/react-popover` | ^1.x | Popover component |

## Performance Considerations

1. **Memoization**: All chart data is memoized using `useMemo` to prevent unnecessary recalculations
2. **Debounced Search**: Search input is debounced (300ms) to prevent excessive API calls
3. **Lazy Loading**: Charts only render when visible in viewport
4. **Pagination**: Large datasets are paginated server-side

## Accessibility

- All charts include proper ARIA labels
- Filter controls have accessible labels
- Export buttons have clear action descriptions
- Color schemes meet WCAG contrast requirements
- Keyboard navigation support for all interactive elements

## Future Improvements

- [ ] Real-time chart updates via WebSocket
- [ ] Custom date range presets
- [ ] Advanced chart customization
- [ ] Excel export format
- [ ] Chart drill-down functionality
- [ ] Dashboard layout customization
