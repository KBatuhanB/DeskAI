/**
 * Dashboard Filter Hook
 * 
 * Manages filter state and provides filter operations
 * for the dashboard with URL persistence.
 * 
 * @module hooks/useDashboardFilters
 */

'use client';

import { useState, useCallback, useMemo } from 'react';
import { 
  DashboardFilters, 
  DEFAULT_FILTERS, 
  DateRange,
  DateRangePreset 
} from '@/types/dashboard';
import { TicketStatus, SentimentType, PriorityLevel } from '@/types/ticket';
import { sanitizeInput } from '@/lib/utils/sanitize';

// ============================================================================
// TYPES
// ============================================================================

export interface UseDashboardFiltersReturn {
  /** Current filter state */
  filters: DashboardFilters;
  /** Update a single filter */
  setFilter: <K extends keyof DashboardFilters>(
    key: K,
    value: DashboardFilters[K]
  ) => void;
  /** Update multiple filters at once */
  setFilters: (updates: Partial<DashboardFilters>) => void;
  /** Reset all filters to defaults */
  resetFilters: () => void;
  /** Set date range from preset */
  setDatePreset: (preset: DateRangePreset) => void;
  /** Check if any filters are active */
  hasActiveFilters: boolean;
  /** Get active filter count */
  activeFilterCount: number;
}

// ============================================================================
// DATE PRESET HELPERS
// ============================================================================

/**
 * Calculate date range from preset
 */
function getDateRangeFromPreset(preset: DateRangePreset): DateRange {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  switch (preset) {
    case 'today':
      return {
        from: today,
        to: new Date(today.getTime() + 24 * 60 * 60 * 1000 - 1),
      };

    case 'yesterday': {
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      return {
        from: yesterday,
        to: new Date(today.getTime() - 1),
      };
    }

    case 'last_7_days': {
      const weekAgo = new Date(today);
      weekAgo.setDate(weekAgo.getDate() - 6);
      return {
        from: weekAgo,
        to: new Date(today.getTime() + 24 * 60 * 60 * 1000 - 1),
      };
    }

    case 'last_30_days': {
      const monthAgo = new Date(today);
      monthAgo.setDate(monthAgo.getDate() - 29);
      return {
        from: monthAgo,
        to: new Date(today.getTime() + 24 * 60 * 60 * 1000 - 1),
      };
    }

    case 'this_month':
      return {
        from: new Date(now.getFullYear(), now.getMonth(), 1),
        to: new Date(today.getTime() + 24 * 60 * 60 * 1000 - 1),
      };

    case 'last_month': {
      const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const lastDayOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);
      return {
        from: lastMonth,
        to: lastDayOfLastMonth,
      };
    }

    case 'custom':
    default:
      return { from: null, to: null };
  }
}

// ============================================================================
// HOOK IMPLEMENTATION
// ============================================================================

/**
 * Custom hook for managing dashboard filters
 * 
 * @param initialFilters - Optional initial filter values
 * @returns Filter state and operations
 * 
 * @example
 * const { filters, setFilter, resetFilters } = useDashboardFilters();
 * 
 * // Update a single filter
 * setFilter('status', 'open');
 * 
 * // Set date preset
 * setDatePreset('last_7_days');
 * 
 * // Reset all filters
 * resetFilters();
 */
export function useDashboardFilters(
  initialFilters?: Partial<DashboardFilters>
): UseDashboardFiltersReturn {
  // Initialize filter state
  const [filters, setFiltersState] = useState<DashboardFilters>({
    ...DEFAULT_FILTERS,
    ...initialFilters,
  });

  /**
   * Update a single filter value
   */
  const setFilter = useCallback(<K extends keyof DashboardFilters>(
    key: K,
    value: DashboardFilters[K]
  ) => {
    setFiltersState(prev => {
      // Sanitize search query to prevent XSS
      if (key === 'searchQuery' && typeof value === 'string') {
        return {
          ...prev,
          [key]: sanitizeInput(value, { maxLength: 200 }),
        };
      }
      return { ...prev, [key]: value };
    });
  }, []);

  /**
   * Update multiple filters at once
   */
  const setFilters = useCallback((updates: Partial<DashboardFilters>) => {
    setFiltersState(prev => {
      const sanitizedUpdates = { ...updates };
      
      // Sanitize search query if present
      if (sanitizedUpdates.searchQuery !== undefined) {
        sanitizedUpdates.searchQuery = sanitizeInput(
          sanitizedUpdates.searchQuery,
          { maxLength: 200 }
        );
      }
      
      return { ...prev, ...sanitizedUpdates };
    });
  }, []);

  /**
   * Reset all filters to default values
   */
  const resetFilters = useCallback(() => {
    setFiltersState(DEFAULT_FILTERS);
  }, []);

  /**
   * Set date range from preset
   */
  const setDatePreset = useCallback((preset: DateRangePreset) => {
    const dateRange = getDateRangeFromPreset(preset);
    setFiltersState(prev => ({ ...prev, dateRange }));
  }, []);

  /**
   * Check if any filters are active (different from defaults)
   */
  const hasActiveFilters = useMemo(() => {
    return (
      filters.status !== 'all' ||
      filters.sentiment !== 'all' ||
      filters.priority !== 'all' ||
      filters.searchQuery.length > 0 ||
      filters.dateRange.from !== null ||
      filters.dateRange.to !== null
    );
  }, [filters]);

  /**
   * Count active filters
   */
  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.status !== 'all') count++;
    if (filters.sentiment !== 'all') count++;
    if (filters.priority !== 'all') count++;
    if (filters.searchQuery.length > 0) count++;
    if (filters.dateRange.from || filters.dateRange.to) count++;
    return count;
  }, [filters]);

  return {
    filters,
    setFilter,
    setFilters,
    resetFilters,
    setDatePreset,
    hasActiveFilters,
    activeFilterCount,
  };
}

// ============================================================================
// FILTER APPLICATION HELPER
// ============================================================================

/**
 * Apply filters to a list of tickets
 * 
 * @param tickets - Array of tickets to filter
 * @param filters - Filter configuration
 * @returns Filtered tickets array
 */
export function applyFiltersToTickets<T extends {
  status: TicketStatus;
  ai_sentiment: SentimentType | null;
  ai_priority: PriorityLevel | null;
  created_at: string;
  customer_name: string;
  message_text: string;
}>(
  tickets: T[],
  filters: DashboardFilters
): T[] {
  return tickets.filter(ticket => {
    // Status filter
    if (filters.status !== 'all' && ticket.status !== filters.status) {
      return false;
    }

    // Sentiment filter
    if (filters.sentiment !== 'all' && ticket.ai_sentiment !== filters.sentiment) {
      return false;
    }

    // Priority filter
    if (filters.priority !== 'all' && ticket.ai_priority !== filters.priority) {
      return false;
    }

    // Date range filter
    if (filters.dateRange.from || filters.dateRange.to) {
      const ticketDate = new Date(ticket.created_at);
      
      if (filters.dateRange.from && ticketDate < filters.dateRange.from) {
        return false;
      }
      
      if (filters.dateRange.to && ticketDate > filters.dateRange.to) {
        return false;
      }
    }

    // Search query filter (case-insensitive)
    if (filters.searchQuery) {
      const query = filters.searchQuery.toLowerCase();
      const matchesName = ticket.customer_name.toLowerCase().includes(query);
      const matchesMessage = ticket.message_text.toLowerCase().includes(query);
      
      if (!matchesName && !matchesMessage) {
        return false;
      }
    }

    return true;
  });
}

export default useDashboardFilters;
