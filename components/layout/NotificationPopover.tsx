/**
 * NotificationPopover Component
 * 
 * Modern notification popover with glass morphism styling.
 * Shows new mail notifications with animations.
 * 
 * @module components/layout/NotificationPopover
 * Features:
 * - Animated bell icon with pulse
 * - Glass morphism popover
 * - Smooth hover transitions
 * - Connection status indicator
 */

'use client';

import React, { useState } from 'react';
import {
  Bell,
  CheckCheck,
  Mail,
  Loader2,
  Trash2,
  Sparkles,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { useNotifications } from '@/hooks/useNotifications';
import type { MailNotification } from '@/types/notification';
import { cn } from '@/lib/utils';

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMinutes = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMinutes < 1) return 'Just now';
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  
  return date.toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
  });
}

// ============================================================================
// NOTIFICATION ITEM
// ============================================================================

interface NotificationItemProps {
  notification: MailNotification;
  onMarkAsRead: (id: string) => void;
}

function NotificationItem({ notification, onMarkAsRead }: NotificationItemProps) {
  const handleClick = () => {
    if (!notification.isRead) {
      onMarkAsRead(notification.id);
    }
  };

  return (
    <div
      className={cn(
        'group flex gap-3 p-3 rounded-xl transition-all duration-200 cursor-pointer border border-transparent',
        !notification.isRead
          ? 'bg-gradient-to-r from-primary/5 to-purple-500/5 hover:from-primary/10 hover:to-purple-500/10 hover:border-primary/20'
          : 'hover:bg-accent/50'
      )}
      onClick={handleClick}
    >
      {/* Icon with gradient background */}
      <div className={cn(
        'p-2.5 rounded-xl shrink-0 transition-all duration-200',
        !notification.isRead 
          ? 'bg-gradient-to-br from-primary/20 to-purple-500/20 text-primary group-hover:scale-105' 
          : 'bg-muted text-muted-foreground'
      )}>
        <Mail className="w-4 h-4" />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <p className={cn(
            'text-sm truncate transition-colors',
            !notification.isRead ? 'font-semibold text-foreground' : 'font-medium text-foreground/80'
          )}>
            {notification.customerName}
          </p>
          <span className="text-[10px] text-muted-foreground whitespace-nowrap px-1.5 py-0.5 rounded-full bg-muted/50">
            {formatRelativeTime(notification.createdAt)}
          </span>
        </div>
        <p className="text-xs text-muted-foreground mt-1 line-clamp-2 leading-relaxed">
          {notification.message}
        </p>
      </div>

      {/* Unread Indicator with glow */}
      {!notification.isRead && (
        <div className="w-2.5 h-2.5 rounded-full bg-primary shrink-0 mt-2 shadow-lg shadow-primary/50 animate-pulse" />
      )}
    </div>
  );
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export function NotificationPopover() {
  const [open, setOpen] = useState(false);
  const {
    notifications,
    unreadCount,
    isLoading,
    isConnected,
    connectionMode,
    markAsRead,
    markAllAsRead,
    clearAll,
  } = useNotifications();

  // Connection status text and color
  const connectionStatusConfig = {
    realtime: { color: 'bg-green-500', text: 'Realtime', icon: Wifi },
    polling: { color: 'bg-yellow-500', text: 'Polling', icon: Wifi },
    disconnected: { color: 'bg-red-500', text: 'Offline', icon: WifiOff },
  };
  const statusConfig = connectionStatusConfig[connectionMode];
  const StatusIcon = statusConfig.icon;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={cn(
            "relative rounded-xl text-muted-foreground hover:text-foreground transition-all",
            unreadCount > 0 && "text-foreground"
          )}
          aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
        >
          <Bell className={cn("w-5 h-5 transition-transform", unreadCount > 0 && "animate-pulse")} />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-5 h-5 flex items-center justify-center text-[10px] font-bold text-white bg-gradient-to-r from-red-500 to-pink-500 rounded-full px-1.5 shadow-lg shadow-red-500/30 animate-bounce"
              style={{ animationDuration: '2s' }}
            >
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>

      <PopoverContent className="w-[400px] p-0 border-border/50 bg-background/95 backdrop-blur-xl shadow-2xl" align="end" sideOffset={8}>
        {/* Header with gradient accent */}
        <div className="relative px-4 py-3 border-b border-border/50">
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-gradient-to-br from-primary/10 to-purple-500/10">
                <Bell className="w-4 h-4 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-sm">Notifications</h3>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <div className={cn("w-1.5 h-1.5 rounded-full", statusConfig.color)} />
                  <span className="text-[10px] text-muted-foreground">{statusConfig.text}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {unreadCount > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={markAllAsRead}
                  className="h-8 px-2 text-xs rounded-lg hover:bg-primary/10 hover:text-primary"
                >
                  <CheckCheck className="w-4 h-4 mr-1" />
                  Mark all read
                </Button>
              )}
              {notifications.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearAll}
                  className="h-8 w-8 p-0 text-red-500 hover:text-red-600 hover:bg-red-500/10 rounded-lg"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Notification List */}
        <div className="max-h-[400px] overflow-y-auto scrollbar-thin">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary/50 mb-2" />
              <p className="text-sm text-muted-foreground">Loading...</p>
            </div>
          ) : notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center px-4">
              <div className="p-4 rounded-2xl bg-gradient-to-br from-primary/10 to-purple-500/10 mb-4">
                <Sparkles className="w-8 h-8 text-primary/60" />
              </div>
              <p className="text-sm font-medium text-foreground">All caught up!</p>
              <p className="text-xs text-muted-foreground mt-1">
                New notifications will appear here
              </p>
            </div>
          ) : (
            <div className="p-2 space-y-1">
              {notifications.map((notification, index) => (
                <div
                  key={notification.id}
                  style={{ animationDelay: `${index * 50}ms` }}
                  className="animate-fade-in"
                >
                  <NotificationItem
                    notification={notification}
                    onMarkAsRead={markAsRead}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
