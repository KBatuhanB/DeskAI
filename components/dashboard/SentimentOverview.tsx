/**
 * Sentiment Overview Component
 * 
 * Visual breakdown of ticket sentiments.
 * Shows distribution of angry, neutral, satisfied, and potential customers.
 * 
 * @component
 * Features:
 * - Animated gradient progress bars
 * - Emoji indicators with glow effects
 * - Percentage calculations
 * - Modern glass morphism styling
 * - Smooth hover animations
 */

"use client"

import * as React from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import { SENTIMENT_CONFIG } from "@/config/constants"
import { Activity, TrendingUp } from "lucide-react"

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

// Gradient colors for progress bars
const sentimentGradients: Record<string, string> = {
  angry: "from-red-500 to-orange-500",
  neutral: "from-slate-400 to-gray-500",
  satisfied: "from-green-500 to-emerald-500",
  potential: "from-blue-500 to-purple-500",
}

// Glow colors for emoji backgrounds
const sentimentGlows: Record<string, string> = {
  angry: "bg-red-500/10 shadow-red-500/20",
  neutral: "bg-slate-500/10 shadow-slate-500/20",
  satisfied: "bg-green-500/10 shadow-green-500/20",
  potential: "bg-blue-500/10 shadow-blue-500/20",
}

export function SentimentOverview({ data, isLoading = false }: SentimentOverviewProps) {
  if (isLoading || !data) {
    return (
      <Card className="relative overflow-hidden border-border/50 bg-card/50 backdrop-blur-sm">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
        <CardHeader>
          <Skeleton className="h-5 w-40" />
        </CardHeader>
        <CardContent className="space-y-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="space-y-2">
              <div className="flex items-center justify-between">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-16" />
              </div>
              <Skeleton className="h-2.5 w-full rounded-full" />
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

  // Find dominant sentiment
  const dominantSentiment = sentiments.reduce((prev, current) => 
    (prev.value > current.value) ? prev : current
  )

  return (
    <Card className="relative overflow-hidden border-border/50 bg-card/50 backdrop-blur-sm hover:shadow-lg hover:shadow-primary/5 transition-all duration-300">
      {/* Top gradient accent */}
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
      
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-gradient-to-br from-primary/10 to-purple-500/10">
              <Activity className="w-4 h-4 text-primary" />
            </div>
            <CardTitle className="text-base font-semibold">
              Sentiment Distribution
            </CardTitle>
          </div>
          {/* Trend indicator */}
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <TrendingUp className="w-3 h-3 text-green-500" />
            <span>Live</span>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        {sentiments.map(({ key, value }) => {
          const config = SENTIMENT_CONFIG[key]
          const percentage = getPercentage(value)
          const isDominant = key === dominantSentiment.key && total > 0

          return (
            <div key={key} className="group space-y-2">
              {/* Label Row */}
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2.5">
                  <span className={cn(
                    "flex items-center justify-center w-8 h-8 rounded-lg text-base transition-all duration-200",
                    sentimentGlows[key],
                    "shadow-lg group-hover:scale-110"
                  )}>
                    {config.emoji}
                  </span>
                  <span className={cn(
                    "font-medium transition-colors",
                    isDominant && "text-primary"
                  )}>
                    {config.label}
                  </span>
                  {isDominant && (
                    <span className="px-1.5 py-0.5 text-[10px] font-medium bg-primary/10 text-primary rounded">
                      Top
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-foreground">{value}</span>
                  <span className="text-muted-foreground text-xs">({percentage}%)</span>
                </div>
              </div>

              {/* Progress Bar with gradient */}
              <div className="h-2.5 bg-muted/50 rounded-full overflow-hidden">
                <div
                  className={cn(
                    "h-full rounded-full bg-gradient-to-r transition-all duration-700 ease-out",
                    sentimentGradients[key]
                  )}
                  style={{ 
                    width: `${percentage}%`,
                    boxShadow: percentage > 0 ? `0 0 10px ${key === 'angry' ? 'rgba(239,68,68,0.3)' : key === 'satisfied' ? 'rgba(34,197,94,0.3)' : key === 'potential' ? 'rgba(59,130,246,0.3)' : 'rgba(100,116,139,0.2)'}` : 'none'
                  }}
                />
              </div>
            </div>
          )
        })}

        {/* Total with modern styling */}
        <div className="pt-4 mt-2 border-t border-border/50">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground font-medium">Total Analyzed</span>
            <div className="flex items-center gap-2">
              <span className="text-xl font-bold bg-gradient-to-r from-primary to-purple-500 bg-clip-text text-transparent">
                {total.toLocaleString("tr-TR")}
              </span>
              <span className="text-xs text-muted-foreground">tickets</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
