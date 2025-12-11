/**
 * Tickets API Route
 * 
 * Handles CRUD operations for tickets
 * 
 * Endpoints:
 * - GET /api/tickets - Fetch all tickets with optional filtering
 * - POST /api/tickets - Create a new ticket
 */

import { NextRequest, NextResponse } from 'next/server';
import { getTickets, createTicket } from '@/lib/db/queries';
import { CreateTicketDto } from '@/types/ticket';
import { ApiResponse } from '@/types/api';

/**
 * GET /api/tickets
 * 
 * Query params:
 * - status: 'open' | 'in_progress' | 'closed' (optional)
 * - limit: number (optional, default: 50)
 * 
 * @example
 * GET /api/tickets?status=open&limit=20
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const status = searchParams.get('status') as 'open' | 'in_progress' | 'closed' | null;
    const limit = parseInt(searchParams.get('limit') || '50');

    const tickets = await getTickets(status || undefined, limit);

    const response: ApiResponse<typeof tickets> = {
      success: true,
      data: tickets,
      message: `Retrieved ${tickets.length} tickets`,
      timestamp: new Date().toISOString(),
    };

    return NextResponse.json(response, { status: 200 });
  } catch (error: any) {
    console.error('[GET /api/tickets] Error:', error);

    const response: ApiResponse<null> = {
      success: false,
      error: error.message || 'Failed to fetch tickets',
      timestamp: new Date().toISOString(),
    };

    return NextResponse.json(response, { status: 500 });
  }
}

/**
 * POST /api/tickets
 * 
 * Create a new ticket
 * 
 * Body:
 * {
 *   customer_name: string;
 *   customer_email?: string;
 *   message_text: string;
 * }
 */
export async function POST(request: NextRequest) {
  try {
    const body: CreateTicketDto = await request.json();

    // Validation
    if (!body.customer_name || !body.message_text) {
      const response: ApiResponse<null> = {
        success: false,
        error: 'Missing required fields: customer_name, message_text',
        timestamp: new Date().toISOString(),
      };
      return NextResponse.json(response, { status: 400 });
    }

    const newTicket = await createTicket(body);

    const response: ApiResponse<typeof newTicket> = {
      success: true,
      data: newTicket,
      message: 'Ticket created successfully',
      timestamp: new Date().toISOString(),
    };

    return NextResponse.json(response, { status: 201 });
  } catch (error: any) {
    console.error('[POST /api/tickets] Error:', error);

    const response: ApiResponse<null> = {
      success: false,
      error: error.message || 'Failed to create ticket',
      timestamp: new Date().toISOString(),
    };

    return NextResponse.json(response, { status: 500 });
  }
}
