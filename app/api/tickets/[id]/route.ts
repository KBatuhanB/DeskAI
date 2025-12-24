/**
 * Single Ticket API Route
 * 
 * Handles operations on a specific ticket
 * 
 * Endpoints:
 * - GET /api/tickets/[id] - Fetch single ticket
 * - PUT /api/tickets/[id] - Update ticket
 * - DELETE /api/tickets/[id] - Delete ticket
 */

import { NextRequest } from 'next/server';
import { getTicketById, updateTicket, deleteTicket } from '@/lib/db/queries';
import { 
  successResponse, 
  notFoundResponse, 
  errorResponse 
} from '@/lib/utils/api-response';
import { createLogger } from '@/lib/utils/logger';
import { rateLimit, rateLimitPresets } from '@/lib/middleware/rate-limit';
import { updateTicketSchema, validationSchemas } from '@/lib/utils/sanitize';
import { NotFoundError } from '@/lib/utils/errors';

const logger = createLogger('API:Tickets');

/**
 * GET /api/tickets/[id]
 * Fetch a single ticket by ID
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Rate limiting
    const rateLimitResult = await rateLimit(request, rateLimitPresets.standard);
    if (rateLimitResult) return rateLimitResult;

    const { id } = await params;
    
    // Validate ID format
    validationSchemas.ticketId.parse(id);

    const ticket = await getTicketById(id);

    if (!ticket) {
      return notFoundResponse('Ticket', id);
    }

    return successResponse(ticket);
  } catch (error) {
    const { id } = await params;
    return errorResponse(error, `GET /api/tickets/${id}`);
  }
}

/**
 * PUT /api/tickets/[id]
 * Update a ticket
 * 
 * Body: Partial<Ticket>
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Rate limiting
    const rateLimitResult = await rateLimit(request, rateLimitPresets.standard);
    if (rateLimitResult) return rateLimitResult;

    const { id } = await params;
    
    // Validate ID format
    validationSchemas.ticketId.parse(id);

    const body = await request.json();

    // Validate update data
    const validatedData = updateTicketSchema.parse(body);

    const updatedTicket = await updateTicket(id, validatedData);

    if (!updatedTicket) {
      throw new NotFoundError('Ticket', id);
    }

    logger.info('Ticket updated', { ticketId: id });

    return successResponse(updatedTicket, 'Ticket updated successfully');
  } catch (error) {
    const { id } = await params;
    return errorResponse(error, `PUT /api/tickets/${id}`);
  }
}

/**
 * DELETE /api/tickets/[id]
 * Delete a ticket
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Rate limiting
    const rateLimitResult = await rateLimit(request, rateLimitPresets.strict);
    if (rateLimitResult) return rateLimitResult;

    const { id } = await params;
    
    // Validate ID format
    validationSchemas.ticketId.parse(id);

    await deleteTicket(id);

    logger.info('Ticket deleted', { ticketId: id });

    return successResponse(null, 'Ticket deleted successfully');
  } catch (error) {
    const { id } = await params;
    return errorResponse(error, `DELETE /api/tickets/${id}`);
  }
}
