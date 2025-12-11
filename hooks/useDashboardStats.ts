/**
 * Custom Hook: useDashboardStats
 * 
 * Fetches and manages dashboard statistics.
 * 
 * Features:
 * - Auto-refresh support
 * - Loading states
 * - Error handling
 */

'use client';

import { useState, useEffect, useCallback } from 'react';
import { DashboardStats } from '@/types/api';
import { REFRESH_INTERVAL } from '@/config/constants';

interface UseDashboardStatsOptions {
  autoRefresh?: boolean;
}

interface UseDashboardStatsReturn {
  stats: DashboardStats | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

/**
 * Hook for fetching dashboard statistics
 * 
 * @param options - Configuration options
 * @returns Stats data and loading states
 * 
 * @example
 * ```tsx
 * const { stats, loading, error } = useDashboardStats({ autoRefresh: true });
 * ```
 */
export function useDashboardStats(
  options: UseDashboardStatsOptions = {}
): UseDashboardStatsReturn {
  const { autoRefresh = false } = options;

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  /**
   * Fetch dashboard stats from API
   */
  const fetchStats = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch('/api/stats');
      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Failed to fetch statistics');
      }

      setStats(data.data);
    } catch (err: any) {
      console.error('[useDashboardStats] Error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Initial fetch on mount
   */
  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  /**
   * Auto-refresh interval
   */
  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(() => {
      fetchStats();
    }, REFRESH_INTERVAL);

    return () => clearInterval(interval);
  }, [autoRefresh, fetchStats]);

  return {
    stats,
    loading,
    error,
    refetch: fetchStats,
  };
}
