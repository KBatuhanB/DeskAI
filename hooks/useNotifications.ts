/**
 * useNotifications Hook
 * 
 * Notification hook that listens to Mail table for new emails.
 * Uses Supabase Realtime with automatic polling fallback.
 * 
 * @module hooks/useNotifications
 */

'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { supabase } from '@/lib/db/supabase';
import type { RealtimeChannel } from '@supabase/supabase-js';

// ============================================================================
// TYPES
// ============================================================================

export interface MailNotification {
  id: string;
  customerName: string;
  message: string;
  createdAt: string;
  isRead: boolean;
}

export interface UseNotificationsReturn {
  notifications: MailNotification[];
  unreadCount: number;
  isLoading: boolean;
  isConnected: boolean;
  connectionMode: 'realtime' | 'polling' | 'disconnected';
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  clearAll: () => void;
}

// ============================================================================
// STORAGE
// ============================================================================

const STORAGE_KEY = 'deskai-mail-notifications';
const LAST_CHECK_KEY = 'deskai-last-mail-check';
const MAX_NOTIFICATIONS = 20;
const POLL_INTERVAL = 10000; // 10 seconds

function loadFromStorage(): MailNotification[] {
  if (typeof window === 'undefined') return [];
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

function saveToStorage(notifications: MailNotification[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(notifications.slice(0, MAX_NOTIFICATIONS)));
  } catch {
    // Ignore storage errors
  }
}

function getLastCheckTime(): string {
  if (typeof window === 'undefined') return new Date().toISOString();
  const stored = localStorage.getItem(LAST_CHECK_KEY);
  if (stored) return stored;
  // First time - check mails from last 24 hours
  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  return oneDayAgo;
}

function saveLastCheckTime(time: string) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(LAST_CHECK_KEY, time);
}

// ============================================================================
// HOOK
// ============================================================================

export function useNotifications(): UseNotificationsReturn {
  const [notifications, setNotifications] = useState<MailNotification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionMode, setConnectionMode] = useState<'realtime' | 'polling' | 'disconnected'>('disconnected');
  const channelRef = useRef<RealtimeChannel | null>(null);
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const lastMailIdRef = useRef<string | null>(null);
  const notificationsRef = useRef<MailNotification[]>([]);

  // Keep ref in sync with state
  useEffect(() => {
    notificationsRef.current = notifications;
  }, [notifications]);

  // Load notifications from storage on mount
  useEffect(() => {
    const stored = loadFromStorage();
    setNotifications(stored);
    if (stored.length > 0) {
      // Extract the mail ID from the first notification ID (format: notif-{mailId}-{timestamp})
      const match = stored[0].id.match(/^notif-(.+)-\d+$/);
      if (match) {
        lastMailIdRef.current = match[1];
      }
    }
    setIsLoading(false);
  }, []);

  // Save to storage when notifications change
  useEffect(() => {
    if (!isLoading) {
      saveToStorage(notifications);
    }
  }, [notifications, isLoading]);

  // Function to create notification from mail data
  const createNotificationFromMail = useCallback((mail: {
    id: string;
    customer_name?: string;
    message_text?: string;
    created_at?: string;
  }): MailNotification => {
    return {
      id: `notif-${mail.id}-${Date.now()}`,
      customerName: mail.customer_name || 'Bilinmeyen',
      message: mail.message_text 
        ? `Yeni mail: ${mail.message_text.substring(0, 100)}${mail.message_text.length > 100 ? '...' : ''}`
        : 'Yeni mail geldi',
      createdAt: mail.created_at || new Date().toISOString(),
      isRead: false,
    };
  }, []);

  // Function to check for new mails (used for polling)
  const checkForNewMails = useCallback(async () => {
    try {
      const lastCheck = getLastCheckTime();
      console.log('[useNotifications] 🔍 Polling check, last check time:', lastCheck);
      
      const { data: newMails, error } = await supabase
        .from('Mail')
        .select('id, customer_name, message_text, created_at')
        .gt('created_at', lastCheck)
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) {
        // Check if it's an actual error or empty object
        const hasErrorInfo = error.message || error.code || Object.keys(error).length > 0;
        if (hasErrorInfo) {
          console.error('[useNotifications] Polling error:', JSON.stringify(error, null, 2));
          console.error('[useNotifications] Error message:', error.message);
          console.error('[useNotifications] Error code:', error.code);
          return;
        }
        // Empty error object - treat as warning and continue
        console.warn('[useNotifications] Empty error object received, continuing...');
      }

      console.log('[useNotifications] ✅ Polling query successful, found:', newMails?.length || 0, 'mails');

      if (newMails && newMails.length > 0) {
        console.log('[useNotifications] 📬 Polling found new mails:', newMails.length);
        
        // Filter out mails we already have notifications for
        const currentNotifIds = new Set(
          notificationsRef.current.map(n => {
            const match = n.id.match(/^notif-(.+)-\d+$/);
            return match ? match[1] : null;
          }).filter(Boolean)
        );

        const trulyNewMails = newMails.filter(mail => !currentNotifIds.has(mail.id));
        
        if (trulyNewMails.length > 0) {
          const newNotifications = trulyNewMails.map(mail => createNotificationFromMail(mail));
          setNotifications(prev => [...newNotifications, ...prev].slice(0, MAX_NOTIFICATIONS));
        }
      }

      // Update last check time
      saveLastCheckTime(new Date().toISOString());
    } catch (err) {
      console.error('[useNotifications] Polling exception:', err);
      if (err instanceof Error) {
        console.error('[useNotifications] Exception message:', err.message);
        console.error('[useNotifications] Exception stack:', err.stack);
      }
    }
  }, [createNotificationFromMail]);

  // Start polling fallback
  const startPolling = useCallback(() => {
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
    }
    
    console.log('[useNotifications] 🔄 Starting polling fallback (every 10s)...');
    setConnectionMode('polling');
    setIsConnected(true);
    
    // Initial check
    checkForNewMails();
    
    // Set up interval
    pollIntervalRef.current = setInterval(checkForNewMails, POLL_INTERVAL);
  }, [checkForNewMails]);

  // Subscribe to Mail table INSERT events with fallback to polling
  useEffect(() => {
    console.log('[useNotifications] 🔄 Setting up Mail table subscription...');
    
    let retryCount = 0;
    const MAX_RETRIES = 2;

    const channel = supabase
      .channel('mail-notifications-realtime')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'Mail',
        },
        (payload) => {
          console.log('[useNotifications] ✅ Yeni mail geldi (realtime):', payload.new);
          
          const newMail = payload.new as {
            id: string;
            customer_name: string;
            message_text: string;
            created_at: string;
          };

          if (!newMail.id) {
            console.error('[useNotifications] ❌ Invalid payload - no id');
            return;
          }

          const notification = createNotificationFromMail(newMail);
          console.log('[useNotifications] 📬 Creating notification:', notification);
          setNotifications((prev) => [notification, ...prev].slice(0, MAX_NOTIFICATIONS));
        }
      )
      .subscribe((status, error) => {
        console.log('[useNotifications] Subscribe status:', status);
        
        if (status === 'SUBSCRIBED') {
          console.log('[useNotifications] ✅ Successfully subscribed to mail table (Realtime)');
          setIsConnected(true);
          setConnectionMode('realtime');
          
          // Clear any polling if realtime succeeds
          if (pollIntervalRef.current) {
            clearInterval(pollIntervalRef.current);
            pollIntervalRef.current = null;
          }
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          console.warn('[useNotifications] ⚠️ Realtime failed, status:', status, error);
          retryCount++;
          
          if (retryCount >= MAX_RETRIES) {
            console.log('[useNotifications] → Realtime failed, switching to polling fallback');
            startPolling();
          }
        } else if (status === 'CLOSED') {
          console.log('[useNotifications] 🔌 Channel closed');
          setIsConnected(false);
          setConnectionMode('disconnected');
        }
      });

    channelRef.current = channel;

    // Set initial last check time
    if (!localStorage.getItem(LAST_CHECK_KEY)) {
      saveLastCheckTime(new Date().toISOString());
    }

    return () => {
      console.log('[useNotifications] 🧹 Cleaning up subscription...');
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
      }
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }
    };
  }, [createNotificationFromMail, startPolling]);

  const markAsRead = useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    );
  }, []);

  const markAllAsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  }, []);

  const clearAll = useCallback(() => {
    setNotifications([]);
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  return {
    notifications,
    unreadCount,
    isLoading,
    isConnected,
    connectionMode,
    markAsRead,
    markAllAsRead,
    clearAll,
  };
}

export default useNotifications;
