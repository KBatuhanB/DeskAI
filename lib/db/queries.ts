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
 */

import { supabase, handleSupabaseError } from './supabase';
import { Ticket, TicketStatus, CreateTicketDto, UpdateTicketDto } from '@/types/ticket';
import { Database } from '@/types/database';
import { DashboardStats } from '@/types/api';

type TicketRow = Database['public']['Tables']['Mail']['Row'];
type TicketInsert = Database['public']['Tables']['Mail']['Insert'];
type TicketUpdate = Database['public']['Tables']['Mail']['Update'];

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
    let query = supabase
      .from('Mail')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (status) {
      query = query.eq('status', status);
    }

    const { data, error } = await query;

    if (error) throw new Error(handleSupabaseError(error));
    
    return (data as TicketRow[]) || [];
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

    return data as Ticket;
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

    const { data, error } = await supabase
      .from('Mail')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) throw new Error(handleSupabaseError(error));
    if (!data) throw new Error('Ticket not found');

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

    const tickets = (allTickets as TicketRow[]) || [];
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

    const stats: DashboardStats = {
      total_tickets: tickets.length,
      open_tickets: tickets.filter(t => t.status === 'open').length,
      closed_today: tickets.filter(t => {
        const resolvedDate = t.resolved_at ? new Date(t.resolved_at) : null;
        return resolvedDate && resolvedDate >= today;
      }).length,
      urgent_tickets: tickets.filter(t => t.ai_priority === 'urgent' && t.status === 'open').length,
      ai_resolved: tickets.filter(t => t.ai_suggested_reply && t.status === 'closed').length,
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
