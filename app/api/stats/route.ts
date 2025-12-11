/**
 * Dashboard Stats API Route
 * 
 * Returns aggregated statistics for the dashboard
 * 
 * GET /api/stats
 */

import { NextResponse } from 'next/server';
import { getDashboardStats } from '@/lib/db/queries';
import { ApiResponse } from '@/types/api';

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
export async function GET() {
  try {
    const stats = await getDashboardStats();

    const response: ApiResponse<typeof stats> = {
      success: true,
      data: stats,
      timestamp: new Date().toISOString(),
    };

    return NextResponse.json(response, { status: 200 });
  } catch (error: any) {
    console.error('[GET /api/stats] Error:', error);

    const response: ApiResponse<null> = {
      success: false,
      error: error.message || 'Failed to fetch statistics',
      timestamp: new Date().toISOString(),
    };

    return NextResponse.json(response, { status: 500 });
  }
}
