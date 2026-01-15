/**
 * Sidebar Component
 * 
 * Modern navigation sidebar for the dashboard.
 * Features glass morphism, smooth transitions, and enhanced hover states.
 * 
 * @component
 * Nova Lojistik branded sidebar with:
 * - Glass morphism effect in background
 * - Animated logo with gradient
 * - Navigation links with smooth hover/active states
 * - Pill-shaped active indicator
 * - Collapsible functionality
 * - Admin-only menu items with subtle badge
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
        "flex flex-col h-full bg-card/80 backdrop-blur-xl border-r border-border/50 transition-all duration-300 ease-out",
        collapsed ? "w-16" : "w-64"
      )}
    >
      {/* Logo Section */}
      <div className="flex items-center h-16 px-4 border-b border-border/50">
        <Link href="/dashboard" className="flex items-center gap-3 group">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-purple-600 text-white shadow-lg shadow-primary/25 transition-transform duration-300 group-hover:scale-105">
            <Package className="w-5 h-5" />
          </div>
          {!collapsed && (
            <div className="flex flex-col animate-fade-in">
              <span className="font-bold text-lg tracking-tight bg-gradient-to-r from-foreground to-foreground/80 bg-clip-text">DeskAI</span>
              <span className="text-[10px] text-muted-foreground font-medium tracking-wide uppercase">Nova Lojistik</span>
            </div>
          )}
        </Link>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto scrollbar-thin">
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
                "group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200",
                isActive
                  ? "bg-primary text-primary-foreground shadow-md shadow-primary/25"
                  : "text-muted-foreground hover:bg-accent/80 hover:text-foreground",
                collapsed && "justify-center px-2"
              )}
              title={collapsed ? item.title : undefined}
            >
              <Icon className={cn(
                "w-5 h-5 flex-shrink-0 transition-transform duration-200",
                !isActive && "group-hover:scale-110"
              )} />
              {!collapsed && (
                <span className="flex-1">{item.title}</span>
              )}
              {/* Admin badge */}
              {!collapsed && item.adminOnly && (
                <span className="px-1.5 py-0.5 text-[10px] font-medium bg-amber-500/15 text-amber-600 dark:text-amber-400 rounded">
                  Admin
                </span>
              )}
            </Link>
          )
        })}
      </nav>

      {/* Profile Link */}
      <div className="px-3 py-2 border-t border-border/50">
        <Link
          href="/dashboard/profile"
          className={cn(
            "group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200",
            pathname === '/dashboard/profile' 
              ? "bg-primary text-primary-foreground shadow-md shadow-primary/25" 
              : "text-muted-foreground hover:bg-accent/80 hover:text-foreground",
            collapsed && "justify-center px-2"
          )}
          title={collapsed ? "Profile" : undefined}
        >
          <User className={cn(
            "w-5 h-5 flex-shrink-0 transition-transform duration-200",
            pathname !== '/dashboard/profile' && "group-hover:scale-110"
          )} />
          {!collapsed && <span>Profile</span>}
        </Link>
      </div>

      {/* Collapse Toggle Button */}
      <div className="p-3 border-t border-border/50">
        <Button
          variant="ghost"
          size="sm"
          className={cn(
            "w-full rounded-xl hover:bg-accent/80 transition-all duration-200",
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
