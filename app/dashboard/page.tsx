/**
 * Dashboard Page
 * 
 * Main dashboard view showing key metrics and recent activity.
 * Features real-time stats, sentiment distribution, and recent tickets.
 * 
 * @page /dashboard
 */

"use client"

import { 
  Inbox, 
  Clock, 
  CheckCircle2, 
  AlertTriangle,
  TrendingUp 
} from "lucide-react"
import { StatsCard, SentimentOverview, RecentTickets } from "@/components/dashboard"
import { useDashboardStats } from "@/hooks/useDashboardStats"
import { useTickets } from "@/hooks/useTickets"

export default function DashboardPage() {
  // Fetch dashboard statistics
  const { stats, loading: statsLoading, error: statsError } = useDashboardStats()
  
  // Use polling-based auto-refresh for tickets
  const { tickets, loading: ticketsLoading } = useTickets({
    autoRefresh: true,         // Polling every 3 seconds
    enableAutoAnalyze: true,   // Auto-analyze null sentiment/priority
  })

  // Calculate sentiment data for the overview component
  const sentimentData = stats ? {
    angry: stats.sentiment_breakdown?.angry || 0,
    neutral: stats.sentiment_breakdown?.neutral || 0,
    satisfied: stats.sentiment_breakdown?.satisfied || 0,
    potential: stats.sentiment_breakdown?.potential || 0,
  } : undefined

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Welcome back! Here&apos;s an overview of your support tickets.
        </p>
      </div>

      {/* Error State */}
      {statsError && (
        <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive">
          <p className="font-medium">Failed to load dashboard data</p>
          <p className="text-sm mt-1">{statsError}</p>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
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
          title="AI Resolved"
          value={stats?.ai_resolved || 0}
          description="Using AI suggestions"
          icon={TrendingUp}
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
        <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-lg">
          <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0" />
          <div>
            <p className="font-medium text-red-700">
              {stats.urgent_tickets} urgent ticket{stats.urgent_tickets > 1 ? "s" : ""} require attention
            </p>
            <p className="text-sm text-red-600 mt-0.5">
              Angry customers need immediate response
            </p>
          </div>
        </div>
      )}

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
            tickets={tickets} 
            isLoading={ticketsLoading} 
            limit={6}
          />
        </div>
      </div>
    </div>
  )
}
