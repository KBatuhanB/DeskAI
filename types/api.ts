import { Ticket, SentimentType, PriorityLevel } from './ticket';

/**
 * Generic API Response Wrapper
 * Standardizes all API responses across the application
 * @template T - The type of data being returned
 */
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  timestamp?: string;
}

/**
 * Paginated Tickets Response
 * Used for ticket list endpoints with pagination support
 */
export interface TicketsResponse {
  tickets: Ticket[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

/**
 * AI Sentiment Analysis Response
 * Returned from OpenAI analysis endpoint
 */
export interface AIAnalysisResponse {
  sentiment: SentimentType;
  priority: PriorityLevel;
  keywords: string[];
  confidence: number; // 0-1 scale
  reasoning?: string; // Optional explanation from AI
}

/**
 * AI-Generated Reply Response
 * Returned from reply generation endpoint
 */
export interface AIReplyResponse {
  reply: string;
  tone: string; // e.g., "empathetic", "professional", "apologetic"
  estimated_resolution_time?: string;
  confidence: number;
}

/**
 * Dashboard Statistics Interface
 * Aggregated metrics for the main dashboard
 */
export interface DashboardStats {
  total_tickets: number;
  open_tickets: number;
  closed_today: number;
  urgent_tickets: number;
  ai_resolved: number; // Tickets resolved using AI suggestions
  avg_response_time: number; // In minutes
  sentiment_breakdown: {
    angry: number;
    neutral: number;
    satisfied: number;
    potential: number;
  };
  daily_trend: Array<{
    date: string;
    count: number;
  }>;
}

/**
 * Error Response Interface
 * Standardized error structure for API failures
 */
export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, any>;
  statusCode: number;
}
