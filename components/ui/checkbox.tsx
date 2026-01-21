/**
 * Checkbox Component
 * 
 * Modern checkbox with gradient checked state and animations.
 * Features smooth transitions and accessible design.
 * 
 * @component
 */

"use client"

import * as React from "react"
import * as CheckboxPrimitive from "@radix-ui/react-checkbox"
import { Check } from "lucide-react"

import { cn } from "@/lib/utils"

const Checkbox = React.forwardRef<
  React.ElementRef<typeof CheckboxPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof CheckboxPrimitive.Root>
>(({ className, ...props }, ref) => (
  <CheckboxPrimitive.Root
    ref={ref}
    className={cn(
      "peer h-5 w-5 shrink-0 rounded-md border-2 transition-all duration-200",
      "border-muted-foreground/30 shadow-sm",
      "hover:border-primary/50 hover:shadow-md hover:shadow-primary/5",
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
      "disabled:cursor-not-allowed disabled:opacity-50",
      // Checked state with gradient
      "data-[state=checked]:border-primary data-[state=checked]:bg-gradient-to-br",
      "data-[state=checked]:from-primary data-[state=checked]:to-primary/80",
      "data-[state=checked]:text-primary-foreground",
      "data-[state=checked]:shadow-md data-[state=checked]:shadow-primary/20",
      className
    )}
    {...props}
  >
    <CheckboxPrimitive.Indicator
      className={cn(
        "flex items-center justify-center text-current",
        "animate-in zoom-in-50 duration-150"
      )}
    >
      <Check className="h-3.5 w-3.5 stroke-[3]" />
    </CheckboxPrimitive.Indicator>
  </CheckboxPrimitive.Root>
))
Checkbox.displayName = CheckboxPrimitive.Root.displayName

export { Checkbox }
