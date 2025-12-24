/**
 * Dashboard Types
 * 
 * Type definitions for dashboard components, filters,
 * and export functionality.
 * 
 * @module types/dashboard
 */

import { TicketStatus, SentimentType, PriorityLevel } from './ticket';

// ============================================================================
// FILTER TYPES
// ============================================================================

/**
 * Date range preset options
 */
export type DateRangePreset = 
  | 'today'
  | 'yesterday'
  | 'last_7_days'
  | 'last_30_days'
  | 'this_month'
  | 'last_month'
  | 'custom';

/**
 * Date range filter
 */
export interface DateRange {
  from: Date | null;
  to: Date | null;
}

/**
 * Dashboard filter state
 */
export interface DashboardFilters {
  /** Date range for filtering tickets */
  dateRange: DateRange;
  /** Filter by ticket status */
  status: TicketStatus | 'all';
  /** Filter by sentiment */
  sentiment: SentimentType | 'all';
  /** Filter by priority level */
  priority: PriorityLevel | 'all';
  /** Full-text search query */
  searchQuery: string;
}

/**
 * Default filter values
 */
export const DEFAULT_FILTERS: DashboardFilters = {
  dateRange: { from: null, to: null },
  status: 'all',
  sentiment: 'all',
  priority: 'all',
  searchQuery: '',
};

// ============================================================================
// CHART TYPES
// ============================================================================

/**
 * Data point for time series charts
 */
export interface TimeSeriesDataPoint {
  date: string;
  value: number;
  label?: string;
}

/**
 * Data point for category charts (pie, bar)
 */
export interface CategoryDataPoint {
  name: string;
  value: number;
  color?: string;
  percentage?: number;
}

/**
 * Chart theme colors
 */
export const CHART_COLORS = {
  primary: 'hsl(221.2 83.2% 53.3%)',
  secondary: 'hsl(262 80% 50%)',
  accent: 'hsl(173 80% 40%)',
  success: 'hsl(142.1 76.2% 36.3%)',
  warning: 'hsl(48 96% 53%)',
  danger: 'hsl(0 84.2% 60.2%)',
  muted: 'hsl(215.4 16.3% 46.9%)',
} as const;

/**
 * Sentiment-specific colors
 */
export const SENTIMENT_COLORS: Record<SentimentType, string> = {
  angry: CHART_COLORS.danger,
  neutral: CHART_COLORS.muted,
  satisfied: CHART_COLORS.success,
  potential: CHART_COLORS.warning,
};

/**
 * Priority-specific colors
 */
export const PRIORITY_COLORS: Record<PriorityLevel, string> = {
  urgent: CHART_COLORS.danger,
  high: CHART_COLORS.warning,
  normal: CHART_COLORS.primary,
  low: CHART_COLORS.muted,
};

/**
 * Status-specific colors
 */
export const STATUS_COLORS: Record<TicketStatus, string> = {
  open: CHART_COLORS.warning,
  in_progress: CHART_COLORS.primary,
  closed: CHART_COLORS.success,
};

// ============================================================================
// EXPORT TYPES
// ============================================================================

/**
 * Export format options
 */
export type ExportFormat = 'csv' | 'pdf';

/**
 * Export configuration
 */
export interface ExportConfig {
  /** Export format */
  format: ExportFormat;
  /** Filename (without extension) */
  filename: string;
  /** Include charts in PDF export */
  includeCharts?: boolean;
  /** Include filters summary */
  includeFilters?: boolean;
  /** Date range for exported data */
  dateRange?: DateRange;
}

/**
 * Export column definition
 */
export interface ExportColumn {
  /** Column key in data */
  key: string;
  /** Display header */
  header: string;
  /** Optional formatter function */
  formatter?: (value: unknown) => string;
  /** Column width for PDF */
  width?: number;
}

/**
 * Export result
 */
export interface ExportResult {
  success: boolean;
  filename?: string;
  error?: string;
  recordCount?: number;
}

// ============================================================================
// STATS TYPES
// ============================================================================

/**
 * Extended dashboard stats with additional metrics
 */
export interface ExtendedDashboardStats {
  total_tickets: number;
  open_tickets: number;
  closed_today: number;
  urgent_tickets: number;
  ai_resolved: number;
  avg_response_time: number;
  sentiment_breakdown: Record<SentimentType, number>;
  priority_breakdown: Record<PriorityLevel, number>;
  status_breakdown: Record<TicketStatus, number>;
  daily_trend: TimeSeriesDataPoint[];
  weekly_comparison: {
    current: number;
    previous: number;
    change_percent: number;
  };
}

/**
 * Stats card configuration
 */
export interface StatsCardConfig {
  id: string;
  title: string;
  valueKey: keyof ExtendedDashboardStats;
  description?: string;
  icon: string;
  color: string;
  trend?: boolean;
}
