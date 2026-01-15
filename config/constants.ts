/**
 * Application Constants
 * 
 * Central location for all constant values used throughout the application.
 * This includes UI configurations, business rules, and display settings.
 */

import { SentimentType, PriorityLevel, TicketStatus } from '@/types/ticket';

/**
 * Sentiment Display Configuration
 * Maps sentiment types to their visual representation
 */
export const SENTIMENT_CONFIG: Record<SentimentType, {
  label: string;
  color: string;
  bgColor: string;
  icon: string;
  emoji: string;
}> = {
  angry: {
    label: 'Very Angry',
    color: 'text-red-700',
    bgColor: 'bg-red-500',
    icon: '😡',
    emoji: '😡',
  },
  neutral: {
    label: 'Neutral',
    color: 'text-blue-700',
    bgColor: 'bg-blue-500',
    icon: '🤔',
    emoji: '🤔',
  },
  potential: {
    label: 'Potential Customer',
    color: 'text-purple-700',
    bgColor: 'bg-purple-500',
    icon: '💼',
    emoji: '💼',
  },
  satisfied: {
    label: 'Satisfied',
    color: 'text-green-700',
    bgColor: 'bg-green-500',
    icon: '😊',
    emoji: '😊',
  },
};

/**
 * Priority Display Configuration
 * Maps priority levels to their visual representation
 */
export const PRIORITY_CONFIG: Record<PriorityLevel, {
  label: string;
  color: string;
  bgColor: string;
}> = {
  urgent: {
    label: 'Urgent',
    color: 'text-red-600',
    bgColor: 'bg-red-50',
  },
  high: {
    label: 'High',
    color: 'text-orange-600',
    bgColor: 'bg-orange-50',
  },
  normal: {
    label: 'Normal',
    color: 'text-blue-600',
    bgColor: 'bg-blue-50',
  },
  low: {
    label: 'Low',
    color: 'text-gray-600',
    bgColor: 'bg-gray-50',
  },
};

/**
 * Status Display Configuration
 * Maps ticket statuses to their visual representation
 */
export const STATUS_CONFIG: Record<TicketStatus, {
  label: string;
  color: string;
  bgColor: string;
}> = {
  open: {
    label: 'Open',
    color: 'text-yellow-700',
    bgColor: 'bg-yellow-100',
  },
  in_progress: {
    label: 'In Progress',
    color: 'text-blue-700',
    bgColor: 'bg-blue-100',
  },
  closed: {
    label: 'Closed',
    color: 'text-gray-700',
    bgColor: 'bg-gray-100',
  },
};

/**
 * Pagination Settings
 */
export const ITEMS_PER_PAGE = 20;
export const MAX_ITEMS_PER_PAGE = 100;

/**
 * Auto-refresh Interval (milliseconds)
 * Polling interval for fetching new tickets
 * Set to 3 seconds for near-realtime experience
 */
export const REFRESH_INTERVAL = 3000; // 3 seconds

/**
 * Date Format Settings
 */
export const DATE_FORMAT = {
  SHORT: 'DD/MM/YYYY',
  LONG: 'DD MMMM YYYY',
  WITH_TIME: 'DD/MM/YYYY HH:mm',
  FULL: 'DD MMMM YYYY HH:mm:ss',
};

/**
 * API Timeout Settings (milliseconds)
 */
export const API_TIMEOUT = 10000; // 10 seconds

/**
 * Local Storage Keys
 */
export const STORAGE_KEYS = {
  THEME: 'deskai-theme',
  SIDEBAR_STATE: 'deskai-sidebar-collapsed',
  USER_PREFERENCES: 'deskai-user-prefs',
} as const;

/**
 * Chart Colors (for dashboard graphs)
 */
export const CHART_COLORS = {
  primary: '#3b82f6',
  success: '#10b981',
  warning: '#f59e0b',
  danger: '#ef4444',
  info: '#06b6d4',
  purple: '#8b5cf6',
  gray: '#6b7280',
};

/**
 * Debounce Delay for Search (milliseconds)
 */
export const SEARCH_DEBOUNCE_DELAY = 300;

/**
 * Maximum Message Length for Display
 */
export const MAX_MESSAGE_PREVIEW_LENGTH = 100;

/**
 * AI Configuration (will be used later)
 */
export const AI_CONFIG = {
  MAX_TOKENS: 500,
  TEMPERATURE: 0.7,
  MODEL: 'gpt-4o',
} as const;
