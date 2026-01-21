/**
 * Progress Component
 * 
 * A modern visual progress indicator with gradient fill and animations.
 * Features smooth transitions and optional glow effect.
 * 
 * @component
 */

'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

interface ProgressProps extends React.HTMLAttributes<HTMLDivElement> {
  value?: number;
  max?: number;
  variant?: 'default' | 'gradient' | 'success' | 'warning';
  size?: 'sm' | 'md' | 'lg';
  showValue?: boolean;
}

const Progress = React.forwardRef<HTMLDivElement, ProgressProps>(
  ({ className, value = 0, max = 100, variant = 'default', size = 'md', showValue = false, ...props }, ref) => {
    const percentage = Math.min(100, Math.max(0, (value / max) * 100));
    
    const sizeClasses = {
      sm: 'h-1.5',
      md: 'h-2.5',
      lg: 'h-4',
    };

    const variantClasses = {
      default: 'bg-primary',
      gradient: 'bg-gradient-to-r from-primary via-primary/80 to-purple-500',
      success: 'bg-gradient-to-r from-emerald-500 to-green-500',
      warning: 'bg-gradient-to-r from-amber-500 to-orange-500',
    };
    
    return (
      <div className="relative w-full">
        <div
          ref={ref}
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={max}
          aria-valuenow={value}
          className={cn(
            'relative w-full overflow-hidden rounded-full',
            'bg-secondary/50 backdrop-blur-sm',
            sizeClasses[size],
            className
          )}
          {...props}
        >
          <div
            className={cn(
              'h-full transition-all duration-500 ease-out rounded-full',
              variantClasses[variant],
              // Glow effect for gradient variant
              variant === 'gradient' && 'shadow-[0_0_10px_rgba(var(--primary),0.3)]'
            )}
            style={{ width: `${percentage}%` }}
          />
          {/* Shimmer animation overlay */}
          {percentage > 0 && percentage < 100 && (
            <div 
              className="absolute inset-0 overflow-hidden rounded-full"
              style={{ width: `${percentage}%` }}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer" />
            </div>
          )}
        </div>
        {showValue && (
          <span className="absolute right-0 -top-6 text-xs font-medium text-muted-foreground">
            {Math.round(percentage)}%
          </span>
        )}
      </div>
    );
  }
);
Progress.displayName = 'Progress';

export { Progress };
