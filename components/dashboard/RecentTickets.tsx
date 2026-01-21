/**
 * Recent Tickets Component
 * 
 * Quick view of the most recent tickets.
 * Shows a compact list with sentiment indicators and status.
 * 
 * @component
 * Features:
 * - Latest tickets at a glance
 * - Sentiment emoji indicators with gradient backgrounds
 * - Status badges
 * - Click to navigate to ticket detail
 * - Modern glass morphism styling
 */

"use client"

import * as React from "react"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Button } from "@/components/ui/button"
import { ArrowRight, Clock, Inbox, Sparkles } from "lucide-react"
import { Ticket } from "@/types/ticket"
import { SENTIMENT_CONFIG, STATUS_CONFIG } from "@/config/constants"
import { formatDate, truncateText } from "@/lib/utils"

interface RecentTicketsProps {
  tickets?: Ticket[]
  isLoading?: boolean
  limit?: number
}

// Sentiment gradient mapping
const sentimentGradients: Record<string, string> = {
  angry: "from-red-500/20 to-orange-500/20 border-red-500/30",
  neutral: "from-slate-500/20 to-gray-500/20 border-slate-500/30",
  satisfied: "from-green-500/20 to-emerald-500/20 border-green-500/30",
  potential: "from-blue-500/20 to-purple-500/20 border-blue-500/30",
}

export function RecentTickets({ 
  tickets, 
  isLoading = false, 
  limit = 5 
}: RecentTicketsProps) {
  if (isLoading) {
    return (
      <Card className="relative overflow-hidden border-border/50 bg-card/50 backdrop-blur-sm">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
        <CardHeader className="flex flex-row items-center justify-between">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-8 w-20" />
        </CardHeader>
        <CardContent className="space-y-3">
          {Array.from({ length: limit }).map((_, i) => (
            <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-muted/30 animate-pulse">
              <Skeleton className="h-10 w-10 rounded-xl" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-1/3" />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    )
  }

  const displayTickets = tickets?.slice(0, limit) || []

  return (
    <Card className="relative overflow-hidden border-border/50 bg-card/50 backdrop-blur-sm hover:shadow-lg hover:shadow-primary/5 transition-all duration-300">
      {/* Top gradient accent */}
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
      
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-gradient-to-br from-primary/10 to-purple-500/10">
            <Inbox className="w-4 h-4 text-primary" />
          </div>
          <CardTitle className="text-base font-semibold">Recent Tickets</CardTitle>
        </div>
        <Button variant="ghost" size="sm" className="group text-muted-foreground hover:text-primary" asChild>
          <Link href="/dashboard/tickets">
            View All
            <ArrowRight className="w-4 h-4 ml-1 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent>
        {displayTickets.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="p-4 rounded-2xl bg-gradient-to-br from-primary/10 to-purple-500/10 mb-4">
              <Sparkles className="w-8 h-8 text-primary/60" />
            </div>
            <p className="text-muted-foreground font-medium">No tickets yet</p>
            <p className="text-sm text-muted-foreground/60 mt-1">New tickets will appear here</p>
          </div>
        ) : (
          <div className="space-y-2">
            {displayTickets.map((ticket, index) => {
              // Normalize status to lowercase for config lookup
              const normalizedStatus = (ticket.status?.toLowerCase() || "open") as keyof typeof STATUS_CONFIG
              const sentiment = ticket.ai_sentiment as keyof typeof SENTIMENT_CONFIG
              const sentimentConfig = sentiment && SENTIMENT_CONFIG[sentiment]
                ? SENTIMENT_CONFIG[sentiment]
                : null
              const statusConfig = STATUS_CONFIG[normalizedStatus] || STATUS_CONFIG.open
              const gradientClass = sentiment ? sentimentGradients[sentiment] : sentimentGradients.neutral

              return (
                <Link
                  key={ticket.id}
                  href={`/dashboard/tickets/${ticket.id}`}
                  className="group flex items-start gap-3 p-3 rounded-xl border border-transparent hover:border-border/50 hover:bg-accent/50 transition-all duration-200"
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  {/* Sentiment Emoji with gradient background */}
                  <div className={`flex items-center justify-center w-11 h-11 rounded-xl bg-gradient-to-br ${gradientClass} border text-lg flex-shrink-0 transition-transform group-hover:scale-105`}>
                    {sentimentConfig?.emoji || "📧"}
                  </div>

                  {/* Ticket Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-sm truncate group-hover:text-primary transition-colors">
                        {ticket.customer_name || ticket.customer_email || "Unknown"}
                      </span>
                      <Badge variant={normalizedStatus} className="text-[10px] px-1.5 py-0">
                        {statusConfig.label}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground truncate leading-relaxed">
                      {truncateText(ticket.message_text, 50)}
                    </p>
                    <div className="flex items-center gap-1.5 mt-1.5 text-xs text-muted-foreground/70">
                      <Clock className="w-3 h-3" />
                      <span>{formatDate(ticket.created_at)}</span>
                    </div>
                  </div>

                  {/* Hover arrow indicator */}
                  <ArrowRight className="w-4 h-4 text-muted-foreground/30 opacity-0 group-hover:opacity-100 transition-all group-hover:translate-x-0.5 mt-3" />
                </Link>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
