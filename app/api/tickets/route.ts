/**
 * Tickets API Route
 * 
 * Handles CRUD operations for tickets with automatic AI analysis
 * 
 * Endpoints:
 * - GET /api/tickets - Fetch all tickets with optional filtering
 * - POST /api/tickets - Create a new ticket (auto-analyzes with AI)
 */

import { NextRequest, NextResponse } from 'next/server';
import { getTickets, createTicket, updateTicket } from '@/lib/db/queries';
import { CreateTicketDto } from '@/types/ticket';
import { ApiResponse } from '@/types/api';
import { analyzeTicket, isOpenAIConfigured } from '@/lib/ai';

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

    // Auto-analyze ticket with AI (non-blocking)
    // This runs in the background to avoid slowing down ticket creation
    if (isOpenAIConfigured()) {
      analyzeAndUpdateTicket(newTicket.id, body.message_text).catch((err) => {
        console.error('[POST /api/tickets] Auto-analysis failed:', err);
      });
    }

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

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Analyze ticket with AI and update database
 * 
 * This function runs asynchronously after ticket creation.
 * It performs sentiment and priority analysis, then updates the ticket.
 * 
 * @param ticketId - The ticket ID to analyze
 * @param messageText - The customer message text
 */
async function analyzeAndUpdateTicket(
  ticketId: string,
  messageText: string
): Promise<void> {
  try {
    console.log(`[Auto-Analysis] Starting analysis for ticket ${ticketId}`);
    
    const result = await analyzeTicket(messageText, ticketId);
    
    if (result.success && result.data) {
      await updateTicket(ticketId, {
        ai_sentiment: result.data.sentiment,
        ai_priority: result.data.priority,
      });
      
      console.log(
        `[Auto-Analysis] Ticket ${ticketId} analyzed: ` +
        `sentiment=${result.data.sentiment}, priority=${result.data.priority}`
      );
    } else {
      console.error(`[Auto-Analysis] Analysis failed for ticket ${ticketId}:`, result.error);
    }
  } catch (error) {
    console.error(`[Auto-Analysis] Error analyzing ticket ${ticketId}:`, error);
    throw error;
  }
}