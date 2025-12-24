/**
 * Dashboard Test Fixtures
 * 
 * Reusable test data for dashboard-related tests.
 * Provides consistent mock data for charts, filters, and exports.
 * 
 * @module tests/fixtures/dashboard
 */

import type { 
  DashboardFilters, 
  DateRange,
  TimeSeriesDataPoint,
  CategoryDataPoint,
  ExportConfig,
  ExportColumn,
} from '@/types/dashboard';
import type { Ticket, TicketStatus, SentimentType, PriorityLevel } from '@/types/ticket';

// ============================================================================
// DEFAULT FILTER FIXTURES
// ============================================================================

/**
 * Default filter state
 */
export const defaultFilters: DashboardFilters = {
  searchQuery: '',
  status: 'all',
  sentiment: 'all',
  priority: 'all',
  dateRange: { from: null, to: null },
};

/**
 * Active filters fixture
 */
export const activeFilters: DashboardFilters = {
  searchQuery: 'urgent',
  status: 'open',
  sentiment: 'angry',
  priority: 'urgent',
  dateRange: {
    from: new Date('2024-01-01'),
    to: new Date('2024-01-31'),
  },
};

// ============================================================================
// TICKET FIXTURES FOR DASHBOARD
// ============================================================================

/**
 * Creates a mock ticket with overrides
 */
export function createMockTicket(overrides: Partial<Ticket> = {}): Ticket {
  const baseTicket: Ticket = {
    id: `TKT-${Math.random().toString(36).substr(2, 9)}`,
    customer_name: 'Test Customer',
    customer_email: 'test@example.com',
    message_text: 'Test message content',
    status: 'open',
    ai_sentiment: 'neutral',
    ai_priority: 'normal',
    created_at: new Date().toISOString(),
    resolved_at: null,
    ai_suggested_reply: null,
  };
  
  return {
    ...baseTicket,
    ...overrides,
  };
}

/**
 * Sample tickets for dashboard testing
 */
export const dashboardTickets: Ticket[] = [
  createMockTicket({
    id: 'TKT-001',
    customer_name: 'Alice Turner',
    customer_email: 'alice@example.com',
    message_text: 'My order has not arrived yet. It has been 10 days!',
    status: 'open',
    ai_sentiment: 'angry',
    ai_priority: 'urgent',
    created_at: '2024-01-15T10:00:00Z',
  }),
  createMockTicket({
    id: 'TKT-002',
    customer_name: 'Bob Smith',
    customer_email: 'bob@example.com',
    message_text: 'Question about shipping to Canada',
    status: 'in_progress',
    ai_sentiment: 'neutral',
    ai_priority: 'normal',
    created_at: '2024-01-14T09:00:00Z',
  }),
  createMockTicket({
    id: 'TKT-003',
    customer_name: 'Carol Davis',
    customer_email: 'carol@example.com',
    message_text: 'Thank you for the excellent service!',
    status: 'closed',
    ai_sentiment: 'satisfied',
    ai_priority: 'low',
    created_at: '2024-01-13T08:00:00Z',
    resolved_at: '2024-01-13T10:00:00Z',
  }),
  createMockTicket({
    id: 'TKT-004',
    customer_name: 'David Lee',
    customer_email: 'david@example.com',
    message_text: 'I would like to upgrade my shipping option',
    status: 'open',
    ai_sentiment: 'potential',
    ai_priority: 'high',
    created_at: '2024-01-12T07:00:00Z',
  }),
  createMockTicket({
    id: 'TKT-005',
    customer_name: 'Emma Wilson',
    customer_email: 'emma@example.com',
    message_text: 'My package arrived damaged. I demand a refund!',
    status: 'in_progress',
    ai_sentiment: 'angry',
    ai_priority: 'urgent',
    created_at: '2024-01-11T06:00:00Z',
  }),
];

// ============================================================================
// CHART DATA FIXTURES
// ============================================================================

/**
 * Sample time series data for trend charts
 */
export const trendChartData: TimeSeriesDataPoint[] = [
  { date: '2024-01-09', value: 45, label: 'Mon' },
  { date: '2024-01-10', value: 52, label: 'Tue' },
  { date: '2024-01-11', value: 38, label: 'Wed' },
  { date: '2024-01-12', value: 65, label: 'Thu' },
  { date: '2024-01-13', value: 48, label: 'Fri' },
  { date: '2024-01-14', value: 23, label: 'Sat' },
  { date: '2024-01-15', value: 56, label: 'Sun' },
];

/**
 * Sample sentiment distribution data
 */
export const sentimentDistribution: CategoryDataPoint[] = [
  { name: 'Satisfied', value: 45, color: '#22c55e' },
  { name: 'Neutral', value: 30, color: '#3b82f6' },
  { name: 'Angry', value: 15, color: '#ef4444' },
  { name: 'Potential', value: 10, color: '#f59e0b' },
];

/**
 * Sample priority distribution data
 */
export const priorityDistribution: CategoryDataPoint[] = [
  { name: 'Urgent', value: 12, color: '#dc2626' },
  { name: 'High', value: 28, color: '#ea580c' },
  { name: 'Normal', value: 45, color: '#2563eb' },
  { name: 'Low', value: 15, color: '#6b7280' },
];

/**
 * Sample status distribution data
 */
export const statusDistribution: CategoryDataPoint[] = [
  { name: 'Open', value: 35, color: '#eab308' },
  { name: 'In Progress', value: 25, color: '#3b82f6' },
  { name: 'Closed', value: 40, color: '#22c55e' },
];

/**
 * Empty chart data
 */
export const emptyChartData: CategoryDataPoint[] = [];

// ============================================================================
// DASHBOARD STATS FIXTURES
// ============================================================================

/**
 * Sample dashboard statistics
 */
export const dashboardStats = {
  total_tickets: 1234,
  open_tickets: 145,
  closed_today: 23,
  urgent_tickets: 12,
  ai_resolved: 890,
  avg_resolution_time: 4.5,
  sentiment_breakdown: {
    angry: 15,
    neutral: 30,
    satisfied: 45,
    potential: 10,
  },
  daily_trend: [
    { date: '2024-01-09', count: 45 },
    { date: '2024-01-10', count: 52 },
    { date: '2024-01-11', count: 38 },
    { date: '2024-01-12', count: 65 },
    { date: '2024-01-13', count: 48 },
    { date: '2024-01-14', count: 23 },
    { date: '2024-01-15', count: 56 },
  ],
};

// ============================================================================
// EXPORT FIXTURES
// ============================================================================

/**
 * Sample export configuration
 */
export const csvExportConfig: ExportConfig = {
  format: 'csv',
  filename: 'tickets_export',
  includeFilters: false,
};

export const pdfExportConfig: ExportConfig = {
  format: 'pdf',
  filename: 'tickets_report',
  includeFilters: true,
  dateRange: {
    from: new Date('2024-01-01'),
    to: new Date('2024-01-31'),
  },
};

/**
 * Sample export columns
 */
export const exportColumns: ExportColumn[] = [
  { key: 'id', header: 'Ticket ID', width: 80 },
  { key: 'customer_name', header: 'Customer', width: 120 },
  { key: 'status', header: 'Status', width: 80 },
  { key: 'ai_priority', header: 'Priority', width: 80 },
  { key: 'created_at', header: 'Created', width: 120 },
];

// ============================================================================
// SECURITY TEST FIXTURES
// ============================================================================

/**
 * XSS attack vectors for testing
 */
export const xssAttackVectors = [
  '<script>alert("xss")</script>',
  '<img src=x onerror=alert(1)>',
  '<svg onload=alert(1)>',
  '"><script>alert(1)</script>',
  "javascript:alert('xss')",
  '<iframe src="javascript:alert(1)">',
  '<body onload=alert(1)>',
  '<input onfocus=alert(1) autofocus>',
];

/**
 * CSV injection attack vectors
 */
export const csvInjectionVectors = [
  '=SUM(A1:A10)',
  '+SUM(A1:A10)',
  '-SUM(A1:A10)',
  '@SUM(A1:A10)',
  '=HYPERLINK("http://evil.com","Click")',
  "=cmd|'/C calc'!A0",
  '\t=SUM(A1:A10)',
  '\r=SUM(A1:A10)',
];

/**
 * SQL injection attack vectors
 */
export const sqlInjectionVectors = [
  "'; DROP TABLE users; --",
  "' OR '1'='1",
  "' UNION SELECT * FROM users --",
  "admin'--",
  "1; DELETE FROM users",
  "' OR 1=1 --",
];

/**
 * Dangerous data fixture for export testing
 */
export const dangerousExportData = csvInjectionVectors.map((formula, index) => ({
  id: String(index + 1),
  name: `Test ${index}`,
  formula: formula,
}));

// ============================================================================
// DATE RANGE FIXTURES
// ============================================================================

/**
 * Date range presets for testing
 */
export const dateRangePresets = {
  today: {
    from: new Date(new Date().setHours(0, 0, 0, 0)),
    to: new Date(new Date().setHours(23, 59, 59, 999)),
  },
  lastWeek: {
    from: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
    to: new Date(),
  },
  lastMonth: {
    from: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
    to: new Date(),
  },
  custom: {
    from: new Date('2024-01-01'),
    to: new Date('2024-01-31'),
  },
};

// ============================================================================
// EDGE CASE FIXTURES
// ============================================================================

/**
 * Empty data fixtures
 */
export const emptyFixtures = {
  tickets: [] as Ticket[],
  chartData: [] as CategoryDataPoint[],
  stats: null,
};

/**
 * Large dataset for performance testing
 */
export function generateLargeDataset(count: number): Ticket[] {
  const statuses: TicketStatus[] = ['open', 'in_progress', 'closed'];
  const sentiments: SentimentType[] = ['angry', 'neutral', 'satisfied', 'potential'];
  const priorities: PriorityLevel[] = ['urgent', 'high', 'normal', 'low'];
  
  return Array.from({ length: count }, (_, i) => 
    createMockTicket({
      id: `TKT-${String(i).padStart(6, '0')}`,
      customer_name: `Customer ${i}`,
      customer_email: `customer${i}@example.com`,
      message_text: `Test message ${i}`,
      status: statuses[i % statuses.length],
      ai_sentiment: sentiments[i % sentiments.length],
      ai_priority: priorities[i % priorities.length],
      created_at: new Date(Date.now() - i * 3600000).toISOString(),
    })
  );
}

/**
 * Unicode and special character fixtures
 */
export const unicodeFixtures = {
  chinese: '你好世界',
  japanese: 'こんにちは',
  arabic: 'مرحبا',
  emoji: '🎉🚀💯',
  rtl: '\u202Ereversed text',
  mixed: 'Hello 你好 مرحبا 🌍',
};

// ============================================================================
// EXPORTS
// ============================================================================

export {
  type DashboardFilters,
  type DateRange,
  type TimeSeriesDataPoint,
  type CategoryDataPoint,
  type ExportConfig,
  type ExportColumn,
};
