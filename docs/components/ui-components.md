# UI Components

This page lists all reusable UI components and what they do.

## Base Components (from shadcn/ui)

Located in `components/ui/`

### Button
**File:** `button.tsx`

**Purpose:** Clickable buttons for actions

**Variants:**
- `default` - Primary blue button
- `destructive` - Red danger button
- `outline` - Border only
- `secondary` - Gray button
- `ghost` - No background
- `link` - Looks like a link

**Sizes:**
- `default` - Normal size
- `sm` - Small
- `lg` - Large
- `icon` - Square for icons

**Usage:**
```typescript
<Button variant="destructive" size="sm">
  Delete
</Button>
```

### Card
**File:** `card.tsx`

**Purpose:** Container with border and shadow

**Parts:**
- `Card` - Main container
- `CardHeader` - Top section
- `CardTitle` - Title text
- `CardDescription` - Subtitle
- `CardContent` - Main content
- `CardFooter` - Bottom section

**Usage:**
```typescript
<Card>
  <CardHeader>
    <CardTitle>Stats</CardTitle>
  </CardHeader>
  <CardContent>
    Content here
  </CardContent>
</Card>
```

### Badge
**File:** `badge.tsx`

**Purpose:** Small label for status/tags

**Variants:**
- `default` - Gray
- `success` - Green
- `warning` - Yellow
- `destructive` - Red
- `info` - Blue

**Usage:**
```typescript
<Badge variant="success">Resolved</Badge>
```

### Input
**File:** `input.tsx`

**Purpose:** Text input field

**Usage:**
```typescript
<Input 
  type="email" 
  placeholder="Enter email"
/>
```

### Textarea
**File:** `textarea.tsx`

**Purpose:** Multi-line text input

**Usage:**
```typescript
<Textarea 
  placeholder="Write message..."
  rows={5}
/>
```

### Select
**File:** `select.tsx`

**Purpose:** Dropdown selection

**Usage:**
```typescript
<Select 
  options={['Open', 'Closed']}
  onChange={handleChange}
/>
```

### Table
**File:** `table.tsx`

**Purpose:** Data table components

**Parts:**
- `Table` - Table wrapper
- `TableHeader` - Header row
- `TableBody` - Data rows
- `TableRow` - Single row
- `TableHead` - Header cell
- `TableCell` - Data cell

**Usage:**
```typescript
<Table>
  <TableHeader>
    <TableRow>
      <TableHead>Name</TableHead>
    </TableRow>
  </TableHeader>
  <TableBody>
    <TableRow>
      <TableCell>John</TableCell>
    </TableRow>
  </TableBody>
</Table>
```

### Dialog
**File:** `dialog.tsx`

**Purpose:** Modal popup

**Parts:**
- `Dialog` - Wrapper
- `DialogTrigger` - Button that opens
- `DialogContent` - Modal content
- `DialogHeader` - Title section
- `DialogFooter` - Buttons

**Usage:**
```typescript
<Dialog>
  <DialogTrigger>
    <Button>Open</Button>
  </DialogTrigger>
  <DialogContent>
    <DialogHeader>
      <DialogTitle>Title</DialogTitle>
    </DialogHeader>
    Content here
  </DialogContent>
</Dialog>
```

### Skeleton
**File:** `skeleton.tsx`

**Purpose:** Loading placeholder

**Usage:**
```typescript
<Skeleton className="h-4 w-[200px]" />
```

## Layout Components

Located in `components/layout/`

### Sidebar
**File:** `Sidebar.tsx`

**Purpose:** Left navigation menu

**What it shows:**
- Dashboard link
- Tickets link
- Analytics link (future)
- Settings link (future)

**Features:**
- Active link highlighting
- Icons from Lucide
- Collapsible (future)

### Header
**File:** `Header.tsx`

**Purpose:** Top navigation bar

**What it shows:**
- Search bar
- Notification icon with badge
- User profile dropdown

**Features:**
- Search (UI only currently)
- Notification count
- Profile menu (Profile, Settings, Logout)

## Dashboard Components

Located in `components/dashboard/`

### StatsCard
**File:** `StatsCard.tsx`

**Purpose:** Display metric with icon and trend

**Props:**
- `title` - Card title
- `value` - Main number
- `icon` - Lucide icon component
- `trend` - Optional change percentage
- `trendUp` - Boolean for trend direction

**Usage:**
```typescript
<StatsCard
  title="Total Tickets"
  value="328"
  icon={Mail}
  trend="+12%"
  trendUp={true}
/>
```

### SentimentOverview
**File:** `SentimentOverview.tsx`

**Purpose:** Show sentiment distribution chart

**Props:**
- `stats` - Object with sentiment counts

**What it shows:**
- 4 sentiment categories
- Progress bars
- Percentages
- Emoji icons

**Usage:**
```typescript
<SentimentOverview 
  stats={{
    angry: 45,
    neutral: 120,
    satisfied: 150,
    potential_churn: 13
  }}
/>
```

### RecentTickets
**File:** `RecentTickets.tsx`

**Purpose:** List of recent tickets

**Props:**
- `tickets` - Array of ticket objects

**What it shows:**
- Last 5 tickets
- Customer name
- Message preview (100 chars)
- Status badge
- Created date

**Usage:**
```typescript
<RecentTickets tickets={ticketArray} />
```

## Ticket Components

Located in `components/tickets/`

### TicketTable
**File:** `TicketTable.tsx`

**Purpose:** Main data table for tickets

**Props:**
- `tickets` - Array of tickets
- `loading` - Boolean for skeleton state

**Columns:**
- ID
- Customer
- Message preview
- Status
- Sentiment
- Priority
- Date
- Actions

**Features:**
- Sortable columns
- Click row to view details
- Loading skeletons

### TicketFilters
**File:** `TicketFilters.tsx`

**Purpose:** Filter controls above table

**Props:**
- `onFilterChange` - Callback for filter updates

**Filters:**
- Search by text
- Filter by status
- Filter by sentiment
- Filter by priority

**Usage:**
```typescript
<TicketFilters onFilterChange={(filters) => {
  // Update ticket list
}} />
```

## Color Scheme

### Status Colors
- Open: Blue
- In Progress: Yellow
- Resolved: Green
- Closed: Gray

### Sentiment Colors
- Angry: Red
- Neutral: Gray
- Satisfied: Green
- Potential Churn: Orange

### Priority Colors
- Low: Gray
- Normal: Blue
- High: Orange
- Urgent: Red

## Accessibility

All components include:
- Keyboard navigation
- Screen reader support
- Focus indicators
- ARIA labels

## Responsive Design

Components adapt to screen sizes:
- Desktop: Full features
- Tablet: Sidebar collapses
- Mobile: Stack vertically

## Next Steps

- See [Layout Components](./layout-components.md) for Sidebar and Header details
- Check [Dashboard Components](./dashboard-components.md) for widgets
- Learn about [API Endpoints](../api/endpoints.md) for data fetching
