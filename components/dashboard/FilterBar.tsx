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
        {/* Search input with modern styling */}
        <div className="relative flex-1 max-w-md group">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground transition-colors group-focus-within:text-primary" />
          <Input
            type="search"
            placeholder="Search tickets..."
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            className="pl-9 pr-9 bg-background/50 border-border/50 focus:border-primary/50 focus:bg-background transition-all"
          />
          {searchValue && (
            <button
              onClick={() => setSearchValue('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors p-0.5 rounded-full hover:bg-muted"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Date range selector */}
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" className="min-w-[180px] justify-between bg-background/50 border-border/50 hover:bg-accent/50 hover:border-primary/30 transition-all">
              <span className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-primary/70" />
                <span className="text-sm">{formatDateRange(filters.dateRange)}</span>
              </span>
              <ChevronDown className="h-4 w-4 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-52 p-2 bg-background/95 backdrop-blur-xl border-border/50" align="start">
            <div className="space-y-1">
              {DATE_PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  onClick={() => onDatePreset(preset.value)}
                  className="w-full text-left px-3 py-2 text-sm rounded-lg hover:bg-primary/10 hover:text-primary transition-colors"
                >
                  {preset.label}
                </button>
              ))}
              <hr className="my-2 border-border/50" />
              <button
                onClick={() => onFilterChange('dateRange', { from: null, to: null })}
                className="w-full text-left px-3 py-2 text-sm text-muted-foreground rounded-lg hover:bg-muted transition-colors"
              >
                Clear dates
              </button>
            </div>
          </PopoverContent>
        </Popover>

        {/* Filter dropdowns with enhanced styling */}
        <div className="flex gap-2">
          {/* Status filter */}
          <Select
            value={filters.status}
            onValueChange={(value) => 
              onFilterChange('status', value as TicketStatus | 'all')
            }
          >
            <SelectTrigger className="w-[140px] bg-background/50 border-border/50 hover:border-primary/30 transition-all">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent className="bg-background/95 backdrop-blur-xl border-border/50">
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
            <SelectTrigger className="w-[140px] bg-background/50 border-border/50 hover:border-primary/30 transition-all">
              <SelectValue placeholder="Sentiment" />
            </SelectTrigger>
            <SelectContent className="bg-background/95 backdrop-blur-xl border-border/50">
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
            <SelectTrigger className="w-[140px] bg-background/50 border-border/50 hover:border-primary/30 transition-all">
              <SelectValue placeholder="Priority" />
            </SelectTrigger>
            <SelectContent className="bg-background/95 backdrop-blur-xl border-border/50">
              {PRIORITY_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Reset button with animation */}
        {hasActiveFilters && (
          <Button
            variant="ghost"
            onClick={onReset}
            className="text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all group"
          >
            <RotateCcw className="h-4 w-4 mr-2 group-hover:rotate-[-360deg] transition-transform duration-500" />
            Reset
            {activeFilterCount > 0 && (
              <Badge variant="secondary" className="ml-2 bg-primary/10 text-primary">
                {activeFilterCount}
              </Badge>
            )}
          </Button>
        )}
      </div>

      {/* Active filters display with enhanced badges */}
      {hasActiveFilters && (
        <div className="flex flex-wrap items-center gap-2 animate-fade-in">
          <span className="text-sm text-muted-foreground flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5" />
            Active filters:
          </span>
          
          {filters.status !== 'all' && (
            <Badge variant="secondary" className="gap-1.5 pl-2 pr-1 py-1 bg-primary/10 text-primary border border-primary/20 hover:bg-primary/20 transition-colors">
              <span className="text-xs">Status:</span> {filters.status}
              <button
                onClick={() => onFilterChange('status', 'all')}
                className="ml-1 hover:bg-primary/20 rounded-full p-0.5 transition-colors"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          )}

          {filters.sentiment !== 'all' && (
            <Badge variant="secondary" className="gap-1.5 pl-2 pr-1 py-1 bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20 hover:bg-purple-500/20 transition-colors">
              <span className="text-xs">Sentiment:</span> {filters.sentiment}
              <button
                onClick={() => onFilterChange('sentiment', 'all')}
                className="ml-1 hover:bg-purple-500/20 rounded-full p-0.5 transition-colors"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          )}

          {filters.priority !== 'all' && (
            <Badge variant="secondary" className="gap-1.5 pl-2 pr-1 py-1 bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/20 hover:bg-orange-500/20 transition-colors">
              <span className="text-xs">Priority:</span> {filters.priority}
              <button
                onClick={() => onFilterChange('priority', 'all')}
                className="ml-1 hover:bg-orange-500/20 rounded-full p-0.5 transition-colors"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          )}

          {(filters.dateRange.from || filters.dateRange.to) && (
            <Badge variant="secondary" className="gap-1.5 pl-2 pr-1 py-1 bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 hover:bg-blue-500/20 transition-colors">
              <Calendar className="w-3 h-3" />
              {formatDateRange(filters.dateRange)}
              <button
                onClick={() => onFilterChange('dateRange', { from: null, to: null })}
                className="ml-1 hover:bg-blue-500/20 rounded-full p-0.5 transition-colors"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          )}

          {filters.searchQuery && (
            <Badge variant="secondary" className="gap-1.5 pl-2 pr-1 py-1 bg-green-500/10 text-green-600 dark:text-green-400 border border-green-500/20 hover:bg-green-500/20 transition-colors">
              <Search className="w-3 h-3" />
              &quot;{filters.searchQuery.substring(0, 20)}
              {filters.searchQuery.length > 20 ? '...' : ''}&quot;
              <button
                onClick={() => {
                  setSearchValue('');
                  onFilterChange('searchQuery', '');
                }}
                className="ml-1 hover:bg-green-500/20 rounded-full p-0.5 transition-colors"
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
