/**
 * Dashboard Filter Bar Component
 * 
 * Comprehensive filter bar for dashboard with date range,
 * status, sentiment, priority filters and search.
 * 
 * @component
 */

'use client';

import * as React from 'react';
import { 
  Search, 
  Filter, 
  X, 
  Calendar,
  ChevronDown,
  RotateCcw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { 
  DashboardFilters, 
  DateRangePreset,
  DateRange,
} from '@/types/dashboard';
import { TicketStatus, SentimentType, PriorityLevel } from '@/types/ticket';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';

// ============================================================================
// TYPES
// ============================================================================

export interface FilterBarProps {
  /** Current filter state */
  filters: DashboardFilters;
  /** Callback when a filter changes */
  onFilterChange: <K extends keyof DashboardFilters>(
    key: K,
    value: DashboardFilters[K]
  ) => void;
  /** Callback when date preset is selected */
  onDatePreset: (preset: DateRangePreset) => void;
  /** Callback to reset all filters */
  onReset: () => void;
  /** Number of active filters */
  activeFilterCount: number;
  /** Whether any filters are active */
  hasActiveFilters: boolean;
  /** Optional className */
  className?: string;
}

// ============================================================================
// FILTER OPTIONS
// ============================================================================

const STATUS_OPTIONS: Array<{ value: TicketStatus | 'all'; label: string }> = [
  { value: 'all', label: 'All Status' },
  { value: 'open', label: 'Open' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'closed', label: 'Closed' },
];

const SENTIMENT_OPTIONS: Array<{ value: SentimentType | 'all'; label: string }> = [
  { value: 'all', label: 'All Sentiment' },
  { value: 'angry', label: 'Angry' },
  { value: 'neutral', label: 'Neutral' },
  { value: 'satisfied', label: 'Satisfied' },
  { value: 'potential', label: 'Potential' },
];

const PRIORITY_OPTIONS: Array<{ value: PriorityLevel | 'all'; label: string }> = [
  { value: 'all', label: 'All Priority' },
  { value: 'urgent', label: 'Urgent' },
  { value: 'high', label: 'High' },
  { value: 'normal', label: 'Normal' },
  { value: 'low', label: 'Low' },
];

const DATE_PRESETS: Array<{ value: DateRangePreset; label: string }> = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'last_7_days', label: 'Last 7 Days' },
  { value: 'last_30_days', label: 'Last 30 Days' },
  { value: 'this_month', label: 'This Month' },
  { value: 'last_month', label: 'Last Month' },
];

// ============================================================================
// COMPONENT
// ============================================================================

export function FilterBar({
  filters,
  onFilterChange,
  onDatePreset,
  onReset,
  activeFilterCount,
  hasActiveFilters,
  className,
}: FilterBarProps) {
  const [searchValue, setSearchValue] = React.useState(filters.searchQuery);
  const searchTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  // Debounced search
  React.useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    searchTimeoutRef.current = setTimeout(() => {
      onFilterChange('searchQuery', searchValue);
    }, 300);

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [searchValue, onFilterChange]);

  // Format date range for display
  const formatDateRange = (dateRange: DateRange): string => {
    if (!dateRange.from && !dateRange.to) return 'Select dates';
    
    const fromStr = dateRange.from 
      ? format(dateRange.from, 'd MMM', { locale: tr })
      : '';
    const toStr = dateRange.to 
      ? format(dateRange.to, 'd MMM', { locale: tr })
      : '';

    if (fromStr && toStr) return `${fromStr} - ${toStr}`;
    if (fromStr) return `From ${fromStr}`;
    if (toStr) return `To ${toStr}`;
    return 'Select dates';
  };

  return (
    <div className={cn('space-y-4', className)}>
      {/* Main filter row */}
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Search input */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search tickets..."
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            className="pl-9 pr-9"
          />
          {searchValue && (
            <button
              onClick={() => setSearchValue('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Date range selector */}
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" className="min-w-[180px] justify-between">
              <span className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                {formatDateRange(filters.dateRange)}
              </span>
              <ChevronDown className="h-4 w-4 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-48 p-2" align="start">
            <div className="space-y-1">
              {DATE_PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  onClick={() => onDatePreset(preset.value)}
                  className="w-full text-left px-3 py-2 text-sm rounded-md hover:bg-muted transition-colors"
                >
                  {preset.label}
                </button>
              ))}
              <hr className="my-2" />
              <button
                onClick={() => onFilterChange('dateRange', { from: null, to: null })}
                className="w-full text-left px-3 py-2 text-sm text-muted-foreground rounded-md hover:bg-muted transition-colors"
              >
                Clear dates
              </button>
            </div>
          </PopoverContent>
        </Popover>

        {/* Filter dropdowns */}
        <div className="flex gap-2">
          {/* Status filter */}
          <Select
            value={filters.status}
            onValueChange={(value) => 
              onFilterChange('status', value as TicketStatus | 'all')
            }
          >
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Sentiment filter */}
          <Select
            value={filters.sentiment}
            onValueChange={(value) => 
              onFilterChange('sentiment', value as SentimentType | 'all')
            }
          >
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Sentiment" />
            </SelectTrigger>
            <SelectContent>
              {SENTIMENT_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Priority filter */}
          <Select
            value={filters.priority}
            onValueChange={(value) => 
              onFilterChange('priority', value as PriorityLevel | 'all')
            }
          >
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Priority" />
            </SelectTrigger>
            <SelectContent>
              {PRIORITY_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Reset button */}
        {hasActiveFilters && (
          <Button
            variant="ghost"
            onClick={onReset}
            className="text-muted-foreground"
          >
            <RotateCcw className="h-4 w-4 mr-2" />
            Reset
            {activeFilterCount > 0 && (
              <Badge variant="secondary" className="ml-2">
                {activeFilterCount}
              </Badge>
            )}
          </Button>
        )}
      </div>

      {/* Active filters display */}
      {hasActiveFilters && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">Active filters:</span>
          
          {filters.status !== 'all' && (
            <Badge variant="secondary" className="gap-1">
              Status: {filters.status}
              <button
                onClick={() => onFilterChange('status', 'all')}
                className="ml-1 hover:text-destructive"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          )}

          {filters.sentiment !== 'all' && (
            <Badge variant="secondary" className="gap-1">
              Sentiment: {filters.sentiment}
              <button
                onClick={() => onFilterChange('sentiment', 'all')}
                className="ml-1 hover:text-destructive"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          )}

          {filters.priority !== 'all' && (
            <Badge variant="secondary" className="gap-1">
              Priority: {filters.priority}
              <button
                onClick={() => onFilterChange('priority', 'all')}
                className="ml-1 hover:text-destructive"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          )}

          {(filters.dateRange.from || filters.dateRange.to) && (
            <Badge variant="secondary" className="gap-1">
              {formatDateRange(filters.dateRange)}
              <button
                onClick={() => onFilterChange('dateRange', { from: null, to: null })}
                className="ml-1 hover:text-destructive"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          )}

          {filters.searchQuery && (
            <Badge variant="secondary" className="gap-1">
              Search: &quot;{filters.searchQuery.substring(0, 20)}
              {filters.searchQuery.length > 20 ? '...' : ''}&quot;
              <button
                onClick={() => {
                  setSearchValue('');
                  onFilterChange('searchQuery', '');
                }}
                className="ml-1 hover:text-destructive"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          )}
        </div>
      )}
    </div>
  );
}

export default FilterBar;
