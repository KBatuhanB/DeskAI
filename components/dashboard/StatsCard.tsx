/**
 * Stats Card Component
 * 
 * A card component for displaying dashboard statistics.
 * Shows a metric with trend indicator and icon.
 * 
 * @component
 * Features:
 * - Animated number display
 * - Trend indicator (up/down/neutral)
 * - Customizable icon and colors
 * - Loading state support
 */

import * as React from "react"
import { cn } from "@/lib/utils"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { TrendingUp, TrendingDown, Minus, LucideIcon } from "lucide-react"

export interface StatsCardProps {
  title: string
  value: number | string
  description?: string
  trend?: "up" | "down" | "neutral"
  trendValue?: string
  icon?: LucideIcon
  iconColor?: string
  iconBgColor?: string
  isLoading?: boolean
}

export function StatsCard({
  title,
  value,
  description,
  trend,
  trendValue,
  icon: Icon,
  iconColor = "text-primary",
  iconBgColor = "bg-primary/10",
  isLoading = false,
}: StatsCardProps) {
  // Determine trend icon and color
  const TrendIcon = trend === "up" 
    ? TrendingUp 
    : trend === "down" 
      ? TrendingDown 
      : Minus

  const trendColor = trend === "up" 
    ? "text-green-600" 
    : trend === "down" 
      ? "text-red-600" 
      : "text-gray-500"

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-start justify-between">
            <div className="space-y-3">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-8 w-16" />
              <Skeleton className="h-3 w-32" />
            </div>
            <Skeleton className="h-12 w-12 rounded-lg" />
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          {/* Stats Info */}
          <div className="space-y-1">
            <p className="text-sm font-medium text-muted-foreground">
              {title}
            </p>
            <p className="text-2xl font-bold">
              {typeof value === "number" ? value.toLocaleString("tr-TR") : value}
            </p>
            {(description || trendValue) && (
              <div className="flex items-center gap-1 text-xs">
                {trend && trendValue && (
                  <>
                    <TrendIcon className={cn("w-3 h-3", trendColor)} />
                    <span className={trendColor}>{trendValue}</span>
                  </>
                )}
                {description && (
                  <span className="text-muted-foreground">{description}</span>
                )}
              </div>
            )}
          </div>

          {/* Icon */}
          {Icon && (
            <div className={cn(
              "flex items-center justify-center w-12 h-12 rounded-lg",
              iconBgColor
            )}>
              <Icon className={cn("w-6 h-6", iconColor)} />
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
