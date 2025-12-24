# Layout Components

Components that define the application structure and navigation.

## Sidebar

The main navigation component on the left side of the dashboard.

### File Location
```
components/layout/Sidebar.tsx
```

### Features

- Navigation links with icons
- Active state highlighting
- Collapsible on mobile
- Logo/branding area

### Navigation Items

| Item | Icon | Path | Description |
|------|------|------|-------------|
| Dashboard | LayoutDashboard | /dashboard | Main overview |
| Tickets | Inbox | /dashboard/tickets | Ticket management |
| Analytics | BarChart3 | /dashboard/analytics | Analytics page |
| AI Assistant | Bot | /dashboard/ai | AI chat assistant |

### Usage

```tsx
// app/dashboard/layout.tsx
import { Sidebar } from "@/components/layout/Sidebar"

export default function DashboardLayout({ children }) {
  return (
    <div className="flex h-screen">
      <Sidebar />
      <main className="flex-1">{children}</main>
    </div>
  )
}
```

### Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| collapsed | boolean | false | Whether sidebar is collapsed |
| onToggle | function | - | Callback when toggle is clicked |

---

## Header

Top navigation bar with user info and actions.

### File Location
```
components/layout/Header.tsx
```

### Features

- Page title display
- Search functionality
- Notifications button
- User profile menu

### Components

```tsx
<Header>
  <PageTitle>Dashboard</PageTitle>
  <SearchBar />
  <NotificationBell count={3} />
  <UserMenu />
</Header>
```

### Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| title | string | - | Page title to display |
| showSearch | boolean | true | Show search bar |

---

## Dashboard Layout

Wrapper layout for all dashboard pages.

### File Location
```
app/dashboard/layout.tsx
```

### Structure

```
┌─────────────────────────────────────┐
│           Header                     │
├─────────┬───────────────────────────┤
│         │                           │
│ Sidebar │      Main Content         │
│         │                           │
│         │                           │
└─────────┴───────────────────────────┘
```

### Implementation

```tsx
export default function DashboardLayout({
  children
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex h-screen bg-background">
      <Sidebar />
      <div className="flex flex-1 flex-col">
        <Header />
        <main className="flex-1 overflow-auto p-6">
          {children}
        </main>
      </div>
    </div>
  )
}
```

---

## Root Layout

The top-level layout wrapping the entire application.

### File Location
```
app/layout.tsx
```

### Features

- HTML structure
- Font loading (Inter)
- Theme provider
- Global CSS

### Implementation

```tsx
import { Inter } from "next/font/google"
import "./globals.css"

const inter = Inter({ subsets: ["latin"] })

export default function RootLayout({
  children
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        {children}
      </body>
    </html>
  )
}
```

---

## Mobile Navigation

Responsive navigation for mobile devices.

### Features

- Hamburger menu toggle
- Slide-in sidebar
- Overlay background
- Touch-friendly targets

### Breakpoints

| Breakpoint | Behavior |
|------------|----------|
| < 768px | Mobile navigation |
| ≥ 768px | Desktop sidebar |

### Implementation

```tsx
function MobileNav() {
  const [isOpen, setIsOpen] = useState(false)
  
  return (
    <>
      <button onClick={() => setIsOpen(true)}>
        <Menu className="h-6 w-6" />
      </button>
      
      {isOpen && (
        <div className="fixed inset-0 z-50">
          <div 
            className="absolute inset-0 bg-black/50"
            onClick={() => setIsOpen(false)}
          />
          <nav className="absolute left-0 top-0 h-full w-64 bg-white">
            {/* Navigation items */}
          </nav>
        </div>
      )}
    </>
  )
}
```

## Styling

All layout components use Tailwind CSS:

```tsx
// Sidebar container
className="w-64 border-r bg-card"

// Header
className="h-16 border-b bg-background px-6"

// Main content
className="flex-1 overflow-auto p-6"
```

## Testing

```
tests/unit/layout-components.test.tsx
```

Tests:
- Render tests
- Navigation functionality
- Mobile responsiveness
- Active state detection
