/**
 * Database Query Functions
 * 
 * This module contains all database query logic for the tickets table.
 * Each function is typed and includes error handling.
 * 
 * Architecture Pattern: Repository Pattern
 * - Separates data access logic from business logic
 * - Makes testing easier (can mock these functions)
 * - Provides a clean API for components to use
 * 
 * Note: Uses supabaseAdmin (service role) for server-side operations
 * to bypass RLS policies.
 */

import { supabaseAdmin, handleSupabaseError } from './supabase';
import { Ticket, TicketStatus, CreateTicketDto, UpdateTicketDto, SentimentType, PriorityLevel } from '@/types/ticket';
import { Database } from '@/types/database';
import { DashboardStats } from '@/types/api';

// Use admin client for all server-side operations (bypasses RLS)
const supabase = supabaseAdmin;

type TicketRow = Database['public']['Tables']['Mail']['Row'];
type TicketInsert = Database['public']['Tables']['Mail']['Insert'];
type TicketUpdate = Database['public']['Tables']['Mail']['Update'];

// ============================================================================
// DATA NORMALIZATION UTILITIES
// ============================================================================

/**
 * Valid status values (lowercase)
 */
const VALID_STATUSES: TicketStatus[] = ['open', 'in_progress', 'closed'];

/**
 * Valid sentiment values (lowercase)
 */
const VALID_SENTIMENTS: SentimentType[] = ['angry', 'neutral', 'satisfied', 'potential'];

/**
 * Valid priority values (lowercase)
 */
const VALID_PRIORITIES: PriorityLevel[] = ['urgent', 'high', 'normal', 'low'];

/**
 * Normalize status value to lowercase
 * Handles inconsistent casing from database (e.g., 'Open' vs 'open')
 * 
 * @param status - Raw status from database
 * @returns Normalized lowercase status or default 'open'
 */
function normalizeStatus(status: string | null | undefined): TicketStatus {
  const normalized = (status || '').toLowerCase().trim() as TicketStatus;
  return VALID_STATUSES.includes(normalized) ? normalized : 'open';
}

/**
 * Normalize sentiment value to lowercase
 * 
 * @param sentiment - Raw sentiment from database
 * @returns Normalized lowercase sentiment or default 'neutral'
 */
function normalizeSentiment(sentiment: string | null | undefined): SentimentType {
  const normalized = (sentiment || '').toLowerCase().trim() as SentimentType;
  return VALID_SENTIMENTS.includes(normalized) ? normalized : 'neutral';
}

/**
 * Normalize priority value to lowercase
 * 
 * @param priority - Raw priority from database
 * @returns Normalized lowercase priority or default 'normal'
 */
function normalizePriority(priority: string | null | undefined): PriorityLevel {
  const normalized = (priority || '').toLowerCase().trim() as PriorityLevel;
  return VALID_PRIORITIES.includes(normalized) ? normalized : 'normal';
}

/**
 * Normalize a ticket row from database to consistent format
 * Ensures all enum fields are lowercase for consistent comparison
 * 
 * @param row - Raw ticket row from Supabase
 * @returns Normalized Ticket object
 */
function normalizeTicket(row: TicketRow): Ticket {
  return {
    ...row,
    status: normalizeStatus(row.status),
    ai_sentiment: normalizeSentiment(row.ai_sentiment),
    ai_priority: normalizePriority(row.ai_priority),
  };
}

// ============================================================================
// QUERY FUNCTIONS
// ============================================================================

/**
 * Fetch all tickets with optional filtering
 * 
 * @param status - Optional status filter ('open', 'in_progress', 'closed')
 * @param limit - Maximum number of tickets to return (default: 50)
 * @returns Array of tickets ordered by creation date (newest first)
 * 
 * @example
 * ```ts
 * const openTickets = await getTickets('open', 20);
 * const allTickets = await getTickets();
 * ```
 */
export async function getTickets(status?: TicketStatus, limit = 50): Promise<Ticket[]> {
  try {
    // Fetch all tickets first, then filter in memory for case-insensitive matching
    const { data, error } = await supabase
      .from('Mail')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw new Error(handleSupabaseError(error));
    
    // Normalize all tickets
    let tickets = ((data as TicketRow[]) || []).map(normalizeTicket);

    // Filter by status if provided (case-insensitive)
    if (status) {
      const normalizedStatus = status.toLowerCase() as TicketStatus;
      tickets = tickets.filter(t => t.status === normalizedStatus);
    }

    // Apply limit
    return tickets.slice(0, limit);
  } catch (error) {
    console.error('[getTickets] Error:', error);
    throw error;
  }
}

/**
 * Fetch a single ticket by ID
 * 
 * @param id - The ticket UUID
 * @returns Single ticket object
 * @throws Error if ticket not found
 */
export async function getTicketById(id: string): Promise<Ticket> {
  try {
    const { data, error } = await supabase
      .from('Mail')
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw new Error(handleSupabaseError(error));
    if (!data) throw new Error('Ticket not found');

    return normalizeTicket(data as TicketRow);
  } catch (error) {
    console.error('[getTicketById] Error:', error);
    throw error;
  }
}

/**
 * Create a new ticket
 * 
 * @param ticketData - Ticket creation payload
 * @returns Newly created ticket
 * 
 * @example
 * ```ts
 * const newTicket = await createTicket({
 *   customer_name: 'John Doe',
 *   customer_email: 'john@example.com',
 *   message_text: 'Where is my package?'
 * });
 * ```
 */
export async function createTicket(ticketData: CreateTicketDto): Promise<Ticket> {
  try {
    const insertData: TicketInsert = {
      customer_name: ticketData.customer_name,
      customer_email: ticketData.customer_email,
      message_text: ticketData.message_text,
      status: 'open',
      ai_sentiment: 'neutral', // Will be updated by AI analysis
      ai_priority: 'normal',   // Will be updated by AI analysis
    };

    const { data, error } = await supabase
      .from('Mail')
      .insert([insertData])
      .select()
      .single();

    if (error) throw new Error(handleSupabaseError(error));
    if (!data) throw new Error('Failed to create ticket');

    return data as Ticket;
  } catch (error) {
    console.error('[createTicket] Error:', error);
    throw error;
  }
}

/**
 * Update an existing ticket
 * 
 * @param id - Ticket UUID
 * @param updates - Partial ticket data to update
 * @returns Updated ticket
 */
export async function updateTicket(id: string, updates: UpdateTicketDto): Promise<Ticket> {
  try {
    // Only include fields that exist in the database schema
    const updateData: TicketUpdate = {
      ...updates,
    };

    console.log('[updateTicket] Updating ticket:', id, 'with data:', JSON.stringify(updateData));

    const { data, error } = await supabase
      .from('Mail')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('[updateTicket] Supabase error:', error);
      throw new Error(handleSupabaseError(error));
    }
    
    if (!data) {
      throw new Error(`Ticket not found with ID: ${id}`);
    }

    console.log('[updateTicket] Updated ticket result:', JSON.stringify(data));
    return data as Ticket;
  } catch (error) {
    console.error('[updateTicket] Error:', error);
    throw error;
  }
}

/**
 * Delete a ticket permanently
 * 
 * @param id - Ticket UUID
 * @throws Error if deletion fails
 */
export async function deleteTicket(id: string): Promise<void> {
  try {
    const { error } = await supabase
      .from('Mail')
      .delete()
      .eq('id', id);

    if (error) throw new Error(handleSupabaseError(error));
  } catch (error) {
    console.error('[deleteTicket] Error:', error);
    throw error;
  }
}

/**
 * Get dashboard statistics and analytics
 * 
 * @returns Aggregated statistics for dashboard display
 * 
 * This function calculates:
 * - Total ticket count
 * - Open tickets
 * - Tickets closed today
 * - Urgent tickets requiring attention
 * - AI-resolved tickets
 * - Sentiment breakdown
 */
export async function getDashboardStats(): Promise<DashboardStats> {
  try {
    const { data: allTickets, error } = await supabase
      .from('Mail')
      .select('*');

    if (error) throw new Error(handleSupabaseError(error));

    // Normalize all tickets for consistent comparisons
    const tickets = ((allTickets as TicketRow[]) || []).map(normalizeTicket);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    // Calculate sentiment breakdown
    const sentimentBreakdown = {
      angry: tickets.filter(t => t.ai_sentiment === 'angry').length,
      neutral: tickets.filter(t => t.ai_sentiment === 'neutral').length,
      satisfied: tickets.filter(t => t.ai_sentiment === 'satisfied').length,
      potential: tickets.filter(t => t.ai_sentiment === 'potential').length,
    };

    // Calculate daily trend (last 7 days)
    const dailyTrend = Array.from({ length: 7 }, (_, i) => {
      const date = new Date(now);
      date.setDate(date.getDate() - (6 - i));
      const dateStr = date.toISOString().split('T')[0];
      
      const count = tickets.filter(t => {
        const ticketDate = new Date(t.created_at).toISOString().split('T')[0];
        return ticketDate === dateStr;
      }).length;

      return { date: dateStr, count };
    });

    // All comparisons are now case-insensitive due to normalizeTicket
    const stats: DashboardStats = {
      total_tickets: tickets.length,
      open_tickets: tickets.filter(t => t.status === 'open').length,
      closed_today: tickets.filter(t => {
        const resolvedDate = t.resolved_at ? new Date(t.resolved_at) : null;
        return resolvedDate && resolvedDate >= today && t.status === 'closed';
      }).length,
      urgent_tickets: tickets.filter(t => 
        t.ai_priority === 'urgent' && t.status === 'open'
      ).length,
      ai_resolved: tickets.filter(t => 
        t.ai_suggested_reply && t.status === 'closed'
      ).length,
      avg_response_time: 0, // TODO: Calculate from response timestamps
      sentiment_breakdown: sentimentBreakdown,
      daily_trend: dailyTrend,
    };

    return stats;
  } catch (error) {
    console.error('[getDashboardStats] Error:', error);
    throw error;
  }
}

/**
 * Order data interface for RAG context
 */
export interface OrderData {
  order_id: string;
  customer_name: string;
  customer_email: string | null;
  status: string;
  tracking_number?: string | null;
  estimated_delivery?: string | null;
  carrier?: string | null;
  created_at: string;
  updated_at?: string | null;
}

/**
 * Fetch order/ticket by order ID pattern
 * 
 * This searches for tickets that contain the order ID in their
 * message_text or have a matching pattern.
 * 
 * @param orderId - Order ID to search for (e.g., "ORD-12345")
 * @returns Order data if found, null otherwise
 * 
 * @example
 * ```ts
 * const order = await getOrderByOrderId('ORD-12345');
 * if (order) {
 *   console.log(order.status);
 * }
 * ```
 */
export async function getOrderByOrderId(orderId: string): Promise<OrderData | null> {
  try {
    // Normalize order ID format
    const normalizedId = orderId.toUpperCase().trim();
    
    // Search in message_text for order references
    const { data, error } = await supabase
      .from('Mail')
      .select('*')
      .or(`message_text.ilike.%${normalizedId}%,customer_name.ilike.%${normalizedId}%`)
      .order('created_at', { ascending: false })
      .limit(1);

    if (error) throw new Error(handleSupabaseError(error));
    
    if (!data || data.length === 0) {
      return null;
    }

    const ticket = data[0] as TicketRow;
    
    // Map ticket to order data format
    return {
      order_id: normalizedId,
      customer_name: ticket.customer_name,
      customer_email: ticket.customer_email,
      status: ticket.status,
      tracking_number: extractTrackingFromMessage(ticket.message_text),
      estimated_delivery: null, // Would need additional data source
      carrier: 'Express', // Default carrier
      created_at: ticket.created_at,
      updated_at: ticket.resolved_at,
    };
  } catch (error) {
    console.error('[getOrderByOrderId] Error:', error);
    return null;
  }
}

/**
 * Extract tracking number from message text if present
 */
function extractTrackingFromMessage(text: string): string | null {
  // Common tracking number patterns
  const patterns = [
    /\b([A-Z]{2}\d{9}[A-Z]{2})\b/i,  // International format
    /\b(1Z[A-Z0-9]{16})\b/i,          // UPS-like format
    /\b(\d{12,22})\b/,                 // Numeric tracking
  ];
  
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) return match[1];
  }
  
  return null;
}

// ============================================================================
// ANALYTICS QUERIES
// ============================================================================

/**
 * Detaylı analytics verileri için interface
 */
export interface DetailedAnalytics {
  // Müşteri metrikleri
  total_customers: number;
  repeat_customers: number;
  new_customers_this_month: number;
  
  // Performans metrikleri
  response_time_goal_progress: number;
  resolution_goal_progress: number;
  
  // AI metrikleri
  ai_suggestions_used: number;
  ai_accuracy_rate: number;
  ai_avg_confidence: number;
  
  // Zaman bazlı dağılımlar
  hourly_distribution: Array<{ hour: string; count: number }>;
  weekly_distribution: Array<{ day: string; count: number }>;
  
  // Trend verileri
  resolution_rate_change: number;
  response_time_change: number;
  ai_resolution_change: number;
  urgent_ticket_change: number;
}

/**
 * Analytics sayfası için detaylı istatistikleri hesaplar
 * Gerçek verilerden yola çıkar, hiç mock data kullanmaz
 * 
 * @returns Detaylı analytics verileri
 */
export async function getDetailedAnalytics(): Promise<DetailedAnalytics> {
  try {
    // Tüm ticketları çek
    const { data: allTickets, error } = await supabase
      .from('Mail')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw new Error(handleSupabaseError(error));

    const tickets = ((allTickets as TicketRow[]) || []).map(normalizeTicket);
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    // ========================================================================
    // Müşteri Metrikleri (Benzersiz email bazlı)
    // ========================================================================
    const uniqueEmails = new Set(tickets.map(t => t.customer_email?.toLowerCase()).filter(Boolean));
    const totalCustomers = uniqueEmails.size;

    // Tekrar eden müşteriler (birden fazla ticket açan)
    const emailCounts = new Map<string, number>();
    tickets.forEach(t => {
      if (t.customer_email) {
        const email = t.customer_email.toLowerCase();
        emailCounts.set(email, (emailCounts.get(email) || 0) + 1);
      }
    });
    const repeatCustomers = Array.from(emailCounts.values()).filter(count => count > 1).length;

    // Bu ay yeni müşteriler
    const newThisMonth = tickets.filter(t => {
      const ticketDate = new Date(t.created_at);
      return ticketDate >= monthStart && t.customer_email;
    }).length;

    // ========================================================================
    // Performans Hedefleri (Son 30 gün bazlı)
    // ========================================================================
    const recentTickets = tickets.filter(t => new Date(t.created_at) >= thirtyDaysAgo);
    const resolvedRecent = recentTickets.filter(t => t.status === 'closed').length;
    const resolutionGoalProgress = recentTickets.length > 0 
      ? Math.round((resolvedRecent / recentTickets.length) * 100)
      : 0;

    // Ortalama yanıt süresi hedefi (24 saat içinde yanıt oranı)
    const respondedQuickly = recentTickets.filter(t => {
      if (t.resolved_at) {
        const responseTime = new Date(t.resolved_at).getTime() - new Date(t.created_at).getTime();
        const hoursToResolve = responseTime / (1000 * 60 * 60);
        return hoursToResolve <= 24;
      }
      return false;
    }).length;
    const responseTimeGoalProgress = recentTickets.length > 0
      ? Math.round((respondedQuickly / recentTickets.length) * 100)
      : 0;

    // ========================================================================
    // AI Metrikleri
    // ========================================================================
    const aiSuggestionsUsed = tickets.filter(t => 
      t.ai_suggested_reply && t.ai_suggested_reply.length > 0
    ).length;

    // AI başarı oranı: AI önerisi olan ve çözülmüş ticketlar
    const aiSuggested = tickets.filter(t => t.ai_suggested_reply && t.ai_suggested_reply.length > 0);
    const aiSuccessful = aiSuggested.filter(t => t.status === 'closed').length;
    const aiAccuracyRate = aiSuggested.length > 0
      ? Number(((aiSuccessful / aiSuggested.length) * 100).toFixed(1))
      : 0;

    // Ortalama AI confidence (confidence > 0 olanlardan)
    const ticketsWithConfidence = tickets.filter(t => 
      t.ai_confidence && t.ai_confidence > 0
    );
    const avgConfidence = ticketsWithConfidence.length > 0
      ? Number((ticketsWithConfidence.reduce((sum, t) => sum + (t.ai_confidence || 0), 0) / ticketsWithConfidence.length).toFixed(2))
      : 0;

    // ========================================================================
    // Saatlik Dağılım (24 saat)
    // ========================================================================
    const hourlyDistribution = Array.from({ length: 24 }, (_, hour) => {
      const count = tickets.filter(t => {
        const ticketHour = new Date(t.created_at).getHours();
        return ticketHour === hour;
      }).length;
      
      return {
        hour: `${hour.toString().padStart(2, '0')}:00`,
        count
      };
    });

    // ========================================================================
    // Haftalık Dağılım (Pazar-Cumartesi)
    // ========================================================================
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const weeklyDistribution = Array.from({ length: 7 }, (_, dayIndex) => {
      const count = tickets.filter(t => {
        const ticketDay = new Date(t.created_at).getDay();
        return ticketDay === dayIndex;
      }).length;
      
      return {
        day: dayNames[dayIndex],
        count
      };
    });

    // ========================================================================
    // Trend Değişimleri (Son 30 gün vs Önceki 30 gün karşılaştırması)
    // ========================================================================
    const last30Days = tickets.filter(t => new Date(t.created_at) >= thirtyDaysAgo);
    const previous30Days = tickets.filter(t => {
      const date = new Date(t.created_at);
      return date >= sixtyDaysAgo && date < thirtyDaysAgo;
    });

    // Resolution rate değişimi
    const currentResolutionRate = last30Days.length > 0
      ? (last30Days.filter(t => t.status === 'closed').length / last30Days.length) * 100
      : 0;
    const previousResolutionRate = previous30Days.length > 0
      ? (previous30Days.filter(t => t.status === 'closed').length / previous30Days.length) * 100
      : 0;
    const resolutionRateChange = Number((currentResolutionRate - previousResolutionRate).toFixed(1));

    // Response time değişimi (ortalama çözüm süresi)
    const calcAvgResponseTime = (ticketList: Ticket[]) => {
      const resolved = ticketList.filter(t => t.resolved_at && t.status === 'closed');
      if (resolved.length === 0) return 0;
      
      const totalMinutes = resolved.reduce((sum, t) => {
        const responseTime = new Date(t.resolved_at!).getTime() - new Date(t.created_at).getTime();
        return sum + (responseTime / (1000 * 60));
      }, 0);
      
      return totalMinutes / resolved.length;
    };
    
    const currentAvgResponseTime = calcAvgResponseTime(last30Days);
    const previousAvgResponseTime = calcAvgResponseTime(previous30Days);
    const responseTimeChange = previousAvgResponseTime > 0
      ? Number((((currentAvgResponseTime - previousAvgResponseTime) / previousAvgResponseTime) * 100).toFixed(1))
      : 0;

    // AI resolution değişimi
    const currentAIRate = last30Days.length > 0
      ? (last30Days.filter(t => t.ai_suggested_reply && t.status === 'closed').length / last30Days.length) * 100
      : 0;
    const previousAIRate = previous30Days.length > 0
      ? (previous30Days.filter(t => t.ai_suggested_reply && t.status === 'closed').length / previous30Days.length) * 100
      : 0;
    const aiResolutionChange = Number((currentAIRate - previousAIRate).toFixed(1));

    // Urgent ticket değişimi
    const currentUrgentRate = last30Days.length > 0
      ? (last30Days.filter(t => t.ai_priority === 'urgent').length / last30Days.length) * 100
      : 0;
    const previousUrgentRate = previous30Days.length > 0
      ? (previous30Days.filter(t => t.ai_priority === 'urgent').length / previous30Days.length) * 100
      : 0;
    const urgentTicketChange = Number((currentUrgentRate - previousUrgentRate).toFixed(1));

    return {
      total_customers: totalCustomers,
      repeat_customers: repeatCustomers,
      new_customers_this_month: newThisMonth,
      
      response_time_goal_progress: responseTimeGoalProgress,
      resolution_goal_progress: resolutionGoalProgress,
      
      ai_suggestions_used: aiSuggestionsUsed,
      ai_accuracy_rate: aiAccuracyRate,
      ai_avg_confidence: avgConfidence,
      
      hourly_distribution: hourlyDistribution,
      weekly_distribution: weeklyDistribution,
      
      resolution_rate_change: resolutionRateChange,
      response_time_change: responseTimeChange,
      ai_resolution_change: aiResolutionChange,
      urgent_ticket_change: urgentTicketChange,
    };
  } catch (error) {
    console.error('[getDetailedAnalytics] Error:', error);
    throw error;
  }
}
