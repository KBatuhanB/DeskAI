# Components Documentation

This document explains all React components.

---

## UI Components (`components/ui/`)

Base UI components built on shadcn/ui. Based on Radix UI primitives, styled with Tailwind CSS.

### `avatar.tsx`
- **What It Does:** User avatar component (image + fallback)
- **How It Works:** Uses Radix UI Avatar primitive, shows fallback if image fails to load
- **Why Created:** For chat avatars in AI Assistant page

### `badge.tsx`
- **What It Does:** Status and category badges (color-coded labels)
- **How It Works:** Different styles with variant prop (default, secondary, destructive, outline)
- **Why Created:** To display ticket status, priority, sentiment

### `button.tsx`
- **What It Does:** Base button component
- **How It Works:** Flexible styling with variant and size props
- **Why Created:** Consistent UI for all button needs

### `card.tsx`
- **What It Does:** Card container components (Card, CardHeader, CardTitle, CardContent, CardFooter)
- **How It Works:** Flexible usage with composable pattern
- **Why Created:** Wrapper for dashboard stats, ticket details, charts

### `dialog.tsx`
- **What It Does:** Modal dialog component
- **How It Works:** Accessible modal using Radix UI Dialog
- **Why Created:** For confirmation dialogs and form modals

### `dropdown-menu.tsx`
- **What It Does:** Dropdown menu component
- **How It Works:** Accessible menus using Radix UI DropdownMenu
- **Why Created:** For user menu, actions menu

### `input.tsx`
- **What It Does:** Text input component
- **How It Works:** Native input + Tailwind styling
- **Why Created:** For form fields

### `popover.tsx`
- **What It Does:** Popover container component
- **How It Works:** Positioned content using Radix UI Popover
- **Why Created:** For date picker, filter popovers

### `scroll-area.tsx`
- **What It Does:** Scrollable area with custom scrollbar
- **How It Works:** Radix UI ScrollArea primitive
- **Why Created:** For AI Assistant chat message list

### `select.tsx`
- **What It Does:** Custom select/dropdown component
- **How It Works:** Accessible dropdown using Radix UI Select
- **Why Created:** For filter dropdowns, form selects

### `skeleton.tsx`
- **What It Does:** Loading placeholder component
- **How It Works:** Animated pulse background
- **Why Created:** To display loading states

### `table.tsx`
- **What It Does:** Data table components (Table, TableHeader, TableBody, TableRow, TableCell)
- **How It Works:** Native table elements + Tailwind
- **Why Created:** For ticket list

### `textarea.tsx`
- **What It Does:** Multi-line text input
- **How It Works:** Native textarea + styling
- **Why Created:** For AI reply editing, chat input

### `toast.tsx` & `toaster.tsx` & `use-toast.ts`
- **What It Does:** Toast notification system
- **How It Works:** Radix UI Toast + custom hook
- **Why Created:** To display success/error notifications

---

## Dashboard Components (`components/dashboard/`)

Dashboard-specific components.

### `index.ts`
- **What It Does:** Barrel export file
- **How It Works:** Exports all dashboard components from single point
- **Why Created:** For clean imports

### `StatsCard.tsx`
- **What It Does:** Statistics card (icon, title, value, trend)
- **How It Works:** Built on Card component, shows icon and trend indicator
- **Why Created:** For dashboard KPI display

### `FilterBar.tsx`
- **What It Does:** Dashboard filtering toolbar
- **How It Works:** Manages date range, status, category filters
- **Why Created:** To filter dashboard data

### `ExportButton.tsx`
- **What It Does:** Data export button (CSV/Excel)
- **How It Works:** Exports data using export service
- **Why Created:** To download data for reporting

### `RecentTickets.tsx`
- **What It Does:** List showing recent tickets
- **How It Works:** Takes ticket array, shows compact list
- **Why Created:** For quick overview on dashboard

### `SentimentOverview.tsx`
- **What It Does:** Sentiment distribution summary
- **How It Works:** Shows positive/neutral/negative percentages
- **Why Created:** For customer satisfaction tracking

---

## Dashboard Charts (`components/dashboard/charts/`)

Recharts-based chart components.

### `index.ts`
- **What It Does:** Charts barrel export
- **How It Works:** Exports all charts
- **Why Created:** For clean imports

### `TrendChart.tsx`
- **What It Does:** Time series line chart (ticket trends)
- **How It Works:** Daily/weekly data with Recharts LineChart
- **Why Created:** To show ticket volume trends

### `BarChart.tsx`
- **What It Does:** Category-based bar chart
- **How It Works:** Category distribution with Recharts BarChart
- **Why Created:** To compare ticket categories

### `DistributionChart.tsx`
- **What It Does:** Pie/Donut chart (status distribution)
- **How It Works:** Percentage distribution with Recharts PieChart, shows total in center
- **Why Created:** For status breakdown visualization

---

## Layout Components (`components/layout/`)

Page structure components.

### `index.ts`
- **What It Does:** Layout barrel export
- **How It Works:** Exports all layout components
- **Why Created:** For clean imports

### `DashboardLayout.tsx`
- **What It Does:** Dashboard page wrapper (sidebar + header + content)
- **How It Works:** Organizes Sidebar, Header, and children in grid layout
- **Why Created:** For consistent structure of dashboard pages

### `Sidebar.tsx`
- **What It Does:** Left navigation menu
- **How It Works:** Navigation links, active state handling
- **Why Created:** For navigation between pages

### `Header.tsx`
- **What It Does:** Top navigation bar
- **How It Works:** Search, user menu, notifications
- **Why Created:** For global actions and branding

---

## Tickets Components (`components/tickets/`)

Ticket management components.

### `index.ts`
- **What It Does:** Tickets barrel export
- **How It Works:** Exports components
- **Why Created:** For clean imports

### `TicketTable.tsx`
- **What It Does:** Ticket list table
- **How It Works:** Lists tickets with Table components, sorting and row click handling
- **Why Created:** To display tickets in table format

### `TicketFilters.tsx`
- **What It Does:** Ticket filtering controls
- **How It Works:** Manages status, priority, category, search filters
- **Why Created:** To filter ticket list

---

## AI Components (`components/ai/`)

AI feature-specific components.

- **Status:** Currently empty folder
- **Why:** AI components are still defined inline within pages, can be separated later

---

## File Structure

```
components/
├── ui/                 # Base UI components (shadcn)
│   ├── avatar.tsx
│   ├── badge.tsx
│   ├── button.tsx
│   ├── card.tsx
│   ├── dialog.tsx
│   ├── dropdown-menu.tsx
│   ├── input.tsx
│   ├── popover.tsx
│   ├── scroll-area.tsx
│   ├── select.tsx
│   ├── skeleton.tsx
│   ├── table.tsx
│   ├── textarea.tsx
│   ├── toast.tsx
│   ├── toaster.tsx
│   └── use-toast.ts
├── dashboard/          # Dashboard-specific components
│   ├── index.ts
│   ├── StatsCard.tsx
│   ├── FilterBar.tsx
│   ├── ExportButton.tsx
│   ├── RecentTickets.tsx
│   ├── SentimentOverview.tsx
│   └── charts/
│       ├── index.ts
│       ├── TrendChart.tsx
│       ├── BarChart.tsx
│       └── DistributionChart.tsx
├── layout/             # Page structure components
│   ├── index.ts
│   ├── DashboardLayout.tsx
│   ├── Sidebar.tsx
│   └── Header.tsx
├── tickets/            # Ticket management components
│   ├── index.ts
│   ├── TicketTable.tsx
│   └── TicketFilters.tsx
└── ai/                 # AI components (empty for now)
```

---

## Related Documentation
- [UI Components Reference](../components/ui-components.md)
- [App Files](./app-files.md) - Pages where components are used
