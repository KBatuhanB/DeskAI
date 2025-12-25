/**
 * Custom Hook: useTickets
 * 
 * Manages ticket fetching, filtering, and real-time updates.
 * 
 * Features:
 * - Client-side data fetching
 * - Loading and error states
 * - Real-time Supabase subscription (auto-refresh on new inserts)
 * - Auto-analyze tickets with null sentiment/priority
 * - Filter support
 */

'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Ticket, TicketStatus } from '@/types/ticket';
import { REFRESH_INTERVAL } from '@/config/constants';
import { supabase } from '@/lib/db/supabase';
import { autoAnalyzeNullTickets, autoAnalyzeSingleTicket } from '@/actions/auto-analyze-actions';

interface UseTicketsOptions {
  status?: TicketStatus;
  limit?: number;
  autoRefresh?: boolean;
  enableRealtime?: boolean; // Enable Supabase realtime subscription
  enableAutoAnalyze?: boolean; // Auto-analyze tickets with null sentiment/priority
}

interface UseTicketsReturn {
  tickets: Ticket[];
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

/**
 * Hook for managing tickets list with real-time updates
 * 
 * @param options - Configuration options
 * @returns Tickets data and loading states
 * 
 * @example
 * ```tsx
 * const { tickets, loading, error, refetch } = useTickets({ 
 *   status: 'open',
 *   enableRealtime: true,
 *   enableAutoAnalyze: true
 * });
 * ```
 */
export function useTickets(options: UseTicketsOptions = {}): UseTicketsReturn {
  const { 
    status, 
    limit = 50, 
    autoRefresh = false,
    enableRealtime = false,
    enableAutoAnalyze = false
  } = options;

  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const subscriptionRef = useRef<any>(null);
  const lastFetchRef = useRef<string>(''); // Store last fetch hash for comparison

  /**
   * Smart fetch - only updates state if data actually changed
   * Prevents unnecessary re-renders during polling
   */
  const fetchTickets = useCallback(async () => {
    try {
      // Only show loading on initial fetch, not on polling
      const isInitialFetch = lastFetchRef.current === '';
      if (isInitialFetch) {
        setLoading(true);
      }
      setError(null);

      // Build query params
      const params = new URLSearchParams();
      if (status) params.append('status', status);
      params.append('limit', limit.toString());

      const response = await fetch(`/api/tickets?${params.toString()}`);
      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Failed to fetch tickets');
      }

      const newTickets = data.data || [];
      
      // Create a hash of the data to compare
      const dataHash = JSON.stringify(newTickets.map((t: Ticket) => ({
        id: t.id,
        status: t.status,
        ai_sentiment: t.ai_sentiment,
        ai_priority: t.ai_priority,
        message_text: t.message_text
      })));

      // Only update state if data actually changed OR initial fetch
      if (dataHash !== lastFetchRef.current || isInitialFetch) {
        if (!isInitialFetch) {
          console.log('[useTickets] 🔄 Data changed, updating state');
        }
        setTickets(newTickets);
        lastFetchRef.current = dataHash;
      } else {
        console.log('[useTickets] ✓ No changes detected, skipping update');
      }
      
      // Always turn off loading after first fetch completes
      if (isInitialFetch) {
        setLoading(false);
      }
    } catch (err: any) {
      console.error('[useTickets] Error:', err);
      setError(err.message);
      setLoading(false);
    }
  }, [status, limit]);

  /**
   * Auto-analyze tickets with null sentiment/priority
   * Runs periodically to check for unanalyzed tickets
   */
  useEffect(() => {
    if (!enableAutoAnalyze) return;

    const runAutoAnalyze = async () => {
      console.log('[useTickets] Checking for unanalyzed tickets...');
      const result = await autoAnalyzeNullTickets();
      
      if (result.analyzed > 0) {
        console.log(`[useTickets] ✓ Auto-analyzed ${result.analyzed} tickets`);
        // Refresh tickets to show updated analysis
        fetchTickets();
      } else {
        console.log('[useTickets] No unanalyzed tickets found');
      }
    };

    // Run immediately after initial fetch
    const initialTimeout = setTimeout(runAutoAnalyze, 2000);
    
    // Then run every 15 seconds to catch new tickets
    const interval = setInterval(runAutoAnalyze, 15000);

    return () => {
      clearTimeout(initialTimeout);
      clearInterval(interval);
    };
  }, [enableAutoAnalyze, fetchTickets]);

  /**
   * Supabase Realtime Subscription
   * Listens for new INSERT events on Mail table
   * 
   * FALLBACK: If Realtime fails, uses polling instead
   */
  useEffect(() => {
    if (!enableRealtime) return;

    console.log('[useTickets] Setting up realtime subscription...');

    let retryCount = 0;
    const MAX_RETRIES = 3;

    // Subscribe to Mail table changes
    const channel = supabase
      .channel('tickets-realtime')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'Mail',
        },
        async (payload) => {
          console.log('[useTickets] ✓ New ticket inserted:', payload.new);
          
          // Refresh tickets when new mail is added
          fetchTickets();
          
          // Auto-analyze the new ticket in the background
          const newTicketId = payload.new?.id;
          if (newTicketId) {
            console.log(`[useTickets] Triggering auto-analyze for new ticket: ${newTicketId}`);
            try {
              const result = await autoAnalyzeSingleTicket(newTicketId);
              if (result.success) {
                console.log(`[useTickets] ✓ Auto-analyzed ticket ${newTicketId}:`, result);
                // Refresh again to show updated analysis
                fetchTickets();
              } else {
                console.log(`[useTickets] ✗ Failed to auto-analyze ticket ${newTicketId}:`, result.error);
              }
            } catch (err) {
              console.error(`[useTickets] Error auto-analyzing ticket ${newTicketId}:`, err);
            }
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'Mail',
        },
        (payload) => {
          console.log('[useTickets] ✓ Ticket updated:', payload.new);
          // Update the specific ticket in state
          setTickets((prev) =>
            prev.map((t) =>
              t.id === payload.new.id ? (payload.new as Ticket) : t
            )
          );
        }
      )
      .subscribe((status, error) => {
        if (status === 'SUBSCRIBED') {
          console.log('[useTickets] ✓ Realtime subscription active');
        } else if (status === 'CHANNEL_ERROR') {
          console.error('[useTickets] ✗ Realtime subscription failed:', error);
          retryCount++;
          
          if (retryCount >= MAX_RETRIES) {
            console.log('[useTickets] → Falling back to polling (5s interval)');
            // Fallback to polling if Realtime fails
            const pollInterval = setInterval(() => {
              fetchTickets();
            }, 5000); // Poll every 5 seconds
            
            // Store interval in ref for cleanup
            subscriptionRef.current = { pollInterval };
          }
        } else if (status === 'CLOSED') {
          console.log('[useTickets] Realtime connection closed');
        }
      });

    subscriptionRef.current = channel;

    // Cleanup on unmount
    return () => {
      console.log('[useTickets] Cleaning up realtime subscription');
      if (subscriptionRef.current) {
        // Check if it's a polling interval or channel
        if (subscriptionRef.current.pollInterval) {
          clearInterval(subscriptionRef.current.pollInterval);
        } else {
          supabase.removeChannel(subscriptionRef.current);
        }
      }
    };
  }, [enableRealtime, fetchTickets]);

  /**
   * Initial fetch on mount
   */
  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  /**
   * Auto-refresh interval (optional, usually replaced by realtime)
   */
  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(() => {
      fetchTickets();
    }, REFRESH_INTERVAL);

    return () => clearInterval(interval);
  }, [autoRefresh, fetchTickets]);

  return {
    tickets,
    loading,
    error,
    refetch: fetchTickets,
  };
}
