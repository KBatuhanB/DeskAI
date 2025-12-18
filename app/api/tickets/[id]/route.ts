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

import { NextRequest, NextResponse } from 'next/server';
import { getTicketById, updateTicket, deleteTicket } from '@/lib/db/queries';
import { UpdateTicketDto } from '@/types/ticket';
import { ApiResponse } from '@/types/api';

/**
 * GET /api/tickets/[id]
 * Fetch a single ticket by ID
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const ticket = await getTicketById(id);

    const response: ApiResponse<typeof ticket> = {
      success: true,
      data: ticket,
      timestamp: new Date().toISOString(),
    };

    return NextResponse.json(response, { status: 200 });
  } catch (error: any) {
    const { id } = await params;
    console.error(`[GET /api/tickets/${id}] Error:`, error);

    const response: ApiResponse<null> = {
      success: false,
      error: error.message || 'Ticket not found',
      timestamp: new Date().toISOString(),
    };

    return NextResponse.json(response, { status: 404 });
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
    const { id } = await params;
    const body: UpdateTicketDto = await request.json();

    const updatedTicket = await updateTicket(id, body);

    const response: ApiResponse<typeof updatedTicket> = {
      success: true,
      data: updatedTicket,
      message: 'Ticket updated successfully',
      timestamp: new Date().toISOString(),
    };

    return NextResponse.json(response, { status: 200 });
  } catch (error: any) {
    const { id } = await params;
    console.error(`[PUT /api/tickets/${id}] Error:`, error);

    const response: ApiResponse<null> = {
      success: false,
      error: error.message || 'Failed to update ticket',
      timestamp: new Date().toISOString(),
    };

    return NextResponse.json(response, { status: 500 });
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
    const { id } = await params;
    await deleteTicket(id);

    const response: ApiResponse<null> = {
      success: true,
      message: 'Ticket deleted successfully',
      timestamp: new Date().toISOString(),
    };

    return NextResponse.json(response, { status: 200 });
  } catch (error: any) {
    const { id } = await params;
    console.error(`[DELETE /api/tickets/${id}] Error:`, error);

    const response: ApiResponse<null> = {
      success: false,
      error: error.message || 'Failed to delete ticket',
      timestamp: new Date().toISOString(),
    };

    return NextResponse.json(response, { status: 500 });
  }
}
