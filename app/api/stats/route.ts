/**
 * Dashboard Stats API Route
 * 
 * Returns aggregated statistics for the dashboard
 * 
 * GET /api/stats
 */

import { NextRequest } from 'next/server';
import { getDashboardStats } from '@/lib/db/queries';
import { successResponse, errorResponse } from '@/lib/utils/api-response';
import { rateLimit, rateLimitPresets } from '@/lib/middleware/rate-limit';

/**
 * GET /api/stats
 * 
 * Returns dashboard statistics including:
 * - Total tickets
 * - Open tickets
 * - Closed today
 * - Urgent tickets
 * - AI resolved tickets
 * - Sentiment breakdown
 * - Daily trend (last 7 days)
 */
export async function GET(request: NextRequest) {
  try {
    // Rate limiting
    const rateLimitResult = await rateLimit(request, rateLimitPresets.standard);
    if (rateLimitResult) return rateLimitResult;

    const stats = await getDashboardStats();

    return successResponse(stats);
  } catch (error) {
    return errorResponse(error, 'GET /api/stats');
  }
}
