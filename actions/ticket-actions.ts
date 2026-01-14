/**
 * Server Actions for Ticket Operations
 * 
 * Next.js 14 Server Actions provide a way to perform server-side operations
 * directly from components without creating API routes.
 * 
 * Security Features:
 * - Zod validation for all inputs
 * - Sanitization of user-provided data
 * - Type-safe function calls
 * - Error handling with safe messages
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
import { 
  validationSchemas, 
  createTicketSchema, 
  updateTicketSchema,
  safeValidateInput 
} from '@/lib/utils/sanitize';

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
    // Validate status if provided
    if (status) {
      const statusValidation = validationSchemas.ticketStatus.safeParse(status);
      if (!statusValidation.success) {
        return { success: false, error: 'Invalid status value' };
      }
    }
    
    // Validate limit
    const limitValidation = validationSchemas.limit.safeParse(limit);
    if (!limitValidation.success) {
      return { success: false, error: 'Invalid limit value' };
    }

    const tickets = await getTickets(status, limitValidation.data);
    return { success: true, data: tickets };
  } catch (error: any) {
    console.error('[fetchTicketsAction] Error:', error);
    return { success: false, error: 'Failed to fetch tickets' };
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
    // Validate ticket ID format
    const idValidation = validationSchemas.ticketId.safeParse(ticketId);
    if (!idValidation.success) {
      return { success: false, error: 'Invalid ticket ID format' };
    }

    const ticket = await getTicketById(ticketId);
    return { success: true, data: ticket };
  } catch (error: any) {
    console.error('[fetchTicketByIdAction] Error:', error);
    return { success: false, error: 'Failed to fetch ticket' };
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
    // Validate input with Zod schema
    const validation = safeValidateInput(createTicketSchema, ticketData);
    if (!validation.success) {
      return { success: false, error: 'Invalid ticket data' };
    }

    const newTicket = await createTicket(validation.data);
    
    // Revalidate the tickets list page
    revalidatePath('/dashboard/tickets');
    revalidatePath('/dashboard');
    
    return { success: true, data: newTicket };
  } catch (error: any) {
    console.error('[createTicketAction] Error:', error);
    return { success: false, error: 'Failed to create ticket' };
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
    // Validate ticket ID
    const idValidation = validationSchemas.ticketId.safeParse(ticketId);
    if (!idValidation.success) {
      return { success: false, error: 'Invalid ticket ID format' };
    }

    // Validate update data
    const updateValidation = safeValidateInput(updateTicketSchema, updates);
    if (!updateValidation.success) {
      return { success: false, error: 'Invalid update data' };
    }

    const updatedTicket = await updateTicket(ticketId, updateValidation.data);
    
    // Revalidate affected pages
    revalidatePath('/dashboard/tickets');
    revalidatePath(`/dashboard/tickets/${ticketId}`);
    revalidatePath('/dashboard');
    
    return { success: true, data: updatedTicket };
  } catch (error: any) {
    console.error('[updateTicketAction] Error:', error);
    return { success: false, error: 'Failed to update ticket' };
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
    // Validate ticket ID
    const idValidation = validationSchemas.ticketId.safeParse(ticketId);
    if (!idValidation.success) {
      return { success: false, error: 'Invalid ticket ID format' };
    }

    await deleteTicket(ticketId);
    
    // Revalidate the tickets list page
    revalidatePath('/dashboard/tickets');
    revalidatePath('/dashboard');
    
    return { success: true };
  } catch (error: any) {
    console.error('[deleteTicketAction] Error:', error);
    return { success: false, error: 'Failed to delete ticket' };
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
    return { success: false, error: 'Failed to fetch analytics' };
  }
}