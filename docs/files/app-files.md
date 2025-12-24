# App Folder Documentation

This document explains all page and layout files in the Next.js App Router structure.

## Root App Files

### `app/layout.tsx`
- **What It Does:** Main root layout - common HTML structure and providers for all pages
- **How It Works:** Next.js renders all routes within this layout
- **Why Created:** Provides wrapper for global HTML meta tags, font loading, theme provider, and toast notifications

### `app/page.tsx`
- **What It Does:** Home page (/) - redirects to Dashboard
- **How It Works:** Redirects requests to root URL to `/dashboard`
- **Why Created:** To automatically redirect users to the dashboard

### `app/globals.css`
- **What It Does:** Global CSS styles and Tailwind directives
- **How It Works:** Defines CSS custom properties with Tailwind base, components, and utilities
- **Why Created:** For theme colors, dark mode support, and global style definitions

### `app/favicon.ico`
- **What It Does:** Browser tab icon
- **How It Works:** Next.js automatically serves it as favicon
- **Why Created:** For site identity

---

## Dashboard Pages

### `app/dashboard/layout.tsx`
- **What It Does:** Dashboard section layout - contains Sidebar and Header
- **How It Works:** Uses DashboardLayout component for all routes under `/dashboard/*`
- **Why Created:** To provide consistent navigation and UI structure across dashboard pages

### `app/dashboard/page.tsx`
- **What It Does:** Main Dashboard page - statistics, charts, and recent tickets
- **How It Works:** 
  - Fetches stats using `useDashboardStats` hook
  - Handles filtering with `useDashboardFilters`
  - Renders StatsCard, TrendChart, BarChart, DistributionChart components
- **Why Created:** To give users an overview and show important metrics

### `app/dashboard/analytics/page.tsx`
- **What It Does:** Detailed analytics page - performance metrics and trend analysis
- **How It Works:**
  - Uses `useDashboardStats` and `useTickets` for real-time data
  - Shows KPI cards, response time charts, category distribution
  - Calculates AI performance metrics
- **Why Created:** For in-depth analysis and trend tracking

### `app/dashboard/ai/page.tsx`
- **What It Does:** AI Assistant chat interface
- **How It Works:**
  - Uses `/api/ai/chat` endpoint for RAG-powered chat
  - Supports streaming responses
  - Quick actions: Track Order, Shipping Policies, Refund Policy
  - Shows suggested prompts
- **Why Created:** To allow users to make interactive queries with AI (order tracking, policy questions)

---

## Tickets Pages

### `app/dashboard/tickets/page.tsx`
- **What It Does:** Ticket list page - displays all support tickets
- **How It Works:**
  - Fetches ticket data using `useTickets` hook
  - Filtering with TicketFilters
  - Table view with TicketTable
- **Why Created:** For support staff to list and manage tickets

### `app/dashboard/tickets/[id]/page.tsx`
- **What It Does:** Single ticket detail page
- **How It Works:**
  - Gets ticket ID via dynamic route
  - Shows ticket details, message history, and AI analysis
  - Offers AI reply generation feature
- **Why Created:** For detailed ticket examination and response

---

## Settings Pages

### `app/settings/`
- **What It Does:** Application settings page (currently empty)
- **How It Works:** Placeholder for future settings
- **Why Created:** For configuring user preferences

---

## File Relationships

```
app/
├── layout.tsx          # Root layout (providers, fonts, toaster)
├── page.tsx            # Home → redirect to /dashboard
├── globals.css         # Global styles + Tailwind
├── favicon.ico         # Site icon
├── dashboard/
│   ├── layout.tsx      # Dashboard layout (sidebar, header)
│   ├── page.tsx        # Main dashboard with stats
│   ├── analytics/
│   │   └── page.tsx    # Detailed analytics page
│   ├── ai/
│   │   └── page.tsx    # AI Assistant chat interface
│   └── tickets/
│       ├── page.tsx    # Ticket list
│       └── [id]/
│           └── page.tsx # Single ticket detail
└── settings/           # Settings (empty for now)
```

## Related Documentation
- [API Routes](./api-routes.md)
- [Components](./components.md)
- [Hooks](./hooks.md)
