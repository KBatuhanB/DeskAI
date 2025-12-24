/**
 * Dashboard Page
 * 
 * Main dashboard view showing key metrics, charts, and recent activity.
 * Features real-time stats, filtering, charts, and export functionality.
 * 
 * @page /dashboard
 */

"use client"

import * as React from 'react'
import { 
  Inbox, 
  Clock, 
  CheckCircle2, 
  AlertTriangle,
  TrendingUp,
  Zap,
} from "lucide-react"
import { 
  StatsCard, 
  SentimentOverview, 
  RecentTickets,
  FilterBar,
  ExportButton,
  TrendChart,
  DistributionChart,
  BarChart,
} from "@/components/dashboard"
import { useDashboardStats } from "@/hooks/useDashboardStats"
import { useTickets } from "@/hooks/useTickets"
import { useDashboardFilters, applyFiltersToTickets } from "@/hooks/useDashboardFilters"
import { 
  SENTIMENT_COLORS, 
  PRIORITY_COLORS, 
  STATUS_COLORS,
  CategoryDataPoint,
  TimeSeriesDataPoint,
} from "@/types/dashboard"

export default function DashboardPage() {
  // Fetch dashboard statistics
  const { stats, loading: statsLoading, error: statsError } = useDashboardStats()
  
  // Use polling-based auto-refresh for tickets
  const { tickets: allTickets, loading: ticketsLoading } = useTickets({
    autoRefresh: true,
    enableAutoAnalyze: true,
  })

  // Filter state management
  const {
    filters,
    setFilter,
    resetFilters,
    setDatePreset,
    hasActiveFilters,
    activeFilterCount,
  } = useDashboardFilters()

  // Apply filters to tickets
  const filteredTickets = React.useMemo(() => {
    return applyFiltersToTickets(allTickets, filters)
  }, [allTickets, filters])

  // Calculate sentiment data for chart
  const sentimentChartData: CategoryDataPoint[] = React.useMemo(() => {
    if (!stats?.sentiment_breakdown) return []
    return [
      { name: 'Angry', value: stats.sentiment_breakdown.angry || 0, color: SENTIMENT_COLORS.angry },
      { name: 'Neutral', value: stats.sentiment_breakdown.neutral || 0, color: SENTIMENT_COLORS.neutral },
      { name: 'Satisfied', value: stats.sentiment_breakdown.satisfied || 0, color: SENTIMENT_COLORS.satisfied },
      { name: 'Potential', value: stats.sentiment_breakdown.potential || 0, color: SENTIMENT_COLORS.potential },
    ].filter(item => item.value > 0)
  }, [stats])

  // Calculate priority data for chart
  const priorityChartData: CategoryDataPoint[] = React.useMemo(() => {
    const priorityCounts = { urgent: 0, high: 0, normal: 0, low: 0 }
    allTickets.forEach(ticket => {
      if (ticket.ai_priority && priorityCounts[ticket.ai_priority] !== undefined) {
        priorityCounts[ticket.ai_priority]++
      }
    })
    return [
      { name: 'Urgent', value: priorityCounts.urgent, color: PRIORITY_COLORS.urgent },
      { name: 'High', value: priorityCounts.high, color: PRIORITY_COLORS.high },
      { name: 'Normal', value: priorityCounts.normal, color: PRIORITY_COLORS.normal },
      { name: 'Low', value: priorityCounts.low, color: PRIORITY_COLORS.low },
    ].filter(item => item.value > 0)
  }, [allTickets])

  // Calculate status data for chart
  const statusChartData: CategoryDataPoint[] = React.useMemo(() => {
    const statusCounts = { open: 0, in_progress: 0, closed: 0 }
    allTickets.forEach(ticket => {
      if (statusCounts[ticket.status] !== undefined) {
        statusCounts[ticket.status]++
      }
    })
    return [
      { name: 'Open', value: statusCounts.open, color: STATUS_COLORS.open },
      { name: 'In Progress', value: statusCounts.in_progress, color: STATUS_COLORS.in_progress },
      { name: 'Closed', value: statusCounts.closed, color: STATUS_COLORS.closed },
    ]
  }, [allTickets])

  // Format daily trend data for chart
  const trendChartData: TimeSeriesDataPoint[] = React.useMemo(() => {
    if (!stats?.daily_trend) return []
    return stats.daily_trend.map(item => ({
      date: item.date,
      value: item.count,
    }))
  }, [stats])

  // Calculate sentiment data for the overview component
  const sentimentData = stats ? {
    angry: stats.sentiment_breakdown?.angry || 0,
    neutral: stats.sentiment_breakdown?.neutral || 0,
    satisfied: stats.sentiment_breakdown?.satisfied || 0,
    potential: stats.sentiment_breakdown?.potential || 0,
  } : undefined

  return (
    <div className="space-y-6">
      {/* Page Header with Export */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">
            Welcome back! Here&apos;s an overview of your support tickets.
          </p>
        </div>
        <ExportButton 
          tickets={filteredTickets}
          stats={stats as unknown as Record<string, unknown>}
          filters={filters}
        />
      </div>

      {/* Filter Bar */}
      <FilterBar
        filters={filters}
        onFilterChange={setFilter}
        onDatePreset={setDatePreset}
        onReset={resetFilters}
        activeFilterCount={activeFilterCount}
        hasActiveFilters={hasActiveFilters}
      />

      {/* Error State */}
      {statsError && (
        <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive">
          <p className="font-medium">Failed to load dashboard data</p>
          <p className="text-sm mt-1">{statsError}</p>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        <StatsCard
          title="Total Tickets"
          value={stats?.total_tickets || 0}
          description="All time"
          icon={Inbox}
          iconColor="text-blue-600"
          iconBgColor="bg-blue-100"
          isLoading={statsLoading}
        />
        <StatsCard
          title="Open Tickets"
          value={stats?.open_tickets || 0}
          description="Awaiting response"
          trend="neutral"
          icon={Clock}
          iconColor="text-yellow-600"
          iconBgColor="bg-yellow-100"
          isLoading={statsLoading}
        />
        <StatsCard
          title="Urgent"
          value={stats?.urgent_tickets || 0}
          description="Needs attention"
          icon={AlertTriangle}
          iconColor="text-red-600"
          iconBgColor="bg-red-100"
          isLoading={statsLoading}
        />
        <StatsCard
          title="AI Resolved"
          value={stats?.ai_resolved || 0}
          description="Using AI suggestions"
          icon={Zap}
          iconColor="text-purple-600"
          iconBgColor="bg-purple-100"
          isLoading={statsLoading}
        />
        <StatsCard
          title="Resolved Today"
          value={stats?.closed_today || 0}
          description="Completed"
          trend="up"
          trendValue="+12%"
          icon={CheckCircle2}
          iconColor="text-green-600"
          iconBgColor="bg-green-100"
          isLoading={statsLoading}
        />
      </div>

      {/* Urgent Tickets Alert */}
      {stats && stats.urgent_tickets > 0 && (
        <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-lg dark:bg-red-950 dark:border-red-800">
          <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0" />
          <div>
            <p className="font-medium text-red-700 dark:text-red-400">
              {stats.urgent_tickets} urgent ticket{stats.urgent_tickets > 1 ? "s" : ""} require attention
            </p>
            <p className="text-sm text-red-600 dark:text-red-500 mt-0.5">
              Angry customers need immediate response
            </p>
          </div>
        </div>
      )}

      {/* Charts Row */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {/* Trend Chart */}
        <div className="lg:col-span-2">
          <TrendChart
            title="Daily Ticket Trend"
            description="Tickets received per day (last 7 days)"
            data={trendChartData}
            isLoading={statsLoading}
            height={250}
          />
        </div>

        {/* Sentiment Distribution */}
        <DistributionChart
          title="Sentiment Distribution"
          description="Customer sentiment breakdown"
          data={sentimentChartData}
          isLoading={statsLoading}
          height={250}
        />
      </div>

      {/* Second Charts Row */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Priority Distribution */}
        <BarChart
          title="Priority Distribution"
          description="Tickets by priority level"
          data={priorityChartData}
          useIndividualColors
          isLoading={statsLoading}
          height={250}
        />

        {/* Status Distribution */}
        <BarChart
          title="Status Distribution"
          description="Tickets by current status"
          data={statusChartData}
          useIndividualColors
          isLoading={statsLoading}
          height={250}
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Sentiment Overview - Takes 1 column */}
        <div className="lg:col-span-1">
          <SentimentOverview 
            data={sentimentData} 
            isLoading={statsLoading} 
          />
        </div>

        {/* Recent Tickets - Takes 2 columns */}
        <div className="lg:col-span-2">
          <RecentTickets 
            tickets={filteredTickets} 
            isLoading={ticketsLoading} 
            limit={6}
          />
        </div>
      </div>

      {/* Filtered Results Info */}
      {hasActiveFilters && (
        <div className="text-sm text-muted-foreground text-center">
          Showing {filteredTickets.length} of {allTickets.length} tickets with current filters
        </div>
      )}
    </div>
  )
}
