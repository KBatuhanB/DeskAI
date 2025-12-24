/**
 * Dashboard Filters Tests
 * 
 * Comprehensive unit tests for the useDashboardFilters hook
 * and applyFiltersToTickets utility function.
 * 
 * @module tests/unit/dashboard-filters.test
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { 
  useDashboardFilters, 
  applyFiltersToTickets,
} from '@/hooks/useDashboardFilters';
import { DEFAULT_FILTERS } from '@/types/dashboard';
import type { DashboardFilters, DateRangePreset } from '@/types/dashboard';
import type { Ticket } from '@/types/ticket';

// ============================================================================
// TEST DATA
// ============================================================================

const createMockTicket = (overrides = {}): Ticket => ({
  id: 'TKT-001',
  customer_name: 'John Doe',
  customer_email: 'john@example.com',
  message_text: 'Need help with my order',
  status: 'open' as const,
  ai_sentiment: 'neutral' as const,
  ai_priority: 'normal' as const,
  created_at: '2024-01-15T10:30:00Z',
  resolved_at: null,
  ai_suggested_reply: null,
  ...overrides,
});

const mockTickets: Ticket[] = [
  createMockTicket({ 
    id: 'TKT-001', 
    customer_name: 'Alice Turner',
    message_text: 'Order not received',
    status: 'open',
    ai_sentiment: 'angry',
    ai_priority: 'urgent',
    created_at: '2024-01-15T10:00:00Z',
  }),
  createMockTicket({ 
    id: 'TKT-002', 
    customer_name: 'Bob Smith',
    message_text: 'Question about shipping',
    status: 'in_progress',
    ai_sentiment: 'neutral',
    ai_priority: 'normal',
    created_at: '2024-01-14T09:00:00Z',
  }),
  createMockTicket({ 
    id: 'TKT-003', 
    customer_name: 'Carol Davis',
    message_text: 'Thanks for the fast delivery!',
    status: 'closed',
    ai_sentiment: 'satisfied',
    ai_priority: 'low',
    created_at: '2024-01-13T08:00:00Z',
  }),
  createMockTicket({ 
    id: 'TKT-004', 
    customer_name: 'David Lee',
    message_text: 'Urgent delivery request',
    status: 'open',
    ai_sentiment: 'potential',
    ai_priority: 'high',
    created_at: '2024-01-12T07:00:00Z',
  }),
  createMockTicket({ 
    id: 'TKT-005', 
    customer_name: 'Emma Wilson',
    message_text: 'Package damaged',
    status: 'in_progress',
    ai_sentiment: 'angry',
    ai_priority: 'urgent',
    created_at: '2024-01-11T06:00:00Z',
  }),
];

// ============================================================================
// HOOK TESTS - useDashboardFilters
// ============================================================================

describe('useDashboardFilters Hook', () => {
  describe('Initialization', () => {
    // Happy Path
    it('should initialize with default filters', () => {
      const { result } = renderHook(() => useDashboardFilters());
      
      expect(result.current.filters).toEqual(DEFAULT_FILTERS);
    });

    it('should initialize with provided initial filters', () => {
      const initialFilters = { status: 'open' as const };
      const { result } = renderHook(() => useDashboardFilters(initialFilters));
      
      expect(result.current.filters.status).toBe('open');
      expect(result.current.filters.searchQuery).toBe(''); // Other defaults preserved
    });

    it('should return hasActiveFilters as false initially', () => {
      const { result } = renderHook(() => useDashboardFilters());
      
      expect(result.current.hasActiveFilters).toBe(false);
    });

    it('should return activeFilterCount as 0 initially', () => {
      const { result } = renderHook(() => useDashboardFilters());
      
      expect(result.current.activeFilterCount).toBe(0);
    });
  });

  describe('setFilter', () => {
    // Happy Path
    it('should update status filter', () => {
      const { result } = renderHook(() => useDashboardFilters());
      
      act(() => {
        result.current.setFilter('status', 'open');
      });
      
      expect(result.current.filters.status).toBe('open');
    });

    it('should update sentiment filter', () => {
      const { result } = renderHook(() => useDashboardFilters());
      
      act(() => {
        result.current.setFilter('sentiment', 'angry');
      });
      
      expect(result.current.filters.sentiment).toBe('angry');
    });

    it('should update priority filter', () => {
      const { result } = renderHook(() => useDashboardFilters());
      
      act(() => {
        result.current.setFilter('priority', 'urgent');
      });
      
      expect(result.current.filters.priority).toBe('urgent');
    });

    it('should update searchQuery filter', () => {
      const { result } = renderHook(() => useDashboardFilters());
      
      act(() => {
        result.current.setFilter('searchQuery', 'test query');
      });
      
      expect(result.current.filters.searchQuery).toBe('test query');
    });

    it('should update dateRange filter', () => {
      const { result } = renderHook(() => useDashboardFilters());
      const dateRange = {
        from: new Date('2024-01-01'),
        to: new Date('2024-01-31'),
      };
      
      act(() => {
        result.current.setFilter('dateRange', dateRange);
      });
      
      expect(result.current.filters.dateRange).toEqual(dateRange);
    });

    // Security - XSS Prevention
    it('should sanitize searchQuery input', () => {
      const { result } = renderHook(() => useDashboardFilters());
      
      act(() => {
        result.current.setFilter('searchQuery', '<script>alert(1)</script>');
      });
      
      // Should be sanitized (no script tags)
      expect(result.current.filters.searchQuery).not.toContain('<script>');
    });

    it('should truncate long searchQuery', () => {
      const { result } = renderHook(() => useDashboardFilters());
      const longQuery = 'a'.repeat(300);
      
      act(() => {
        result.current.setFilter('searchQuery', longQuery);
      });
      
      expect(result.current.filters.searchQuery.length).toBeLessThanOrEqual(200);
    });
  });

  describe('setFilters (batch update)', () => {
    it('should update multiple filters at once', () => {
      const { result } = renderHook(() => useDashboardFilters());
      
      act(() => {
        result.current.setFilters({
          status: 'open',
          priority: 'urgent',
          searchQuery: 'test',
        });
      });
      
      expect(result.current.filters.status).toBe('open');
      expect(result.current.filters.priority).toBe('urgent');
      expect(result.current.filters.searchQuery).toBe('test');
    });

    it('should sanitize searchQuery in batch update', () => {
      const { result } = renderHook(() => useDashboardFilters());
      
      act(() => {
        result.current.setFilters({
          searchQuery: '<img onerror="alert(1)">',
        });
      });
      
      expect(result.current.filters.searchQuery).not.toContain('<img');
    });
  });

  describe('resetFilters', () => {
    it('should reset all filters to defaults', () => {
      const { result } = renderHook(() => useDashboardFilters());
      
      // Set some filters first
      act(() => {
        result.current.setFilters({
          status: 'open',
          priority: 'urgent',
          searchQuery: 'test',
          sentiment: 'angry',
        });
      });
      
      // Then reset
      act(() => {
        result.current.resetFilters();
      });
      
      expect(result.current.filters).toEqual(DEFAULT_FILTERS);
    });

    it('should reset hasActiveFilters to false', () => {
      const { result } = renderHook(() => useDashboardFilters());
      
      act(() => {
        result.current.setFilter('status', 'open');
      });
      
      expect(result.current.hasActiveFilters).toBe(true);
      
      act(() => {
        result.current.resetFilters();
      });
      
      expect(result.current.hasActiveFilters).toBe(false);
    });

    it('should reset activeFilterCount to 0', () => {
      const { result } = renderHook(() => useDashboardFilters());
      
      act(() => {
        result.current.setFilters({
          status: 'open',
          priority: 'urgent',
        });
      });
      
      expect(result.current.activeFilterCount).toBe(2);
      
      act(() => {
        result.current.resetFilters();
      });
      
      expect(result.current.activeFilterCount).toBe(0);
    });
  });

  describe('setDatePreset', () => {
    beforeEach(() => {
      // Mock current date
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2024-01-20T12:00:00Z'));
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('should set "today" preset correctly', () => {
      const { result } = renderHook(() => useDashboardFilters());
      
      act(() => {
        result.current.setDatePreset('today');
      });
      
      const { from, to } = result.current.filters.dateRange;
      expect(from).toBeDefined();
      expect(to).toBeDefined();
      
      // Should be same day
      if (from && to) {
        expect(from.getDate()).toBe(20);
        expect(to.getDate()).toBe(20);
      }
    });

    it('should set "yesterday" preset correctly', () => {
      const { result } = renderHook(() => useDashboardFilters());
      
      act(() => {
        result.current.setDatePreset('yesterday');
      });
      
      const { from, to } = result.current.filters.dateRange;
      if (from && to) {
        expect(from.getDate()).toBe(19);
        expect(to.getDate()).toBe(19);
      }
    });

    it('should set "last_7_days" preset correctly', () => {
      const { result } = renderHook(() => useDashboardFilters());
      
      act(() => {
        result.current.setDatePreset('last_7_days');
      });
      
      const { from, to } = result.current.filters.dateRange;
      if (from && to) {
        expect(from.getDate()).toBe(14); // 20 - 6 = 14
        expect(to.getDate()).toBe(20);
      }
    });

    it('should set "last_30_days" preset correctly', () => {
      const { result } = renderHook(() => useDashboardFilters());
      
      act(() => {
        result.current.setDatePreset('last_30_days');
      });
      
      const { from } = result.current.filters.dateRange;
      expect(from).toBeDefined();
    });

    it('should set "this_month" preset correctly', () => {
      const { result } = renderHook(() => useDashboardFilters());
      
      act(() => {
        result.current.setDatePreset('this_month');
      });
      
      const { from } = result.current.filters.dateRange;
      if (from) {
        expect(from.getDate()).toBe(1); // First day of month
        expect(from.getMonth()).toBe(0); // January
      }
    });

    it('should set "last_month" preset correctly', () => {
      const { result } = renderHook(() => useDashboardFilters());
      
      act(() => {
        result.current.setDatePreset('last_month');
      });
      
      const { from, to } = result.current.filters.dateRange;
      if (from && to) {
        expect(from.getMonth()).toBe(11); // December (previous month)
        expect(to.getMonth()).toBe(11);
      }
    });

    it('should clear date range for "custom" preset', () => {
      const { result } = renderHook(() => useDashboardFilters());
      
      // First set a preset
      act(() => {
        result.current.setDatePreset('today');
      });
      
      // Then set custom
      act(() => {
        result.current.setDatePreset('custom');
      });
      
      expect(result.current.filters.dateRange.from).toBeNull();
      expect(result.current.filters.dateRange.to).toBeNull();
    });
  });

  describe('hasActiveFilters', () => {
    it('should be true when status is not "all"', () => {
      const { result } = renderHook(() => useDashboardFilters());
      
      act(() => {
        result.current.setFilter('status', 'open');
      });
      
      expect(result.current.hasActiveFilters).toBe(true);
    });

    it('should be true when sentiment is not "all"', () => {
      const { result } = renderHook(() => useDashboardFilters());
      
      act(() => {
        result.current.setFilter('sentiment', 'angry');
      });
      
      expect(result.current.hasActiveFilters).toBe(true);
    });

    it('should be true when priority is not "all"', () => {
      const { result } = renderHook(() => useDashboardFilters());
      
      act(() => {
        result.current.setFilter('priority', 'urgent');
      });
      
      expect(result.current.hasActiveFilters).toBe(true);
    });

    it('should be true when searchQuery has value', () => {
      const { result } = renderHook(() => useDashboardFilters());
      
      act(() => {
        result.current.setFilter('searchQuery', 'test');
      });
      
      expect(result.current.hasActiveFilters).toBe(true);
    });

    it('should be true when dateRange has from date', () => {
      const { result } = renderHook(() => useDashboardFilters());
      
      act(() => {
        result.current.setFilter('dateRange', {
          from: new Date(),
          to: null,
        });
      });
      
      expect(result.current.hasActiveFilters).toBe(true);
    });

    it('should be true when dateRange has to date', () => {
      const { result } = renderHook(() => useDashboardFilters());
      
      act(() => {
        result.current.setFilter('dateRange', {
          from: null,
          to: new Date(),
        });
      });
      
      expect(result.current.hasActiveFilters).toBe(true);
    });

    it('should be false when all filters are default', () => {
      const { result } = renderHook(() => useDashboardFilters());
      
      expect(result.current.hasActiveFilters).toBe(false);
    });
  });

  describe('activeFilterCount', () => {
    it('should count each active filter', () => {
      const { result } = renderHook(() => useDashboardFilters());
      
      act(() => {
        result.current.setFilters({
          status: 'open',
          sentiment: 'angry',
          priority: 'urgent',
          searchQuery: 'test',
        });
      });
      
      expect(result.current.activeFilterCount).toBe(4);
    });

    it('should count date range as one filter', () => {
      const { result } = renderHook(() => useDashboardFilters());
      
      act(() => {
        result.current.setFilter('dateRange', {
          from: new Date('2024-01-01'),
          to: new Date('2024-01-31'),
        });
      });
      
      expect(result.current.activeFilterCount).toBe(1);
    });

    it('should return 0 when no filters are active', () => {
      const { result } = renderHook(() => useDashboardFilters());
      
      expect(result.current.activeFilterCount).toBe(0);
    });
  });
});

// ============================================================================
// FILTER APPLICATION TESTS - applyFiltersToTickets
// ============================================================================

describe('applyFiltersToTickets', () => {
  describe('Status Filter', () => {
    // Happy Path
    it('should filter by open status', () => {
      const filters: DashboardFilters = {
        ...DEFAULT_FILTERS,
        status: 'open',
      };
      
      const result = applyFiltersToTickets(mockTickets, filters);
      
      expect(result.every(t => t.status === 'open')).toBe(true);
      expect(result.length).toBe(2); // TKT-001 and TKT-004
    });

    it('should filter by in_progress status', () => {
      const filters: DashboardFilters = {
        ...DEFAULT_FILTERS,
        status: 'in_progress',
      };
      
      const result = applyFiltersToTickets(mockTickets, filters);
      
      expect(result.every(t => t.status === 'in_progress')).toBe(true);
      expect(result.length).toBe(2); // TKT-002 and TKT-005
    });

    it('should filter by closed status', () => {
      const filters: DashboardFilters = {
        ...DEFAULT_FILTERS,
        status: 'closed',
      };
      
      const result = applyFiltersToTickets(mockTickets, filters);
      
      expect(result.every(t => t.status === 'closed')).toBe(true);
      expect(result.length).toBe(1); // TKT-003
    });

    it('should return all when status is "all"', () => {
      const filters: DashboardFilters = {
        ...DEFAULT_FILTERS,
        status: 'all',
      };
      
      const result = applyFiltersToTickets(mockTickets, filters);
      
      expect(result.length).toBe(mockTickets.length);
    });
  });

  describe('Sentiment Filter', () => {
    it('should filter by angry sentiment', () => {
      const filters: DashboardFilters = {
        ...DEFAULT_FILTERS,
        sentiment: 'angry',
      };
      
      const result = applyFiltersToTickets(mockTickets, filters);
      
      expect(result.every(t => t.ai_sentiment === 'angry')).toBe(true);
      expect(result.length).toBe(2); // TKT-001 and TKT-005
    });

    it('should filter by satisfied sentiment', () => {
      const filters: DashboardFilters = {
        ...DEFAULT_FILTERS,
        sentiment: 'satisfied',
      };
      
      const result = applyFiltersToTickets(mockTickets, filters);
      
      expect(result.length).toBe(1); // TKT-003
    });

    it('should filter by neutral sentiment', () => {
      const filters: DashboardFilters = {
        ...DEFAULT_FILTERS,
        sentiment: 'neutral',
      };
      
      const result = applyFiltersToTickets(mockTickets, filters);
      
      expect(result.length).toBe(1); // TKT-002
    });

    it('should filter by potential sentiment', () => {
      const filters: DashboardFilters = {
        ...DEFAULT_FILTERS,
        sentiment: 'potential',
      };
      
      const result = applyFiltersToTickets(mockTickets, filters);
      
      expect(result.length).toBe(1); // TKT-004
    });
  });

  describe('Priority Filter', () => {
    it('should filter by urgent priority', () => {
      const filters: DashboardFilters = {
        ...DEFAULT_FILTERS,
        priority: 'urgent',
      };
      
      const result = applyFiltersToTickets(mockTickets, filters);
      
      expect(result.every(t => t.ai_priority === 'urgent')).toBe(true);
      expect(result.length).toBe(2); // TKT-001 and TKT-005
    });

    it('should filter by high priority', () => {
      const filters: DashboardFilters = {
        ...DEFAULT_FILTERS,
        priority: 'high',
      };
      
      const result = applyFiltersToTickets(mockTickets, filters);
      
      expect(result.length).toBe(1); // TKT-004
    });

    it('should filter by normal priority', () => {
      const filters: DashboardFilters = {
        ...DEFAULT_FILTERS,
        priority: 'normal',
      };
      
      const result = applyFiltersToTickets(mockTickets, filters);
      
      expect(result.length).toBe(1); // TKT-002
    });

    it('should filter by low priority', () => {
      const filters: DashboardFilters = {
        ...DEFAULT_FILTERS,
        priority: 'low',
      };
      
      const result = applyFiltersToTickets(mockTickets, filters);
      
      expect(result.length).toBe(1); // TKT-003
    });
  });

  describe('Search Query Filter', () => {
    // Happy Path
    it('should search in customer_name (case-insensitive)', () => {
      const filters: DashboardFilters = {
        ...DEFAULT_FILTERS,
        searchQuery: 'alice',
      };
      
      const result = applyFiltersToTickets(mockTickets, filters);
      
      expect(result.length).toBe(1);
      expect(result[0].customer_name).toBe('Alice Turner');
    });

    it('should search in message_text', () => {
      const filters: DashboardFilters = {
        ...DEFAULT_FILTERS,
        searchQuery: 'delivery',
      };
      
      const result = applyFiltersToTickets(mockTickets, filters);
      
      expect(result.length).toBe(2); // 'fast delivery' and 'Urgent delivery'
    });

    it('should be case-insensitive', () => {
      const filters: DashboardFilters = {
        ...DEFAULT_FILTERS,
        searchQuery: 'URGENT',
      };
      
      const result = applyFiltersToTickets(mockTickets, filters);
      
      expect(result.length).toBe(1); // 'Urgent delivery request'
    });

    it('should return all when searchQuery is empty', () => {
      const filters: DashboardFilters = {
        ...DEFAULT_FILTERS,
        searchQuery: '',
      };
      
      const result = applyFiltersToTickets(mockTickets, filters);
      
      expect(result.length).toBe(mockTickets.length);
    });

    // Edge Cases
    it('should handle partial matches', () => {
      const filters: DashboardFilters = {
        ...DEFAULT_FILTERS,
        searchQuery: 'ship',
      };
      
      const result = applyFiltersToTickets(mockTickets, filters);
      
      expect(result.some(t => t.message_text.toLowerCase().includes('ship'))).toBe(true);
    });

    it('should return empty array when no matches', () => {
      const filters: DashboardFilters = {
        ...DEFAULT_FILTERS,
        searchQuery: 'nonexistent query xyz123',
      };
      
      const result = applyFiltersToTickets(mockTickets, filters);
      
      expect(result.length).toBe(0);
    });
  });

  describe('Date Range Filter', () => {
    it('should filter by from date', () => {
      const filters: DashboardFilters = {
        ...DEFAULT_FILTERS,
        dateRange: {
          from: new Date('2024-01-14T00:00:00Z'),
          to: null,
        },
      };
      
      const result = applyFiltersToTickets(mockTickets, filters);
      
      // Should include TKT-001 (Jan 15) and TKT-002 (Jan 14)
      expect(result.length).toBe(2);
    });

    it('should filter by to date', () => {
      const filters: DashboardFilters = {
        ...DEFAULT_FILTERS,
        dateRange: {
          from: null,
          to: new Date('2024-01-12T23:59:59Z'),
        },
      };
      
      const result = applyFiltersToTickets(mockTickets, filters);
      
      // Should include TKT-004 (Jan 12) and TKT-005 (Jan 11)
      expect(result.length).toBe(2);
    });

    it('should filter by date range (from and to)', () => {
      const filters: DashboardFilters = {
        ...DEFAULT_FILTERS,
        dateRange: {
          from: new Date('2024-01-13T00:00:00Z'),
          to: new Date('2024-01-14T23:59:59Z'),
        },
      };
      
      const result = applyFiltersToTickets(mockTickets, filters);
      
      // Should include TKT-002 (Jan 14) and TKT-003 (Jan 13)
      expect(result.length).toBe(2);
    });

    it('should include all when date range is null', () => {
      const filters: DashboardFilters = {
        ...DEFAULT_FILTERS,
        dateRange: { from: null, to: null },
      };
      
      const result = applyFiltersToTickets(mockTickets, filters);
      
      expect(result.length).toBe(mockTickets.length);
    });
  });

  describe('Combined Filters', () => {
    it('should apply multiple filters together', () => {
      const filters: DashboardFilters = {
        ...DEFAULT_FILTERS,
        status: 'open',
        sentiment: 'angry',
      };
      
      const result = applyFiltersToTickets(mockTickets, filters);
      
      // TKT-001: open + angry
      expect(result.length).toBe(1);
      expect(result[0].id).toBe('TKT-001');
    });

    it('should apply all filters together', () => {
      const filters: DashboardFilters = {
        status: 'in_progress',
        sentiment: 'angry',
        priority: 'urgent',
        searchQuery: 'damaged',
        dateRange: { from: null, to: null },
      };
      
      const result = applyFiltersToTickets(mockTickets, filters);
      
      // TKT-005: in_progress + angry + urgent + 'damaged' in message
      expect(result.length).toBe(1);
      expect(result[0].id).toBe('TKT-005');
    });

    it('should return empty when no tickets match all filters', () => {
      const filters: DashboardFilters = {
        ...DEFAULT_FILTERS,
        status: 'closed',
        sentiment: 'angry', // No closed ticket is angry
      };
      
      const result = applyFiltersToTickets(mockTickets, filters);
      
      expect(result.length).toBe(0);
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty ticket array', () => {
      const filters: DashboardFilters = {
        ...DEFAULT_FILTERS,
        status: 'open',
      };
      
      const result = applyFiltersToTickets([], filters);
      
      expect(result).toEqual([]);
    });

    it('should handle tickets with null ai_sentiment', () => {
      const ticketsWithNull = [
        createMockTicket({ ai_sentiment: null }),
      ];
      
      const filters: DashboardFilters = {
        ...DEFAULT_FILTERS,
        sentiment: 'angry',
      };
      
      const result = applyFiltersToTickets(ticketsWithNull, filters);
      
      expect(result.length).toBe(0);
    });

    it('should handle tickets with null ai_priority', () => {
      const ticketsWithNull = [
        createMockTicket({ ai_priority: null }),
      ];
      
      const filters: DashboardFilters = {
        ...DEFAULT_FILTERS,
        priority: 'urgent',
      };
      
      const result = applyFiltersToTickets(ticketsWithNull, filters);
      
      expect(result.length).toBe(0);
    });

    it('should preserve original array (immutability)', () => {
      const originalLength = mockTickets.length;
      const filters: DashboardFilters = {
        ...DEFAULT_FILTERS,
        status: 'open',
      };
      
      applyFiltersToTickets(mockTickets, filters);
      
      expect(mockTickets.length).toBe(originalLength);
    });

    it('should handle special characters in search', () => {
      const filters: DashboardFilters = {
        ...DEFAULT_FILTERS,
        searchQuery: 'test & query',
      };
      
      const result = applyFiltersToTickets(mockTickets, filters);
      
      // Should not throw, return empty array
      expect(Array.isArray(result)).toBe(true);
    });
  });
});

// ============================================================================
// PERFORMANCE TESTS
// ============================================================================

describe('Performance', () => {
  it('should filter large dataset efficiently', () => {
    // Create 10,000 tickets
    const largeDataset = Array.from({ length: 10000 }, (_, i) => 
      createMockTicket({ 
        id: `TKT-${i}`,
        status: ['open', 'in_progress', 'closed'][i % 3] as any,
        ai_sentiment: ['angry', 'neutral', 'satisfied', 'potential'][i % 4] as any,
      })
    );
    
    const filters: DashboardFilters = {
      ...DEFAULT_FILTERS,
      status: 'open',
      sentiment: 'angry',
    };
    
    const start = performance.now();
    const result = applyFiltersToTickets(largeDataset, filters);
    const end = performance.now();
    
    // Should complete in under 100ms
    expect(end - start).toBeLessThan(100);
    expect(result.length).toBeGreaterThan(0);
  });

  it('should handle rapid filter changes', () => {
    const { result } = renderHook(() => useDashboardFilters());
    
    const start = performance.now();
    
    for (let i = 0; i < 100; i++) {
      act(() => {
        result.current.setFilter('status', i % 2 === 0 ? 'open' : 'closed');
        result.current.setFilter('searchQuery', `query-${i}`);
      });
    }
    
    const end = performance.now();
    
    // Should complete in under 500ms
    expect(end - start).toBeLessThan(500);
  });
});
