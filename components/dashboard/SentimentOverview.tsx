/**
 * Sentiment Overview Component
 * 
 * Visual breakdown of ticket sentiments.
 * Shows distribution of angry, neutral, satisfied, and potential customers.
 * 
 * @component
 * Features:
 * - Animated progress bars
 * - Emoji indicators for each sentiment
 * - Percentage calculations
 * - Hover tooltips
 */

"use client"

import * as React from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import { SENTIMENT_CONFIG } from "@/config/constants"

interface SentimentData {
  angry: number
  neutral: number
  satisfied: number
  potential: number
}

interface SentimentOverviewProps {
  data?: SentimentData
  isLoading?: boolean
}

export function SentimentOverview({ data, isLoading = false }: SentimentOverviewProps) {
  if (isLoading || !data) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-40" />
        </CardHeader>
        <CardContent className="space-y-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-3 w-24" />
            </div>
          ))}
        </CardContent>
      </Card>
    )
  }

  // Calculate total and percentages
  const total = data.angry + data.neutral + data.satisfied + data.potential
  const getPercentage = (value: number) => 
    total > 0 ? Math.round((value / total) * 100) : 0

  // Sentiment items with config
  const sentiments = [
    { key: "angry" as const, value: data.angry },
    { key: "neutral" as const, value: data.neutral },
    { key: "satisfied" as const, value: data.satisfied },
    { key: "potential" as const, value: data.potential },
  ]

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-medium">
          Sentiment Distribution
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {sentiments.map(({ key, value }) => {
          const config = SENTIMENT_CONFIG[key]
          const percentage = getPercentage(value)

          return (
            <div key={key} className="space-y-2">
              {/* Label Row */}
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <span className="text-lg sentiment-pulse">{config.emoji}</span>
                  <span className="font-medium">{config.label}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold">{value}</span>
                  <span className="text-muted-foreground">({percentage}%)</span>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div
                  className={cn(
                    "h-full rounded-full transition-all duration-500",
                    config.bgColor
                  )}
                  style={{ width: `${percentage}%` }}
                />
              </div>
            </div>
          )
        })}

        {/* Total */}
        <div className="pt-2 border-t">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Total Tickets</span>
            <span className="font-bold">{total.toLocaleString("tr-TR")}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
