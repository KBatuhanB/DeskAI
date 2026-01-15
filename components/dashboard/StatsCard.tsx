/**
 * Stats Card Component
 * 
 * Modern card component for displaying dashboard statistics.
 * Features gradient backgrounds, smooth animations, and refined styling.
 * 
 * @component
 * Features:
 * - Gradient icon background with shadow
 * - Animated number display on hover
 * - Trend indicator with color coding
 * - Loading state with skeleton animation
 * - Subtle hover elevation effect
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
  /** Optional gradient variant for icon background */
  gradient?: "blue" | "green" | "orange" | "purple" | "red"
}

const gradientClasses = {
  blue: "bg-gradient-to-br from-blue-500 to-blue-600",
  green: "bg-gradient-to-br from-emerald-500 to-emerald-600",
  orange: "bg-gradient-to-br from-orange-500 to-amber-500",
  purple: "bg-gradient-to-br from-purple-500 to-violet-600",
  red: "bg-gradient-to-br from-red-500 to-rose-600",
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
  gradient,
}: StatsCardProps) {
  // Determine trend icon and color
  const TrendIcon = trend === "up" 
    ? TrendingUp 
    : trend === "down" 
      ? TrendingDown 
      : Minus

  const trendColor = trend === "up" 
    ? "text-emerald-600 dark:text-emerald-400" 
    : trend === "down" 
      ? "text-red-600 dark:text-red-400" 
      : "text-muted-foreground"

  const trendBg = trend === "up"
    ? "bg-emerald-500/10"
    : trend === "down"
      ? "bg-red-500/10"
      : "bg-muted"

  if (isLoading) {
    return (
      <Card className="overflow-hidden">
        <CardContent className="p-6">
          <div className="flex items-start justify-between">
            <div className="space-y-3">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-8 w-20" />
              <Skeleton className="h-3 w-32" />
            </div>
            <Skeleton className="h-12 w-12 rounded-xl" />
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="group overflow-hidden transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5">
      <CardContent className="p-6">
        <div className="flex items-start justify-between gap-4">
          {/* Stats Info */}
          <div className="space-y-2 flex-1 min-w-0">
            <p className="text-sm font-medium text-muted-foreground truncate">
              {title}
            </p>
            <p className="text-3xl font-bold tracking-tight">
              {typeof value === "number" ? value.toLocaleString("tr-TR") : value}
            </p>
            {(description || trendValue) && (
              <div className="flex items-center gap-2 text-xs">
                {trend && trendValue && (
                  <span className={cn(
                    "inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-medium",
                    trendBg,
                    trendColor
                  )}>
                    <TrendIcon className="w-3 h-3" />
                    {trendValue}
                  </span>
                )}
                {description && (
                  <span className="text-muted-foreground truncate">{description}</span>
                )}
              </div>
            )}
          </div>

          {/* Icon */}
          {Icon && (
            <div className={cn(
              "flex items-center justify-center w-12 h-12 rounded-xl transition-transform duration-300 group-hover:scale-110",
              gradient ? gradientClasses[gradient] : iconBgColor,
              gradient && "shadow-lg"
            )}>
              <Icon className={cn(
                "w-6 h-6",
                gradient ? "text-white" : iconColor
              )} />
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
