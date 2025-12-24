/**
 * Custom Error Types for the Application
 * 
 * Provides typed error classes for better error handling
 * and user-friendly error messages
 * 
 * @module lib/utils/errors
 */

// ============================================================================
// BASE ERROR CLASS
// ============================================================================

/**
 * Base application error with additional context
 */
export class AppError extends Error {
  /** HTTP status code for API responses */
  public readonly statusCode: number;
  /** Error code for programmatic handling */
  public readonly code: string;
  /** Whether this error is operational (expected) or programming error */
  public readonly isOperational: boolean;
  /** Additional error context */
  public readonly context?: Record<string, unknown>;

  constructor(
    message: string,
    statusCode = 500,
    code = 'INTERNAL_ERROR',
    isOperational = true,
    context?: Record<string, unknown>
  ) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = isOperational;
    this.context = context;

    // Capture stack trace
    Error.captureStackTrace(this, this.constructor);
  }

  /**
   * Convert to JSON for API responses
   */
  toJSON(): Record<string, unknown> {
    return {
      error: this.message,
      code: this.code,
      statusCode: this.statusCode,
      ...(process.env.NODE_ENV === 'development' && this.context ? { context: this.context } : {}),
    };
  }
}

// ============================================================================
// VALIDATION ERRORS
// ============================================================================

/**
 * Validation error for invalid input data
 */
export class ValidationError extends AppError {
  public readonly fields?: Record<string, string>;

  constructor(message: string, fields?: Record<string, string>) {
    super(message, 400, 'VALIDATION_ERROR', true, { fields });
    this.fields = fields;
  }
}

/**
 * Missing required field error
 */
export class MissingFieldError extends ValidationError {
  constructor(fieldName: string) {
    super(`Missing required field: ${fieldName}`, { [fieldName]: 'This field is required' });
  }
}

/**
 * Invalid format error
 */
export class InvalidFormatError extends ValidationError {
  constructor(fieldName: string, expectedFormat: string) {
    super(
      `Invalid format for ${fieldName}. Expected: ${expectedFormat}`,
      { [fieldName]: `Expected format: ${expectedFormat}` }
    );
  }
}

// ============================================================================
// AUTHENTICATION/AUTHORIZATION ERRORS
// ============================================================================

/**
 * Authentication error - user not authenticated
 */
export class AuthenticationError extends AppError {
  constructor(message = 'Authentication required') {
    super(message, 401, 'AUTHENTICATION_REQUIRED', true);
  }
}

/**
 * Authorization error - user not authorized
 */
export class AuthorizationError extends AppError {
  constructor(message = 'Access denied') {
    super(message, 403, 'ACCESS_DENIED', true);
  }
}

// ============================================================================
// RESOURCE ERRORS
// ============================================================================

/**
 * Resource not found error
 */
export class NotFoundError extends AppError {
  constructor(resource: string, identifier?: string) {
    const message = identifier
      ? `${resource} not found: ${identifier}`
      : `${resource} not found`;
    super(message, 404, 'NOT_FOUND', true, { resource, identifier });
  }
}

/**
 * Resource already exists error
 */
export class ConflictError extends AppError {
  constructor(resource: string, message?: string) {
    super(message || `${resource} already exists`, 409, 'CONFLICT', true, { resource });
  }
}

// ============================================================================
// RATE LIMITING ERRORS
// ============================================================================

/**
 * Rate limit exceeded error
 */
export class RateLimitError extends AppError {
  public readonly retryAfter?: number;

  constructor(message = 'Too many requests', retryAfter?: number) {
    super(message, 429, 'RATE_LIMIT_EXCEEDED', true, { retryAfter });
    this.retryAfter = retryAfter;
  }
}

// ============================================================================
// EXTERNAL SERVICE ERRORS
// ============================================================================

/**
 * External service error (database, AI, etc.)
 */
export class ExternalServiceError extends AppError {
  public readonly serviceName: string;

  constructor(serviceName: string, message?: string, originalError?: Error) {
    super(
      message || `${serviceName} service unavailable`,
      503,
      'SERVICE_UNAVAILABLE',
      true,
      {
        service: serviceName,
        originalError: originalError?.message,
      }
    );
    this.serviceName = serviceName;
  }
}

/**
 * Database error
 */
export class DatabaseError extends ExternalServiceError {
  constructor(message?: string, originalError?: Error) {
    super('Database', message, originalError);
    // Note: code is set in parent constructor
  }
}

/**
 * AI service error
 */
export class AIServiceError extends ExternalServiceError {
  constructor(message?: string, originalError?: Error) {
    super('AI', message, originalError);
    // Note: code is set in parent constructor
  }
}

// ============================================================================
// ERROR HANDLING UTILITIES
// ============================================================================

/**
 * Check if error is an operational (expected) error
 */
export function isOperationalError(error: unknown): error is AppError {
  return error instanceof AppError && error.isOperational;
}

/**
 * Convert unknown error to AppError
 */
export function normalizeError(error: unknown): AppError {
  if (error instanceof AppError) {
    return error;
  }

  if (error instanceof Error) {
    return new AppError(error.message, 500, 'INTERNAL_ERROR', false, {
      originalName: error.name,
    });
  }

  return new AppError('An unexpected error occurred', 500, 'UNKNOWN_ERROR', false);
}

/**
 * Get user-friendly error message (hides internal details in production)
 */
export function getUserFriendlyMessage(error: unknown): string {
  if (error instanceof AppError && error.isOperational) {
    return error.message;
  }

  // In production, hide internal error details
  if (process.env.NODE_ENV === 'production') {
    return 'An unexpected error occurred. Please try again later.';
  }

  // In development, show the actual error
  if (error instanceof Error) {
    return error.message;
  }

  return 'An unexpected error occurred';
}

/**
 * Get HTTP status code from error
 */
export function getErrorStatusCode(error: unknown): number {
  if (error instanceof AppError) {
    return error.statusCode;
  }
  return 500;
}

// ============================================================================
// EXPORTS
// ============================================================================

export default AppError;
