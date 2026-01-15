/**
 * Badge Component
 * 
 * Modern status indicators with refined styling.
 * Used for ticket status, sentiment, and priority display.
 * Features smooth transitions and improved dark mode support.
 * 
 * @component
 */

import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default: "border-transparent bg-primary text-primary-foreground shadow-sm hover:bg-primary/90",
        secondary: "border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80",
        destructive: "border-transparent bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90",
        outline: "text-foreground border-border",
        success: "border-transparent bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
        warning: "border-transparent bg-amber-500/15 text-amber-700 dark:text-amber-400",
        info: "border-transparent bg-blue-500/15 text-blue-700 dark:text-blue-400",
        // Custom variants for ticket system - with dark mode support
        angry: "border-transparent bg-red-500/15 text-red-700 dark:text-red-400",
        neutral: "border-transparent bg-blue-500/15 text-blue-700 dark:text-blue-400",
        satisfied: "border-transparent bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
        potential: "border-transparent bg-purple-500/15 text-purple-700 dark:text-purple-400",
        urgent: "border-transparent bg-red-500/15 text-red-700 dark:text-red-400",
        high: "border-transparent bg-orange-500/15 text-orange-700 dark:text-orange-400",
        normal: "border-transparent bg-blue-500/15 text-blue-700 dark:text-blue-400",
        low: "border-transparent bg-slate-500/15 text-slate-700 dark:text-slate-400",
        open: "border-transparent bg-amber-500/15 text-amber-700 dark:text-amber-400",
        in_progress: "border-transparent bg-blue-500/15 text-blue-700 dark:text-blue-400",
        closed: "border-transparent bg-slate-500/15 text-slate-600 dark:text-slate-400",
      },
      size: {
        default: "px-2.5 py-0.5 text-xs",
        sm: "px-2 py-0.5 text-[10px]",
        lg: "px-3 py-1 text-sm",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, size, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant, size }), className)} {...props} />
  )
}

export { Badge, badgeVariants }
