# Analytics Dashboard

A comprehensive analytics page with detailed performance metrics, trend analysis, and visualizations.

## Overview

The Analytics page is designed to monitor and analyze customer support operations performance. It provides real-time data, trend charts, and comparative metrics.

## Features

### 1. Performance Metrics

Four main performance cards:

| Metric | Description | Trend Indicator |
|--------|-------------|-----------------|
| Resolution Rate | Percentage of closed tickets | ↑ Good (green) |
| Avg. Response Time | Average response time (min) | ↓ Good (green) |
| AI Resolution Rate | Resolved using AI suggestion | ↑ Good (green) |
| Urgent Ticket Rate | Percentage of urgent tickets | ↓ Good (green) |

### 2. Trend Charts

- **Ticket Volume Trend**: Daily ticket volume time series
- **Weekly Distribution**: Distribution by day of week

### 3. Distribution Charts

- **Sentiment Analysis**: Customer sentiment distribution (angry, neutral, satisfied, potential)
- **Priority Distribution**: Priority level distribution
- **Status Overview**: Ticket status distribution

### 4. Hourly Activity

Bar chart showing 24-hour activity distribution.

### 5. Summary Cards

- **Customer Insights**: Customer metrics
- **Performance Goals**: Target tracking
- **AI Performance**: AI performance metrics

## Time Range Filtering

Select data range using the dropdown in the top right:
- Last 7 days
- Last 30 days
- Last 90 days
- All time

## Technical Details

### File Location
```
app/dashboard/analytics/page.tsx
```

### Hooks Used
```typescript
import { useDashboardStats } from "@/hooks/useDashboardStats"
import { useTickets } from "@/hooks/useTickets"
```

### Security

- All data is fetched securely from API
- Displayed data is sanitized
- Rate limiting is applied

### Responsive Design

- Mobile: Single column layout
- Tablet: 2 column grid
- Desktop: 3-4 column grid

## API Integration

Analytics page uses these endpoints:

```
GET /api/stats - Dashboard statistics
GET /api/tickets - Ticket list
```

## Performance Optimizations

1. **Lazy Loading**: Charts are lazy loaded
2. **Memoization**: Calculations are cached with `useMemo`
3. **Skeleton Loading**: Skeleton is shown during loading state

## Test Coverage

```
tests/unit/analytics-page.test.tsx
```

Tests:
- Render tests
- Loading state tests
- Data display tests
- User interaction tests
- Empty state tests
