/**
 * Tickets API Route
 * 
 * Handles CRUD operations for tickets with automatic AI analysis
 * 
 * Endpoints:
 * - GET /api/tickets - Fetch all tickets with optional filtering
 * - POST /api/tickets - Create a new ticket (auto-analyzes with AI)
 */

import { NextRequest } from 'next/server';
import { getTickets, createTicket, updateTicket } from '@/lib/db/queries';
import { analyzeTicket, isOpenAIConfigured } from '@/lib/ai';
import { 
  successResponse, 
  createdResponse, 
  errorResponse 
} from '@/lib/utils/api-response';
import { createLogger } from '@/lib/utils/logger';
import { rateLimit, rateLimitPresets } from '@/lib/middleware/rate-limit';
import { createTicketSchema, validationSchemas } from '@/lib/utils/sanitize';

const logger = createLogger('API:Tickets');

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
    // Rate limiting
    const rateLimitResult = await rateLimit(request, rateLimitPresets.standard);
    if (rateLimitResult) return rateLimitResult;

    const searchParams = request.nextUrl.searchParams;
    const statusParam = searchParams.get('status');
    const limitParam = searchParams.get('limit');

    // Validate status if provided
    const status = statusParam 
      ? validationSchemas.ticketStatus.parse(statusParam)
      : undefined;
    
    // Validate limit
    const limit = validationSchemas.limit.parse(limitParam || '50');

    const tickets = await getTickets(status, limit);

    logger.debug('Tickets fetched', { count: tickets.length, status, limit });

    return successResponse(tickets, `Retrieved ${tickets.length} tickets`);
  } catch (error) {
    return errorResponse(error, 'GET /api/tickets');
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
    // Rate limiting (stricter for creation)
    const rateLimitResult = await rateLimit(request, rateLimitPresets.strict);
    if (rateLimitResult) return rateLimitResult;

    const body = await request.json();

    // Validate and sanitize input
    const validatedData = createTicketSchema.parse(body);

    const newTicket = await createTicket(validatedData);

    logger.info('Ticket created', { ticketId: newTicket.id });

    // Auto-analyze ticket with AI (non-blocking)
    if (isOpenAIConfigured()) {
      analyzeAndUpdateTicket(newTicket.id, validatedData.message_text).catch((err) => {
        logger.error('Auto-analysis failed', err, { ticketId: newTicket.id });
      });
    }

    return createdResponse(newTicket, 'Ticket created successfully');
  } catch (error) {
    return errorResponse(error, 'POST /api/tickets');
  }
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Analyze ticket with AI and update database
 */
async function analyzeAndUpdateTicket(
  ticketId: string,
  messageText: string
): Promise<void> {
  try {
    logger.debug('Starting auto-analysis', { ticketId });
    
    const result = await analyzeTicket(messageText, ticketId);
    
    if (result.success && result.data) {
      await updateTicket(ticketId, {
        ai_sentiment: result.data.sentiment,
        ai_priority: result.data.priority,
      });
      
      logger.info('Auto-analysis completed', {
        ticketId,
        sentiment: result.data.sentiment,
        priority: result.data.priority,
      });
    } else {
      logger.warn('Auto-analysis returned no data', { ticketId, error: result.error });
    }
  } catch (error) {
    logger.error('Auto-analysis error', error, { ticketId });
    throw error;
  }
}