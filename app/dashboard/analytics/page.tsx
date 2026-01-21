/**
 * Analytics Page
 * 
 * Comprehensive analytics dashboard with detailed statistics,
 * performance metrics, and trend analysis.
 * 
 * @page /dashboard/analytics
 * 
 * Features:
 * - Performance metrics (response time, resolution rate)
 * - Trend analysis with time-based charts
 * - Sentiment and priority distribution
 * - Comparison views (week over week, month over month)
 * 
 * Security:
 * - All data is sanitized before display
 * - Rate-limited API calls
 * - No sensitive data exposed in charts
 */

"use client"

import * as React from "react"
import {
  TrendingUp,
  TrendingDown,
  Clock,
  CheckCircle2,
  AlertTriangle,
  BarChart3,
  PieChart as PieChartIcon,
  Activity,
  Calendar,
  Zap,
  Target,
  Users,
  MessageSquare,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { 
  TrendChart, 
  DistributionChart, 
  BarChart 
} from "@/components/dashboard"
import { useDashboardStats } from "@/hooks/useDashboardStats"
import { useTickets } from "@/hooks/useTickets"
import { fetchDetailedAnalyticsAction } from "@/actions/ticket-actions"
import {
  SENTIMENT_COLORS,
  PRIORITY_COLORS,
  STATUS_COLORS,
  CategoryDataPoint,
  TimeSeriesDataPoint,
} from "@/types/dashboard"
import { cn } from "@/lib/utils"

// Time range options for analytics
type TimeRange = '7d' | '30d' | '90d' | 'all'

interface PerformanceMetric {
  label: string
  value: string | number
  change: number
  changeLabel: string
  icon: React.ElementType
  trend: 'up' | 'down' | 'neutral'
  color: string
}

export default function AnalyticsPage() {
  const [timeRange, setTimeRange] = React.useState<TimeRange>('30d')
  const [analyticsData, setAnalyticsData] = React.useState<any>(null)
  const [analyticsLoading, setAnalyticsLoading] = React.useState(true)
  
  // Fetch data
  const { stats, loading: statsLoading } = useDashboardStats({ autoRefresh: false })
  const { tickets, loading: ticketsLoading } = useTickets({ autoRefresh: false })

  // Detaylı analytics verilerini çek
  React.useEffect(() => {
    async function loadAnalytics() {
      setAnalyticsLoading(true)
      const result = await fetchDetailedAnalyticsAction()
      if (result.success) {
        setAnalyticsData(result.data)
      }
      setAnalyticsLoading(false)
    }
    loadAnalytics()
  }, [])

  const isLoading = statsLoading || ticketsLoading || analyticsLoading

  // Calculate performance metrics
  const performanceMetrics = React.useMemo((): PerformanceMetric[] => {
    if (!stats || !tickets.length || !analyticsData) return []

    const totalTickets = stats.total_tickets || tickets.length
    const resolvedTickets = tickets.filter(t => t.status === 'closed').length
    const resolutionRate = totalTickets > 0 
      ? Math.round((resolvedTickets / totalTickets) * 100) 
      : 0

    const avgResponseTime = stats.avg_response_time || 0
    const aiResolved = stats.ai_resolved || 0
    const aiRate = totalTickets > 0 
      ? Math.round((aiResolved / totalTickets) * 100) 
      : 0

    const urgentTickets = stats.urgent_tickets || 0
    const urgentRate = totalTickets > 0 
      ? Math.round((urgentTickets / totalTickets) * 100) 
      : 0

    return [
      {
        label: 'Resolution Rate',
        value: `${resolutionRate}%`,
        change: analyticsData?.resolution_rate_change || 0,
        changeLabel: 'vs last period',
        icon: CheckCircle2,
        trend: 'up',
        color: 'text-green-600',
      },
      {
        label: 'Avg. Response Time',
        value: `${avgResponseTime} min`,
        change: analyticsData?.response_time_change || 0,
        changeLabel: 'vs last period',
        icon: Clock,
        trend: 'down',
        color: 'text-blue-600',
      },
      {
        label: 'AI Resolution Rate',
        value: `${aiRate}%`,
        change: analyticsData?.ai_resolution_change || 0,
        changeLabel: 'vs last period',
        icon: Zap,
        trend: 'up',
        color: 'text-purple-600',
      },
      {
        label: 'Urgent Ticket Rate',
        value: `${urgentRate}%`,
        change: analyticsData?.urgent_ticket_change || 0,
        changeLabel: 'vs last period',
        icon: AlertTriangle,
        trend: 'down',
        color: 'text-red-600',
      },
    ]
  }, [stats, tickets, analyticsData])

  // Prepare sentiment distribution data
  const sentimentData = React.useMemo((): CategoryDataPoint[] => {
    if (!stats?.sentiment_breakdown) return []
    return [
      { name: 'Angry', value: stats.sentiment_breakdown.angry || 0, color: SENTIMENT_COLORS.angry },
      { name: 'Neutral', value: stats.sentiment_breakdown.neutral || 0, color: SENTIMENT_COLORS.neutral },
      { name: 'Satisfied', value: stats.sentiment_breakdown.satisfied || 0, color: SENTIMENT_COLORS.satisfied },
      { name: 'Potential', value: stats.sentiment_breakdown.potential || 0, color: SENTIMENT_COLORS.potential },
    ].filter(item => item.value > 0)
  }, [stats])

  // Prepare priority distribution data
  const priorityData = React.useMemo((): CategoryDataPoint[] => {
    const priorityCounts = { urgent: 0, high: 0, normal: 0, low: 0 }
    tickets.forEach(ticket => {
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
  }, [tickets])

  // Prepare status distribution data
  const statusData = React.useMemo((): CategoryDataPoint[] => {
    const statusCounts = { open: 0, in_progress: 0, closed: 0 }
    tickets.forEach(ticket => {
      if (statusCounts[ticket.status] !== undefined) {
        statusCounts[ticket.status]++
      }
    })
    return [
      { name: 'Open', value: statusCounts.open, color: STATUS_COLORS.open },
      { name: 'In Progress', value: statusCounts.in_progress, color: STATUS_COLORS.in_progress },
      { name: 'Closed', value: statusCounts.closed, color: STATUS_COLORS.closed },
    ]
  }, [tickets])

  // Prepare trend data
  const trendData = React.useMemo((): TimeSeriesDataPoint[] => {
    if (!stats?.daily_trend) return []
    return stats.daily_trend.map(item => ({
      date: item.date,
      value: item.count,
    }))
  }, [stats])

  // Gerçek saatlik ve haftalık dağılımları kullan
  const hourlyDistribution = React.useMemo(() => {
    if (analyticsData?.hourly_distribution) {
      return analyticsData.hourly_distribution.map((item: any) => ({
        name: item.hour,
        value: item.count
      }))
    }
    return []
  }, [analyticsData])

  const weeklyDistribution = React.useMemo(() => {
    if (analyticsData?.weekly_distribution) {
      return analyticsData.weekly_distribution.map((item: any) => ({
        name: item.day,
        value: item.count
      }))
    }
    return []
  }, [analyticsData])

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
            <div className="p-2.5 bg-gradient-to-br from-primary/20 to-purple-500/20 rounded-xl">
              <BarChart3 className="h-6 w-6 text-primary" />
            </div>
            <span className="bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text">
              Analytics
            </span>
          </h1>
          <p className="text-muted-foreground mt-1">
            Detailed performance metrics and trend analysis for your support operations.
          </p>
        </div>
        
        {/* Time Range Selector */}
        <Select value={timeRange} onValueChange={(v: TimeRange) => setTimeRange(v)}>
          <SelectTrigger className="w-[180px] bg-background/50 backdrop-blur-sm">
            <Calendar className="h-4 w-4 mr-2 text-muted-foreground" />
            <SelectValue placeholder="Select period" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7d">Last 7 days</SelectItem>
            <SelectItem value="30d">Last 30 days</SelectItem>
            <SelectItem value="90d">Last 90 days</SelectItem>
            <SelectItem value="all">All time</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Performance Metrics */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {isLoading ? (
          Array(4).fill(0).map((_, i) => (
            <Card key={i} className="bg-card/50 backdrop-blur-sm border-border/50">
              <CardHeader className="pb-2">
                <Skeleton className="h-4 w-24" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-20 mb-2" />
                <Skeleton className="h-3 w-32" />
              </CardContent>
            </Card>
          ))
        ) : (
          performanceMetrics.map((metric) => {
            const Icon = metric.icon
            const TrendIcon = metric.change > 0 ? TrendingUp : TrendingDown
            const isPositive = (metric.trend === 'up' && metric.change > 0) || 
                              (metric.trend === 'down' && metric.change < 0)
            
            return (
              <Card key={metric.label} className="group bg-card/50 backdrop-blur-sm border-border/50 hover:shadow-lg hover:shadow-primary/5 transition-all duration-300">
                <CardHeader className="pb-2 flex flex-row items-center justify-between">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    {metric.label}
                  </CardTitle>
                  <div className={cn(
                    "p-2 rounded-lg transition-colors",
                    `bg-${metric.color.replace('text-', '')}/10 group-hover:bg-${metric.color.replace('text-', '')}/20`
                  )}>
                    <Icon className={cn("h-4 w-4", metric.color)} />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{metric.value}</div>
                  <div className="flex items-center gap-1.5 mt-2">
                    <div className={cn(
                      "flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-xs font-medium",
                      isPositive ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" 
                                 : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                    )}>
                      <TrendIcon className="h-3 w-3" />
                      {Math.abs(metric.change)}%
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {metric.changeLabel}
                    </span>
                  </div>
                </CardContent>
              </Card>
            )
          })
        )}
      </div>

      {/* Main Charts Row */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Ticket Trend */}
        <TrendChart
          data={trendData}
          title="Ticket Volume Trend"
          description="Daily ticket volume over time"
          isLoading={isLoading}
          height={300}
          showArea
          color="hsl(221.2 83.2% 53.3%)"
        />

        {/* Weekly Distribution */}
        <BarChart
          data={weeklyDistribution}
          title="Weekly Distribution"
          description="Tickets by day of week"
          isLoading={isLoading}
          height={300}
          color="hsl(262 80% 50%)"
        />
      </div>

      {/* Distribution Charts Row */}
      <div className="grid gap-4 md:grid-cols-3">
        <DistributionChart
          data={sentimentData}
          title="Sentiment Analysis"
          description="Customer sentiment breakdown"
          isLoading={isLoading}
          height={250}
          donut
        />

        <DistributionChart
          data={priorityData}
          title="Priority Distribution"
          description="Tickets by priority level"
          isLoading={isLoading}
          height={250}
          donut
        />

        <DistributionChart
          data={statusData}
          title="Status Overview"
          description="Current ticket status"
          isLoading={isLoading}
          height={250}
          donut
        />
      </div>

      {/* Hourly Activity */}
      <Card className="bg-card/50 backdrop-blur-sm border-border/50">
        <CardHeader>
          <CardTitle className="text-base font-medium flex items-center gap-2">
            <div className="p-1.5 bg-teal-100 dark:bg-teal-900/30 rounded-lg">
              <Activity className="h-4 w-4 text-teal-600 dark:text-teal-400" />
            </div>
            Hourly Activity
          </CardTitle>
          <CardDescription>
            Ticket volume distribution across hours of the day
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <Skeleton className="h-[200px] w-full rounded-xl" />
          ) : (
            <div className="h-[200px]">
              <BarChart
                data={hourlyDistribution}
                title=""
                height={200}
                color="hsl(173 80% 40%)"
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card className="w-full bg-gradient-to-br from-blue-500/5 to-indigo-500/5 border-blue-200/50 dark:border-blue-800/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <div className="p-1.5 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                <Users className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              </div>
              Customer Insights
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Total Customers</span>
              <span className="font-semibold">{analyticsData?.total_customers || 0}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Repeat Customers</span>
              <span className="font-semibold">
                {analyticsData?.repeat_customers || 0}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">New This Month</span>
              <Badge variant="secondary" className="bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300">
                +{analyticsData?.new_customers_this_month || 0}
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card className="w-full bg-gradient-to-br from-green-500/5 to-emerald-500/5 border-green-200/50 dark:border-green-800/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <div className="p-1.5 bg-green-100 dark:bg-green-900/30 rounded-lg">
                <Target className="h-4 w-4 text-green-600 dark:text-green-400" />
              </div>
              Performance Goals
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Response Time Goal</span>
                <span className={`font-medium ${(analyticsData?.response_time_goal_progress || 0) >= 80 ? 'text-green-600' : 'text-amber-600'}`}>
                  {(analyticsData?.response_time_goal_progress || 0) >= 80 ? 'On Track' : 'Almost There'}
                </span>
              </div>
              <div className="h-2.5 bg-muted/50 rounded-full overflow-hidden">
                <div 
                  className={`h-full rounded-full transition-all duration-500 ${(analyticsData?.response_time_goal_progress || 0) >= 80 ? 'bg-gradient-to-r from-green-500 to-emerald-500' : 'bg-gradient-to-r from-amber-500 to-orange-500'}`}
                  style={{ width: `${analyticsData?.response_time_goal_progress || 0}%` }}
                />
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Resolution Goal</span>
                <span className={`font-medium ${(analyticsData?.resolution_goal_progress || 0) >= 80 ? 'text-green-600' : 'text-amber-600'}`}>
                  {(analyticsData?.resolution_goal_progress || 0) >= 80 ? 'On Track' : 'Almost There'}
                </span>
              </div>
              <div className="h-2.5 bg-muted/50 rounded-full overflow-hidden">
                <div 
                  className={`h-full rounded-full transition-all duration-500 ${(analyticsData?.resolution_goal_progress || 0) >= 80 ? 'bg-gradient-to-r from-green-500 to-emerald-500' : 'bg-gradient-to-r from-amber-500 to-orange-500'}`}
                  style={{ width: `${analyticsData?.resolution_goal_progress || 0}%` }}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="w-full bg-gradient-to-br from-purple-500/5 to-violet-500/5 border-purple-200/50 dark:border-purple-800/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <div className="p-1.5 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
                <MessageSquare className="h-4 w-4 text-purple-600 dark:text-purple-400" />
              </div>
              AI Performance
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">AI Suggestions Used</span>
              <span className="font-semibold">{analyticsData?.ai_suggestions_used || 0}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Accuracy Rate</span>
              <Badge className="bg-gradient-to-r from-purple-500 to-violet-500 text-white border-0">
                {analyticsData?.ai_accuracy_rate || 0}%
              </Badge>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Avg. Confidence</span>
              <span className="font-semibold">{analyticsData?.ai_avg_confidence || 0}</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
