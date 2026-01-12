/**
 * Utility Functions
 * 
 * Common helper functions used throughout the application.
 * These are pure functions with no side effects.
 */

import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

/**
 * Merge Tailwind CSS classes with proper precedence
 * 
 * Combines clsx and tailwind-merge for optimal class handling.
 * Later classes override earlier ones (e.g., 'text-red-500' overrides 'text-blue-500')
 * 
 * @param inputs - Class names to merge
 * @returns Merged class string
 * 
 * @example
 * ```ts
 * cn('px-4 py-2', 'bg-blue-500', condition && 'hover:bg-blue-600')
 * ```
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Format date to relative time string (English locale)
 * 
 * Converts timestamps to human-readable relative time:
 * - "Just now" (just now)
 * - "5 minutes ago" (5 minutes ago)
 * - "2 hours ago" (2 hours ago)
 * - "3 days ago" (3 days ago)
 * - "Dec 15, 2024" (absolute date for older items)
 * 
 * @param date - Date string or Date object
 * @returns Formatted date string
 */
export function formatDate(date: string | Date): string {
  const d = new Date(date);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  // Less than 1 minute
  if (diffMins < 1) return 'Just now';
  
  // Less than 1 hour
  if (diffMins < 60) return `${diffMins} minutes ago`;
  
  // Less than 24 hours
  if (diffHours < 24) return `${diffHours} hours ago`;
  
  // Less than 7 days
  if (diffDays < 7) return `${diffDays} days ago`;

  // Older than 7 days: show absolute date
  return d.toLocaleDateString('en-US', { 
    day: 'numeric', 
    month: 'short', 
    year: 'numeric' 
  });
}

/**
 * Format date to absolute timestamp
 * 
 * @param date - Date string or Date object
 * @returns Formatted date string (MM/DD/YYYY HH:MM)
 */
export function formatAbsoluteDate(date: string | Date): string {
  const d = new Date(date);
  return d.toLocaleString('en-US', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Truncate text to specified length with ellipsis
 * 
 * @param text - Text to truncate
 * @param maxLength - Maximum character length
 * @returns Truncated text with ellipsis if needed
 * 
 * @example
 * ```ts
 * truncateText('This is a long message', 10)
 * // Returns: "This is a..."
 * ```
 */
export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength) + '...';
}

/**
 * Extract initials from full name
 * 
 * @param name - Full name string
 * @returns Initials (max 2 characters)
 * 
 * @example
 * ```ts
 * getInitials('John Doe') // Returns: "JD"
 * getInitials('Jane') // Returns: "JA"
 * ```
 */
export function getInitials(name: string): string {
  const parts = name.trim().split(' ');
  
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  
  return name.slice(0, 2).toUpperCase();
}

/**
 * Generate a random hex color
 * Useful for avatar backgrounds
 * 
 * @param seed - Optional seed for consistent colors
 * @returns Hex color string
 */
export function generateColorFromString(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  }
  
  const color = Math.floor(Math.abs((Math.sin(hash) * 16777215) % 1) * 16777215);
  return '#' + color.toString(16).padStart(6, '0');
}

/**
 * Format number with thousand separators
 * 
 * @param num - Number to format
 * @returns Formatted number string
 * 
 * @example
 * ```ts
 * formatNumber(1234567) // Returns: "1.234.567"
 * ```
 */
export function formatNumber(num: number): string {
  return num.toLocaleString('tr-TR');
}

/**
 * Calculate reading time estimate for text
 * 
 * @param text - Text content
 * @param wordsPerMinute - Average reading speed (default: 200)
 * @returns Reading time in minutes
 */
export function calculateReadingTime(text: string, wordsPerMinute = 200): number {
  const words = text.trim().split(/\s+/).length;
  return Math.ceil(words / wordsPerMinute);
}

/**
 * Sleep utility for async operations
 * 
 * @param ms - Milliseconds to sleep
 * @returns Promise that resolves after delay
 */
export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}
