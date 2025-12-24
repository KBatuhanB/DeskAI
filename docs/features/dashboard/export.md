# Export Service API Reference

## Overview

The export service provides secure CSV and PDF export functionality with built-in protection against common vulnerabilities like CSV injection and XSS attacks.

## Import

```typescript
import {
  exportToCSV,
  exportToPDF,
  exportTicketsToCSV,
  exportTicketsToPDF,
  exportDashboardStats,
} from "@/lib/services/export-service"
```

---

## Core Functions

### exportToCSV

Generic function to export any data array to CSV format.

#### Signature

```typescript
async function exportToCSV<T extends Record<string, unknown>>(
  data: T[],
  columns: ExportColumn<T>[],
  config: ExportConfig
): Promise<ExportResult>
```

#### Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `data` | `T[]` | Array of objects to export |
| `columns` | `ExportColumn<T>[]` | Column definitions |
| `config` | `ExportConfig` | Export configuration |

#### Returns

```typescript
interface ExportResult {
  success: boolean
  filename?: string
  recordCount?: number
  error?: string
}
```

#### Example

```typescript
const result = await exportToCSV(
  users,
  [
    { key: "name", header: "Full Name" },
    { key: "email", header: "Email Address" },
    { key: "createdAt", header: "Created", formatter: (d) => formatDate(d) },
  ],
  { filename: "users", title: "User Export" }
)

if (result.success) {
  console.log(`Exported ${result.recordCount} records to ${result.filename}`)
}
```

---

### exportToPDF

Generic function to export any data array to PDF format.

#### Signature

```typescript
async function exportToPDF<T extends Record<string, unknown>>(
  data: T[],
  columns: ExportColumn<T>[],
  config: ExportConfig
): Promise<ExportResult>
```

#### Parameters

Same as `exportToCSV`

#### Example

```typescript
const result = await exportToPDF(
  tickets,
  [
    { key: "id", header: "ID", width: 30 },
    { key: "subject", header: "Subject", width: 100 },
    { key: "status", header: "Status", width: 40 },
  ],
  {
    filename: "tickets-report",
    title: "Support Tickets Report",
    subtitle: "Generated from Dashboard",
    includeTimestamp: true,
  }
)
```

---

## Ticket Export Functions

### exportTicketsToCSV

Pre-configured export for ticket data.

#### Signature

```typescript
async function exportTicketsToCSV(
  tickets: Ticket[],
  config?: Partial<ExportConfig>
): Promise<ExportResult>
```

#### Default Columns

| Column | Header | Notes |
|--------|--------|-------|
| `id` | ID | |
| `subject` | Subject | |
| `status` | Status | Uppercased |
| `ai_sentiment` | Sentiment | Uppercased |
| `ai_priority` | Priority | Uppercased |
| `customer_email` | Customer Email | |
| `created_at` | Created At | Formatted date |

#### Example

```typescript
// Basic usage
const result = await exportTicketsToCSV(tickets)

// With custom config
const result = await exportTicketsToCSV(tickets, {
  filename: "support-tickets-2024",
  maxRecords: 500,
})
```

---

### exportTicketsToPDF

Pre-configured PDF export for ticket data.

#### Signature

```typescript
async function exportTicketsToPDF(
  tickets: Ticket[],
  config?: Partial<ExportConfig>
): Promise<ExportResult>
```

#### Example

```typescript
const result = await exportTicketsToPDF(tickets, {
  title: "January Support Report",
  subtitle: "Q1 2024 Analysis",
})
```

---

### exportDashboardStats

Export dashboard statistics summary to PDF.

#### Signature

```typescript
async function exportDashboardStats(
  stats: Record<string, unknown>,
  config?: Partial<ExportConfig>
): Promise<ExportResult>
```

#### Example

```typescript
const result = await exportDashboardStats({
  total_tickets: 1234,
  open_tickets: 45,
  urgent_tickets: 12,
  ai_resolved: 890,
  closed_today: 23,
})
```

---

## Type Definitions

### ExportConfig

```typescript
interface ExportConfig {
  /** Output filename (without extension) */
  filename: string
  
  /** Document title */
  title?: string
  
  /** Document subtitle */
  subtitle?: string
  
  /** Date format string (date-fns format) */
  dateFormat?: string
  
  /** Include timestamp in filename */
  includeTimestamp?: boolean
  
  /** Maximum records to export (default: 10000) */
  maxRecords?: number
}
```

### ExportColumn

```typescript
interface ExportColumn<T> {
  /** Object key to extract value from */
  key: keyof T
  
  /** Column header text */
  header: string
  
  /** Optional value formatter */
  formatter?: (value: unknown, row: T) => string
  
  /** Column width for PDF (points) */
  width?: number
}
```

### ExportResult

```typescript
interface ExportResult {
  /** Whether export succeeded */
  success: boolean
  
  /** Generated filename */
  filename?: string
  
  /** Number of records exported */
  recordCount?: number
  
  /** Error message if failed */
  error?: string
}
```

---

## Security Features

### CSV Injection Prevention

The service automatically escapes dangerous characters at the start of cell values:

```typescript
// Characters that are escaped with a leading single quote:
// = + - @

// Input: "=SUM(A1:A10)"
// Output: "'=SUM(A1:A10)"
```

### HTML Escaping (PDF)

All values are HTML-escaped before PDF generation:

```typescript
// Input: "<script>alert('xss')</script>"
// Output: "&lt;script&gt;alert('xss')&lt;/script&gt;"
```

### Record Limits

```typescript
// Default maximum: 10,000 records
// Configurable via maxRecords option

exportToCSV(data, columns, { maxRecords: 5000 })
```

### Filename Sanitization

Special characters are removed from filenames:

```typescript
// Input: "Report <2024> / Export"
// Output: "Report_2024__Export"
```

---

## Error Handling

All export functions return a result object with error information:

```typescript
const result = await exportToCSV(data, columns, config)

if (!result.success) {
  console.error("Export failed:", result.error)
  // Show user-friendly error message
  toast({
    title: "Export Failed",
    description: result.error,
    variant: "destructive",
  })
}
```

### Common Errors

| Error | Cause | Solution |
|-------|-------|----------|
| "No data to export" | Empty data array | Check data before export |
| "Export failed" | Browser/memory issue | Try smaller dataset |
| "PDF generation failed" | jsPDF error | Check data format |

---

## Browser Compatibility

| Feature | Chrome | Firefox | Safari | Edge |
|---------|--------|---------|--------|------|
| CSV Export | ✅ | ✅ | ✅ | ✅ |
| PDF Export | ✅ | ✅ | ✅ | ✅ |
| Large Files | ✅ | ✅ | ⚠️ | ✅ |

> ⚠️ Safari may have issues with very large exports (>5MB)

---

## Best Practices

### 1. Use Typed Columns

```typescript
// ✅ Good - Type-safe column definitions
const columns: ExportColumn<Ticket>[] = [
  { key: "subject", header: "Subject" },
]

// ❌ Bad - No type safety
const columns = [
  { key: "subjet", header: "Subject" }, // Typo not caught
]
```

### 2. Format Dates

```typescript
// ✅ Good - Formatted date
{ key: "created_at", header: "Created", formatter: (v) => format(new Date(v), "PPp") }

// ❌ Bad - Raw ISO string
{ key: "created_at", header: "Created" }
```

### 3. Handle Large Datasets

```typescript
// ✅ Good - Use pagination or limits
const result = await exportToCSV(data.slice(0, 1000), columns, {
  filename: "export-page-1",
  maxRecords: 1000,
})

// ❌ Bad - Export unlimited data
await exportToCSV(hugeDataset, columns, config) // May crash
```

### 4. Show Progress for Large Exports

```typescript
// Before export
setExporting(true)
toast({ title: "Preparing export..." })

// Export
const result = await exportToCSV(data, columns, config)

// After export
setExporting(false)
if (result.success) {
  toast({ title: "Export complete", description: `${result.recordCount} records` })
}
```

---

## Integration Example

Complete example with the ExportButton component:

```tsx
import { ExportButton } from "@/components/dashboard/ExportButton"
import { useTickets } from "@/hooks/useTickets"
import { useDashboardStats } from "@/hooks/useDashboardStats"
import { useDashboardFilters } from "@/hooks/useDashboardFilters"

export function Dashboard() {
  const { tickets } = useTickets()
  const { stats } = useDashboardStats()
  const { filters } = useDashboardFilters()

  return (
    <div>
      <ExportButton
        tickets={tickets}
        stats={stats}
        filters={filters}
      />
    </div>
  )
}
```

The ExportButton component handles:
- Loading states
- Toast notifications
- Format selection (CSV/PDF)
- Error handling
