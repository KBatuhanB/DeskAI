/**
 * Textarea Component
 * 
 * Modern styled textarea with enhanced focus states.
 * Used for ticket messages and AI reply editing.
 * 
 * @component
 */

import * as React from "react"
import { cn } from "@/lib/utils"

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  /** Visual variant of the textarea */
  variant?: "default" | "ghost" | "filled"
}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, variant = "default", ...props }, ref) => {
    return (
      <textarea
        className={cn(
          // Base styles
          "flex min-h-[100px] w-full rounded-lg border text-sm transition-all duration-200",
          "placeholder:text-muted-foreground/60",
          "resize-none scrollbar-thin",
          // Focus states
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          "focus-visible:border-primary",
          // Disabled state
          "disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-muted/50",
          // Variants
          variant === "default" && "border-input bg-background px-4 py-3 hover:border-muted-foreground/40 shadow-sm",
          variant === "ghost" && "border-transparent bg-transparent px-4 py-3 hover:bg-accent/50",
          variant === "filled" && "border-transparent bg-muted/50 px-4 py-3 hover:bg-muted/80 focus-visible:bg-background",
          className
        )}
        ref={ref}
        {...props}
      />
    )
  }
)
Textarea.displayName = "Textarea"

export { Textarea }
