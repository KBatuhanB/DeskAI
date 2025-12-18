/**
 * Ticket Status Types
 * Represents the current state of a customer support ticket
 */
export type TicketStatus = 'open' | 'in_progress' | 'closed';

/**
 * Sentiment Analysis Types
 * AI-detected emotional state of the customer message
 * - angry: Customer is frustrated or angry (requires urgent attention)
 * - neutral: Standard inquiry or request
 * - potential: Potential customer asking for information/pricing
 * - satisfied: Customer expressing satisfaction or gratitude
 */
export type SentimentType = 'angry' | 'neutral' | 'satisfied' | 'potential';

/**
 * Priority Level Types
 * AI-determined urgency level for ticket handling
 */
export type PriorityLevel = 'urgent' | 'high' | 'normal' | 'low';

/**
 * Core Ticket Interface
 * Represents a customer support ticket in the system
 * 
 * Note: This interface matches the actual Supabase Mail table schema.
 * The database does NOT have an 'updated_at' column.
 */
export interface Ticket {
  id: string;
  customer_name: string;
  customer_email: string | null;
  message_text: string;
  status: TicketStatus;
  ai_sentiment: SentimentType;
  ai_priority: PriorityLevel;
  created_at: string;
  resolved_at: string | null;
  ai_suggested_reply: string | null;
}

/**
 * Extended Ticket Interface with Analytics
 * Includes calculated metrics for reporting
 */
export interface TicketWithStats extends Ticket {
  response_time?: number; // Time to first response in minutes
  resolution_time?: number; // Time to resolution in minutes
}

/**
 * Ticket Creation Payload
 * Used when creating new tickets via API
 */
export interface CreateTicketDto {
  customer_name: string;
  customer_email?: string;
  message_text: string;
}

/**
 * Ticket Update Payload
 * Partial updates allowed for existing tickets
 */
export interface UpdateTicketDto {
  status?: TicketStatus;
  ai_sentiment?: SentimentType;
  ai_priority?: PriorityLevel;
  ai_suggested_reply?: string;
  resolved_at?: string;
}
