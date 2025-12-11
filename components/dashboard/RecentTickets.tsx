/**
 * Recent Tickets Component
 * 
 * Quick view of the most recent tickets.
 * Shows a compact list with sentiment indicators and status.
 * 
 * @component
 * Features:
 * - Latest tickets at a glance
 * - Sentiment emoji indicators
 * - Status badges
 * - Click to navigate to ticket detail
 */

"use client"

import * as React from "react"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Button } from "@/components/ui/button"
import { ArrowRight, Clock } from "lucide-react"
import { Ticket } from "@/types/ticket"
import { SENTIMENT_CONFIG, STATUS_CONFIG } from "@/config/constants"
import { formatDate, truncateText } from "@/lib/utils"

interface RecentTicketsProps {
  tickets?: Ticket[]
  isLoading?: boolean
  limit?: number
}

export function RecentTickets({ 
  tickets, 
  isLoading = false, 
  limit = 5 
}: RecentTicketsProps) {
  if (isLoading) {
    return (
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-8 w-20" />
        </CardHeader>
        <CardContent className="space-y-4">
          {Array.from({ length: limit }).map((_, i) => (
            <div key={i} className="flex items-start gap-3 pb-3 border-b last:border-0">
              <Skeleton className="h-8 w-8 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    )
  }

  const displayTickets = tickets?.slice(0, limit) || []

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-base font-medium">Recent Tickets</CardTitle>
        <Button variant="ghost" size="sm" asChild>
          <Link href="/dashboard/tickets">
            View All
            <ArrowRight className="w-4 h-4 ml-1" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent>
        {displayTickets.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            No tickets found
          </div>
        ) : (
          <div className="space-y-1">
            {displayTickets.map((ticket) => {
              // Normalize status to lowercase for config lookup
              const normalizedStatus = (ticket.status?.toLowerCase() || "open") as keyof typeof STATUS_CONFIG
              const sentimentConfig = ticket.ai_sentiment && SENTIMENT_CONFIG[ticket.ai_sentiment as keyof typeof SENTIMENT_CONFIG]
                ? SENTIMENT_CONFIG[ticket.ai_sentiment as keyof typeof SENTIMENT_CONFIG]
                : null
              const statusConfig = STATUS_CONFIG[normalizedStatus] || STATUS_CONFIG.open

              return (
                <Link
                  key={ticket.id}
                  href={`/dashboard/tickets/${ticket.id}`}
                  className="flex items-start gap-3 p-3 -mx-3 rounded-lg hover:bg-accent transition-colors"
                >
                  {/* Sentiment Emoji */}
                  <div className="flex items-center justify-center w-10 h-10 rounded-full bg-muted text-lg flex-shrink-0">
                    {sentimentConfig?.emoji || "📧"}
                  </div>

                  {/* Ticket Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-sm truncate">
                        {ticket.customer_name || ticket.customer_email || "Unknown"}
                      </span>
                      <Badge variant={normalizedStatus}>
                        {statusConfig.label}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground truncate">
                      {truncateText(ticket.message_text, 50)}
                    </p>
                    <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
                      <Clock className="w-3 h-3" />
                      <span>{formatDate(ticket.created_at)}</span>
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
