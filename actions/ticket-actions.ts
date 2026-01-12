/**
 * Server Actions for Ticket Operations
 * 
 * Next.js 14 Server Actions provide a way to perform server-side operations
 * directly from components without creating API routes.
 * 
 * Benefits:
 * - Type-safe function calls
 * - No need to manually handle fetch() calls
 * - Automatic serialization/deserialization
 * - Progressive enhancement support
 */

'use server';

import { revalidatePath } from 'next/cache';
import { 
  getTickets, 
  getTicketById, 
  createTicket, 
  updateTicket, 
  deleteTicket,
  getDetailedAnalytics
} from '@/lib/db/queries';
import { CreateTicketDto, UpdateTicketDto, Ticket } from '@/types/ticket';

/**
 * Fetch all tickets with optional status filter
 * 
 * @param status - Optional status filter
 * @param limit - Maximum number of results
 * @returns Promise with tickets array
 */
export async function fetchTicketsAction(
  status?: 'open' | 'in_progress' | 'closed',
  limit = 50
) {
  try {
    const tickets = await getTickets(status, limit);
    return { success: true, data: tickets };
  } catch (error: any) {
    console.error('[fetchTicketsAction] Error:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Fetch a single ticket by ID
 * 
 * @param ticketId - The ticket UUID
 * @returns Promise with ticket data
 */
export async function fetchTicketByIdAction(ticketId: string) {
  try {
    const ticket = await getTicketById(ticketId);
    return { success: true, data: ticket };
  } catch (error: any) {
    console.error('[fetchTicketByIdAction] Error:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Create a new ticket
 * 
 * @param ticketData - Ticket creation payload
 * @returns Promise with created ticket
 */
export async function createTicketAction(ticketData: CreateTicketDto) {
  try {
    const newTicket = await createTicket(ticketData);
    
    // Revalidate the tickets list page
    revalidatePath('/dashboard/tickets');
    revalidatePath('/dashboard');
    
    return { success: true, data: newTicket };
  } catch (error: any) {
    console.error('[createTicketAction] Error:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Update an existing ticket
 * 
 * @param ticketId - The ticket UUID
 * @param updates - Partial ticket data to update
 * @returns Promise with updated ticket
 */
export async function updateTicketAction(
  ticketId: string,
  updates: UpdateTicketDto
) {
  try {
    const updatedTicket = await updateTicket(ticketId, updates);
    
    // Revalidate affected pages
    revalidatePath('/dashboard/tickets');
    revalidatePath(`/dashboard/tickets/${ticketId}`);
    revalidatePath('/dashboard');
    
    return { success: true, data: updatedTicket };
  } catch (error: any) {
    console.error('[updateTicketAction] Error:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Delete a ticket
 * 
 * @param ticketId - The ticket UUID
 * @returns Promise with success status
 */
export async function deleteTicketAction(ticketId: string) {
  try {
    await deleteTicket(ticketId);
    
    // Revalidate the tickets list page
    revalidatePath('/dashboard/tickets');
    revalidatePath('/dashboard');
    
    return { success: true };
  } catch (error: any) {
    console.error('[deleteTicketAction] Error:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Mark a ticket as in progress
 * 
 * @param ticketId - The ticket UUID
 * @returns Promise with updated ticket
 */
export async function markTicketInProgressAction(ticketId: string) {
  return updateTicketAction(ticketId, { status: 'in_progress' });
}

/**
 * Close a ticket
 * 
 * @param ticketId - The ticket UUID
 * @returns Promise with updated ticket
 */
export async function closeTicketAction(ticketId: string) {
  return updateTicketAction(ticketId, { 
    status: 'closed',
    resolved_at: new Date().toISOString()
  });
}
/**
 * Analytics sayfası için detaylı istatistikleri getirir
 * Gerçek veritabanı verilerinden hesaplanır
 * 
 * @returns Promise with detailed analytics data
 */
export async function fetchDetailedAnalyticsAction() {
  try {
    const analytics = await getDetailedAnalytics();
    return { success: true, data: analytics };
  } catch (error: any) {
    console.error('[fetchDetailedAnalyticsAction] Error:', error);
    return { success: false, error: error.message };
  }
}