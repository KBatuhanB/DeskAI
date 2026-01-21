/**
 * Stats Card Component
 * 
 * Modern card component for displaying dashboard statistics.
 * Features gradient backgrounds, smooth animations, and refined styling.
 * 
 * @component
 * Features:
 * - Gradient icon background with shadow
 * - Mini sparkline visualization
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
  /** Show mini sparkline */
  showSparkline?: boolean
}

const gradientClasses = {
  blue: "from-blue-500 to-cyan-500",
  green: "from-emerald-500 to-teal-500",
  orange: "from-orange-500 to-amber-500",
  purple: "from-purple-500 to-pink-500",
  red: "from-red-500 to-rose-500",
}

const glowClasses = {
  blue: "shadow-blue-500/25",
  green: "shadow-emerald-500/25",
  orange: "shadow-orange-500/25",
  purple: "shadow-purple-500/25",
  red: "shadow-red-500/25",
}

// Mini sparkline component for visual interest
function MiniSparkline({ trend, gradient }: { trend?: "up" | "down" | "neutral"; gradient?: keyof typeof gradientClasses }) {
  const color = gradient ? `var(--color-chart-1)` : "currentColor"
  const points = trend === "up" 
    ? "0,20 10,18 20,22 30,15 40,17 50,10 60,12 70,5"
    : trend === "down"
    ? "0,5 10,8 20,6 30,12 40,10 50,18 60,15 70,20"
    : "0,12 10,14 20,11 30,13 40,12 50,14 60,13 70,12"

  return (
    <svg className="w-[70px] h-[25px] opacity-40 group-hover:opacity-70 transition-opacity" viewBox="0 0 70 25">
      <defs>
        <linearGradient id={`sparkline-gradient-${gradient || 'default'}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="var(--color-primary)" />
          <stop offset="100%" stopColor="hsl(262 80% 55%)" />
        </linearGradient>
      </defs>
      <polyline
        fill="none"
        stroke={`url(#sparkline-gradient-${gradient || 'default'})`}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  )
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
  showSparkline = true,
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
      <Card className="overflow-hidden border-0 shadow-sm">
        <CardContent className="p-6">
          <div className="flex items-start justify-between">
            <div className="space-y-3">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-9 w-24" />
              <Skeleton className="h-3 w-32" />
            </div>
            <Skeleton className="h-14 w-14 rounded-2xl" />
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className={cn(
      "group relative overflow-hidden border-0 shadow-sm",
      "transition-all duration-300 hover:shadow-xl hover:-translate-y-1",
      "bg-gradient-to-br from-card to-card/80"
    )}>
      {/* Subtle gradient background on hover */}
      <div className={cn(
        "absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500",
        "bg-gradient-to-br from-primary/5 via-transparent to-purple-500/5"
      )} />
      
      {/* Top accent line */}
      {gradient && (
        <div className={cn(
          "absolute top-0 left-0 right-0 h-1 bg-gradient-to-r",
          gradientClasses[gradient]
        )} />
      )}

      <CardContent className="relative p-6">
        <div className="flex items-start justify-between gap-4">
          {/* Stats Info */}
          <div className="space-y-2 flex-1 min-w-0">
            <p className="text-sm font-medium text-muted-foreground truncate">
              {title}
            </p>
            <div className="flex items-end gap-3">
              <p className="text-3xl font-bold tracking-tight bg-gradient-to-br from-foreground to-foreground/70 bg-clip-text">
                {typeof value === "number" ? value.toLocaleString("tr-TR") : value}
              </p>
              {showSparkline && (
                <MiniSparkline trend={trend} gradient={gradient} />
              )}
            </div>
            {(description || trendValue) && (
              <div className="flex items-center gap-2 text-xs">
                {trend && trendValue && (
                  <span className={cn(
                    "inline-flex items-center gap-1 px-2 py-1 rounded-full font-medium",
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
              "flex items-center justify-center w-14 h-14 rounded-2xl",
              "transition-all duration-300 group-hover:scale-110 group-hover:rotate-3",
              gradient 
                ? cn("bg-gradient-to-br shadow-lg", gradientClasses[gradient], glowClasses[gradient])
                : iconBgColor
            )}>
              <Icon className={cn(
                "w-7 h-7",
                gradient ? "text-white" : iconColor
              )} />
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
