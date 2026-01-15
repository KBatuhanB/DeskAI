/**
 * Input Component
 * 
 * Modern styled input field with enhanced focus states and variants.
 * Features smooth transitions, refined borders, and accessible focus rings.
 * Supports all native input attributes.
 * 
 * @component
 */

import * as React from "react"
import { cn } from "@/lib/utils"

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  /** Visual variant of the input */
  variant?: "default" | "ghost" | "filled"
  /** Size variant */
  inputSize?: "sm" | "default" | "lg"
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, variant = "default", inputSize = "default", ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          // Base styles
          "flex w-full rounded-lg border text-sm transition-all duration-200",
          "file:border-0 file:bg-transparent file:text-sm file:font-medium",
          "placeholder:text-muted-foreground/60",
          // Focus states - modern ring effect
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          "focus-visible:border-primary",
          // Disabled state
          "disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-muted/50",
          // Variants
          variant === "default" && "border-input bg-background hover:border-muted-foreground/40 shadow-sm",
          variant === "ghost" && "border-transparent bg-transparent hover:bg-accent/50",
          variant === "filled" && "border-transparent bg-muted/50 hover:bg-muted/80 focus-visible:bg-background",
          // Sizes
          inputSize === "sm" && "h-8 px-2.5 text-xs",
          inputSize === "default" && "h-10 px-3 py-2",
          inputSize === "lg" && "h-12 px-4 text-base",
          className
        )}
        ref={ref}
        {...props}
      />
    )
  }
)
Input.displayName = "Input"

export { Input }
