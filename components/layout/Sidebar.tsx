/**
 * Sidebar Component
 * 
 * Main navigation sidebar for the dashboard.
 * Features collapsible design and navigation links.
 * 
 * @component
 * Nova Lojistik branded sidebar with:
 * - Logo and company name
 * - Navigation links with icons
 * - Active state indication
 * - Collapsible functionality
 * - Admin-only menu items
 */

"use client"

import * as React from "react"
import NextLink from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  Inbox,
  Settings,
  ChevronLeft,
  ChevronRight,
  Package,
  BarChart3,
  Bot,
  Users,
  User,
  ClipboardCheck,
  FileText,
} from "lucide-react"

// Type-safe Link wrapper to handle strict routing types
const Link = NextLink as React.ComponentType<{
  href: string
  className?: string
  title?: string
  children: React.ReactNode
}>
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/context/AuthContext"

// Navigation items configuration
interface NavItem {
  title: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  adminOnly?: boolean
}

const navItems: NavItem[] = [
  {
    title: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    title: "Tickets",
    href: "/dashboard/tickets",
    icon: Inbox,
  },
  {
    title: "AI Assistant",
    href: "/dashboard/ai",
    icon: Bot,
  },
  {
    title: "Analytics",
    href: "/dashboard/analytics",
    icon: BarChart3,
  },
  {
    title: "Settings",
    href: "/dashboard/settings",
    icon: Settings,
  },
  {
    title: "Users",
    href: "/dashboard/settings/users",
    icon: Users,
    adminOnly: true,
  },
  {
    title: "Audit Logs",
    href: "/dashboard/audit-logs",
    icon: FileText,
    adminOnly: true,
  },
  {
    title: "Evaluation",
    href: "/dashboard/evaluation",
    icon: ClipboardCheck,
    adminOnly: true,
  },
]

interface SidebarProps {
  collapsed?: boolean
  onToggle?: () => void
}

export function Sidebar({ collapsed = false, onToggle }: SidebarProps) {
  const pathname = usePathname()
  const { user, isLoading: authLoading } = useAuth()
  const isAdmin = user?.role === 'admin'

  // Filter nav items based on user role
  // While auth is loading, hide admin-only items
  const visibleNavItems = navItems.filter(item => {
    if (!item.adminOnly) return true;
    // Show admin items only when auth is loaded AND user is admin
    return !authLoading && isAdmin;
  })

  return (
    <aside
      className={cn(
        "flex flex-col h-full bg-card border-r transition-all duration-300",
        collapsed ? "w-16" : "w-64"
      )}
    >
      {/* Logo Section */}
      <div className="flex items-center h-16 px-4 border-b">
        <Link href="/dashboard" className="flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary text-primary-foreground">
            <Package className="w-6 h-6" />
          </div>
          {!collapsed && (
            <div className="flex flex-col">
              <span className="font-bold text-lg">DeskAI</span>
              <span className="text-xs text-muted-foreground">Nova Lojistik</span>
            </div>
          )}
        </Link>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto">
        {visibleNavItems.map((item) => {
          const isActive = pathname === item.href || 
            (item.href !== '/dashboard' && pathname.startsWith(item.href + "/")) ||
            (item.href === '/dashboard' && pathname === '/dashboard')
          const Icon = item.icon

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                collapsed && "justify-center px-2"
              )}
              title={collapsed ? item.title : undefined}
            >
              <Icon className="w-5 h-5 flex-shrink-0" />
              {!collapsed && <span>{item.title}</span>}
            </Link>
          )
        })}
      </nav>

      {/* Profile Link */}
      <div className="px-2 py-2 border-t">
        <Link
          href="/dashboard/profile"
          className={cn(
            "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors",
            pathname === '/dashboard/profile' && "bg-primary text-primary-foreground",
            collapsed && "justify-center px-2"
          )}
          title={collapsed ? "Profil" : undefined}
        >
          <User className="w-5 h-5 flex-shrink-0" />
          {!collapsed && <span>Profil</span>}
        </Link>
      </div>

      {/* Collapse Toggle Button */}
      <div className="p-2 border-t">
        <Button
          variant="ghost"
          size="sm"
          className={cn(
            "w-full",
            collapsed ? "justify-center" : "justify-start"
          )}
          onClick={onToggle}
        >
          {collapsed ? (
            <ChevronRight className="w-5 h-5" />
          ) : (
            <>
              <ChevronLeft className="w-5 h-5 mr-2" />
              <span>Collapse</span>
            </>
          )}
        </Button>
      </div>
    </aside>
  )
}
