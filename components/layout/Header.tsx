/**
 * Header Component
 * 
 * Modern top navigation bar for the dashboard.
 * Features glass morphism, refined search, and polished interactions.
 * 
 * @component
 * Includes:
 * - Modern search with icon and smooth focus states
 * - Animated theme toggle with smooth transitions
 * - Notification bell with pulse indicator
 * - User profile dropdown with avatar and role badge
 * - Mobile menu toggle
 * - Logout functionality
 */

"use client"

import * as React from "react"
import Link from "next/link"
import type { Route } from "next"
import { 
  Search, 
  Menu,
  User,
  LogOut,
  Settings,
  Moon,
  Sun,
  Shield,
  Users,
  Sparkles,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { NotificationPopover } from "@/components/layout/NotificationPopover"
import { useAuth } from "@/context/AuthContext"
import { Badge } from "@/components/ui/badge"

interface HeaderProps {
  onMenuClick?: () => void
}

export function Header({ onMenuClick }: HeaderProps) {
  const { user, logout } = useAuth()
  const [isDark, setIsDark] = React.useState(false)
  const [mounted, setMounted] = React.useState(false)

  // Prevent hydration mismatch - only render theme toggle after mount
  React.useEffect(() => {
    setMounted(true)
    setIsDark(document.documentElement.classList.contains("dark"))
  }, [])

  // Toggle dark mode with smooth transition
  const toggleTheme = () => {
    setIsDark(!isDark)
    document.documentElement.classList.toggle("dark")
  }

  // Get user initials for avatar
  const userInitials = user?.name
    ?.split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) || 'U'

  // Handle logout
  const handleLogout = async () => {
    await logout()
  }

  return (
    <header className="flex items-center justify-between h-16 px-4 lg:px-6 bg-card/80 backdrop-blur-xl border-b border-border/50 sticky top-0 z-40">
      {/* Left Section - Menu & Search */}
      <div className="flex items-center gap-4">
        {/* Mobile Menu Button */}
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden rounded-xl"
          onClick={onMenuClick}
        >
          <Menu className="w-5 h-5" />
          <span className="sr-only">Toggle menu</span>
        </Button>

        {/* Search Bar */}
        <div className="hidden md:flex items-center relative group">
          <Search className="absolute left-3 w-4 h-4 text-muted-foreground transition-colors group-focus-within:text-primary" />
          <Input
            type="search"
            placeholder="Search tickets..."
            className="w-72 pl-9 bg-muted/50 border-transparent hover:bg-muted/80 focus:bg-background focus:border-border transition-all duration-200"
          />
          <div className="absolute right-3 hidden group-focus-within:flex">
            <kbd className="px-1.5 py-0.5 text-[10px] font-medium bg-background border rounded text-muted-foreground">
              ⌘K
            </kbd>
          </div>
        </div>
      </div>

      {/* Right Section - Actions & Profile */}
      <div className="flex items-center gap-1 lg:gap-2">
        {/* Theme Toggle */}
        {mounted && (
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            className="rounded-xl text-muted-foreground hover:text-foreground transition-colors relative overflow-hidden"
            suppressHydrationWarning
          >
            <div className="relative w-5 h-5">
              <Sun className={`w-5 h-5 absolute inset-0 transition-all duration-300 ${isDark ? 'rotate-0 scale-100 opacity-100' : 'rotate-90 scale-0 opacity-0'}`} />
              <Moon className={`w-5 h-5 absolute inset-0 transition-all duration-300 ${isDark ? '-rotate-90 scale-0 opacity-0' : 'rotate-0 scale-100 opacity-100'}`} />
            </div>
            <span className="sr-only">Toggle theme</span>
          </Button>
        )}

        {/* Notifications */}
        <NotificationPopover />

        {/* User Profile Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild suppressHydrationWarning>
            <Button 
              variant="ghost" 
              className="rounded-xl h-auto p-1.5 hover:bg-accent/80 transition-colors" 
              suppressHydrationWarning
            >
              <div className="flex items-center gap-2">
                {user?.avatar_url ? (
                  <img 
                    src={user.avatar_url} 
                    alt={user.name || 'User'} 
                    className="w-8 h-8 rounded-lg object-cover ring-2 ring-border/50"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center text-white text-sm font-medium shadow-sm">
                    {userInitials}
                  </div>
                )}
                <div className="hidden lg:flex flex-col items-start">
                  <span className="text-sm font-medium truncate max-w-[100px]">{user?.name || 'User'}</span>
                  <span className="text-[10px] text-muted-foreground capitalize">{user?.role || 'Agent'}</span>
                </div>
              </div>
              <span className="sr-only">User menu</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60 p-2 rounded-xl">
            <DropdownMenuLabel className="font-normal">
              <div className="flex items-center gap-3 p-1">
                {user?.avatar_url ? (
                  <img 
                    src={user.avatar_url} 
                    alt={user.name || 'User'} 
                    className="w-10 h-10 rounded-lg object-cover"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center text-white text-sm font-medium">
                    {userInitials}
                  </div>
                )}
                <div className="flex flex-col space-y-0.5 flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold truncate">{user?.name || 'User'}</p>
                    {user?.role === 'admin' && (
                      <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 bg-amber-500/15 text-amber-600 dark:text-amber-400 border-0">
                        <Shield className="w-2.5 h-2.5 mr-0.5" />
                        Admin
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground truncate">
                    {user?.email || ''}
                  </p>
                </div>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator className="my-2" />
            <Link href={'/dashboard/profile' as Route}>
              <DropdownMenuItem className="cursor-pointer rounded-lg py-2.5 px-3">
                <User className="w-4 h-4 mr-3 text-muted-foreground" />
                <span>Profile</span>
              </DropdownMenuItem>
            </Link>
            <Link href={'/dashboard/settings' as Route}>
              <DropdownMenuItem className="cursor-pointer rounded-lg py-2.5 px-3">
                <Settings className="w-4 h-4 mr-3 text-muted-foreground" />
                <span>Settings</span>
              </DropdownMenuItem>
            </Link>
            {user?.role === 'admin' && (
              <>
                <DropdownMenuSeparator className="my-2" />
                <Link href={'/dashboard/settings/users' as Route}>
                  <DropdownMenuItem className="cursor-pointer rounded-lg py-2.5 px-3">
                    <Users className="w-4 h-4 mr-3 text-muted-foreground" />
                    <span>User Management</span>
                  </DropdownMenuItem>
                </Link>
              </>
            )}
            <DropdownMenuSeparator className="my-2" />
            <DropdownMenuItem 
              className="cursor-pointer rounded-lg py-2.5 px-3 text-destructive focus:text-destructive focus:bg-destructive/10"
              onClick={handleLogout}
            >
              <LogOut className="w-4 h-4 mr-3" />
              <span>Sign Out</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
