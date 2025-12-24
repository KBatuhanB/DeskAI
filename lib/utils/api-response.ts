/**
 * API Response Utilities
 * 
 * Centralized API response handling for consistent responses
 * and proper error handling across all API routes
 * 
 * @module lib/utils/api-response
 */

import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { 
  AppError, 
  normalizeError, 
  getUserFriendlyMessage,
  getErrorStatusCode,
  ValidationError,
} from './errors';
import { createLogger } from './logger';
import { formatValidationErrors } from './sanitize';
import { ApiResponse } from '@/types/api';

// ============================================================================
// LOGGER
// ============================================================================

const logger = createLogger('API');

// ============================================================================
// SUCCESS RESPONSES
// ============================================================================

/**
 * Create a successful JSON response
 */
export function successResponse<T>(
  data: T,
  message?: string,
  status = 200
): NextResponse<ApiResponse<T>> {
  const response: ApiResponse<T> = {
    success: true,
    data,
    message,
    timestamp: new Date().toISOString(),
  };

  return NextResponse.json(response, { status });
}

/**
 * Create a 201 Created response
 */
export function createdResponse<T>(
  data: T,
  message = 'Resource created successfully'
): NextResponse<ApiResponse<T>> {
  return successResponse(data, message, 201);
}

/**
 * Create a 204 No Content response
 */
export function noContentResponse(): NextResponse {
  return new NextResponse(null, { status: 204 });
}

// ============================================================================
// ERROR RESPONSES
// ============================================================================

/**
 * Create an error JSON response
 */
export function errorResponse(
  error: unknown,
  context?: string
): NextResponse<ApiResponse<null>> {
  // Handle Zod validation errors
  if (error instanceof ZodError) {
    const fields = formatValidationErrors(error);
    const message = Object.values(fields)[0] || 'Validation failed';
    
    logger.warn('Validation error', { context, fields });

    return NextResponse.json(
      {
        success: false,
        error: message,
        code: 'VALIDATION_ERROR',
        details: fields,
        timestamp: new Date().toISOString(),
      } as ApiResponse<null>,
      { status: 400 }
    );
  }

  // Handle AppError instances
  if (error instanceof AppError) {
    // Only log non-operational errors as errors
    if (error.isOperational) {
      logger.warn(error.message, { context, code: error.code });
    } else {
      logger.error(error.message, error, { context });
    }

    return NextResponse.json(
      {
        success: false,
        error: getUserFriendlyMessage(error),
        code: error.code,
        timestamp: new Date().toISOString(),
      } as ApiResponse<null>,
      { status: error.statusCode }
    );
  }

  // Handle unknown errors
  const normalized = normalizeError(error);
  logger.error('Unexpected error', error, { context });

  return NextResponse.json(
    {
      success: false,
      error: getUserFriendlyMessage(normalized),
      code: normalized.code,
      timestamp: new Date().toISOString(),
    } as ApiResponse<null>,
    { status: normalized.statusCode }
  );
}

/**
 * Create a 400 Bad Request response
 */
export function badRequestResponse(
  message: string,
  fields?: Record<string, string>
): NextResponse<ApiResponse<null>> {
  return errorResponse(new ValidationError(message, fields));
}

/**
 * Create a 404 Not Found response
 */
export function notFoundResponse(
  resource: string,
  identifier?: string
): NextResponse<ApiResponse<null>> {
  const message = identifier
    ? `${resource} not found: ${identifier}`
    : `${resource} not found`;

  return NextResponse.json(
    {
      success: false,
      error: message,
      code: 'NOT_FOUND',
      timestamp: new Date().toISOString(),
    } as ApiResponse<null>,
    { status: 404 }
  );
}

/**
 * Create a 500 Internal Server Error response
 */
export function serverErrorResponse(
  error?: unknown,
  context?: string
): NextResponse<ApiResponse<null>> {
  if (error) {
    return errorResponse(error, context);
  }

  return NextResponse.json(
    {
      success: false,
      error: 'An unexpected error occurred',
      code: 'INTERNAL_ERROR',
      timestamp: new Date().toISOString(),
    } as ApiResponse<null>,
    { status: 500 }
  );
}

// ============================================================================
// HANDLER WRAPPER
// ============================================================================

/**
 * Route handler type
 */
type RouteHandler<T = unknown> = (
  request: Request,
  context?: { params: Record<string, string> }
) => Promise<NextResponse<ApiResponse<T>> | NextResponse>;

/**
 * Wrap API route handler with error handling
 * 
 * @example
 * export const GET = withErrorHandler(async (request) => {
 *   const data = await getData();
 *   return successResponse(data);
 * }, 'GET /api/data');
 */
export function withErrorHandler<T>(
  handler: RouteHandler<T>,
  context: string
): RouteHandler<T> {
  return async (request, routeContext) => {
    try {
      return await handler(request, routeContext);
    } catch (error) {
      return errorResponse(error, context) as NextResponse<ApiResponse<T>>;
    }
  };
}

// ============================================================================
// EXPORTS
// ============================================================================

export {
  AppError,
  ValidationError,
};
