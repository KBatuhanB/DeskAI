/**
 * Custom Hook: useTickets
 * 
 * Manages ticket fetching, filtering, and real-time updates.
 * 
 * Features:
 * - Client-side data fetching
 * - Loading and error states
 * - Automatic refresh on interval
 * - Filter support
 */

'use client';

import { useState, useEffect, useCallback } from 'react';
import { Ticket, TicketStatus } from '@/types/ticket';
import { REFRESH_INTERVAL } from '@/config/constants';

interface UseTicketsOptions {
  status?: TicketStatus;
  limit?: number;
  autoRefresh?: boolean;
}

interface UseTicketsReturn {
  tickets: Ticket[];
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

/**
 * Hook for managing tickets list
 * 
 * @param options - Configuration options
 * @returns Tickets data and loading states
 * 
 * @example
 * ```tsx
 * const { tickets, loading, error, refetch } = useTickets({ 
 *   status: 'open',
 *   autoRefresh: true 
 * });
 * ```
 */
export function useTickets(options: UseTicketsOptions = {}): UseTicketsReturn {
  const { status, limit = 50, autoRefresh = false } = options;

  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  /**
   * Fetch tickets from API
   */
  const fetchTickets = useCallback(async () => {
    try {
      setLoading(true);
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

      setTickets(data.data || []);
    } catch (err: any) {
      console.error('[useTickets] Error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [status, limit]);

  /**
   * Initial fetch on mount
   */
  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  /**
   * Auto-refresh interval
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
