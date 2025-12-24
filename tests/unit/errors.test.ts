/**
 * Error Handling Tests
 * 
 * Comprehensive unit tests for custom error classes and utilities.
 * Tests error creation, serialization, and helper functions.
 * 
 * @module tests/unit/errors.test
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  AppError,
  ValidationError,
  MissingFieldError,
  InvalidFormatError,
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
  ConflictError,
  RateLimitError,
  ExternalServiceError,
  DatabaseError,
  AIServiceError,
  isOperationalError,
  normalizeError,
  getUserFriendlyMessage,
  getErrorStatusCode,
} from '@/lib/utils/errors';

// ============================================================================
// APPEERROR BASE CLASS TESTS
// ============================================================================

describe('AppError', () => {
  describe('Constructor', () => {
    // Happy Path
    it('should create error with default values', () => {
      const error = new AppError('Test error');
      
      expect(error.message).toBe('Test error');
      expect(error.statusCode).toBe(500);
      expect(error.code).toBe('INTERNAL_ERROR');
      expect(error.isOperational).toBe(true);
      expect(error.context).toBeUndefined();
    });

    it('should create error with custom values', () => {
      const error = new AppError('Custom error', 400, 'CUSTOM_ERROR', false, { extra: 'data' });
      
      expect(error.statusCode).toBe(400);
      expect(error.code).toBe('CUSTOM_ERROR');
      expect(error.isOperational).toBe(false);
      expect(error.context).toEqual({ extra: 'data' });
    });

    it('should set correct name', () => {
      const error = new AppError('Test');
      expect(error.name).toBe('AppError');
    });

    it('should capture stack trace', () => {
      const error = new AppError('Test');
      expect(error.stack).toBeDefined();
      expect(error.stack).toContain('AppError');
    });
  });

  describe('toJSON', () => {
    // Happy Path
    it('should serialize error to JSON', () => {
      const error = new AppError('Test', 400, 'TEST_ERROR');
      const json = error.toJSON();
      
      expect(json).toEqual({
        error: 'Test',
        code: 'TEST_ERROR',
        statusCode: 400,
      });
    });

    it('should include context in development', () => {
      vi.stubEnv('NODE_ENV', 'development');
      
      const error = new AppError('Test', 400, 'TEST', true, { detail: 'info' });
      const json = error.toJSON();
      
      expect(json.context).toEqual({ detail: 'info' });
      
      vi.unstubAllEnvs();
    });

    it('should hide context in production', () => {
      vi.stubEnv('NODE_ENV', 'production');
      
      const error = new AppError('Test', 400, 'TEST', true, { detail: 'info' });
      const json = error.toJSON();
      
      expect(json.context).toBeUndefined();
      
      vi.unstubAllEnvs();
    });
  });

  describe('Inheritance', () => {
    it('should be instance of Error', () => {
      const error = new AppError('Test');
      expect(error).toBeInstanceOf(Error);
    });

    it('should be instance of AppError', () => {
      const error = new AppError('Test');
      expect(error).toBeInstanceOf(AppError);
    });
  });
});

// ============================================================================
// VALIDATION ERROR TESTS
// ============================================================================

describe('ValidationError', () => {
  // Happy Path
  it('should create validation error with message', () => {
    const error = new ValidationError('Invalid input');
    
    expect(error.message).toBe('Invalid input');
    expect(error.statusCode).toBe(400);
    expect(error.code).toBe('VALIDATION_ERROR');
    expect(error.isOperational).toBe(true);
  });

  it('should include field errors', () => {
    const fields = { email: 'Invalid email', name: 'Required' };
    const error = new ValidationError('Validation failed', fields);
    
    expect(error.fields).toEqual(fields);
    expect(error.context).toEqual({ fields });
  });

  it('should be instance of AppError', () => {
    const error = new ValidationError('Test');
    expect(error).toBeInstanceOf(AppError);
  });
});

describe('MissingFieldError', () => {
  // Happy Path
  it('should create error with field name in message', () => {
    const error = new MissingFieldError('email');
    
    expect(error.message).toBe('Missing required field: email');
    expect(error.fields).toEqual({ email: 'This field is required' });
  });

  it('should be instance of ValidationError', () => {
    const error = new MissingFieldError('test');
    expect(error).toBeInstanceOf(ValidationError);
  });
});

describe('InvalidFormatError', () => {
  // Happy Path
  it('should create error with format info', () => {
    const error = new InvalidFormatError('date', 'YYYY-MM-DD');
    
    expect(error.message).toBe('Invalid format for date. Expected: YYYY-MM-DD');
    expect(error.fields).toEqual({ date: 'Expected format: YYYY-MM-DD' });
  });
});

// ============================================================================
// AUTHENTICATION/AUTHORIZATION ERROR TESTS
// ============================================================================

describe('AuthenticationError', () => {
  // Happy Path
  it('should create with default message', () => {
    const error = new AuthenticationError();
    
    expect(error.message).toBe('Authentication required');
    expect(error.statusCode).toBe(401);
    expect(error.code).toBe('AUTHENTICATION_REQUIRED');
  });

  it('should accept custom message', () => {
    const error = new AuthenticationError('Session expired');
    expect(error.message).toBe('Session expired');
  });
});

describe('AuthorizationError', () => {
  // Happy Path
  it('should create with default message', () => {
    const error = new AuthorizationError();
    
    expect(error.message).toBe('Access denied');
    expect(error.statusCode).toBe(403);
    expect(error.code).toBe('ACCESS_DENIED');
  });

  it('should accept custom message', () => {
    const error = new AuthorizationError('Admin access required');
    expect(error.message).toBe('Admin access required');
  });
});

// ============================================================================
// RESOURCE ERROR TESTS
// ============================================================================

describe('NotFoundError', () => {
  // Happy Path
  it('should create with resource name only', () => {
    const error = new NotFoundError('User');
    
    expect(error.message).toBe('User not found');
    expect(error.statusCode).toBe(404);
    expect(error.code).toBe('NOT_FOUND');
  });

  it('should create with resource and identifier', () => {
    const error = new NotFoundError('Ticket', 'TKT-12345');
    
    expect(error.message).toBe('Ticket not found: TKT-12345');
    expect(error.context).toEqual({ resource: 'Ticket', identifier: 'TKT-12345' });
  });
});

describe('ConflictError', () => {
  // Happy Path
  it('should create with default message', () => {
    const error = new ConflictError('User');
    
    expect(error.message).toBe('User already exists');
    expect(error.statusCode).toBe(409);
    expect(error.code).toBe('CONFLICT');
  });

  it('should accept custom message', () => {
    const error = new ConflictError('User', 'Email already registered');
    expect(error.message).toBe('Email already registered');
  });
});

// ============================================================================
// RATE LIMIT ERROR TESTS
// ============================================================================

describe('RateLimitError', () => {
  // Happy Path
  it('should create with default message', () => {
    const error = new RateLimitError();
    
    expect(error.message).toBe('Too many requests');
    expect(error.statusCode).toBe(429);
    expect(error.code).toBe('RATE_LIMIT_EXCEEDED');
  });

  it('should include retryAfter', () => {
    const error = new RateLimitError('Rate limit exceeded', 60);
    
    expect(error.retryAfter).toBe(60);
    expect(error.context).toEqual({ retryAfter: 60 });
  });

  // Edge Cases
  it('should handle undefined retryAfter', () => {
    const error = new RateLimitError('Custom message');
    expect(error.retryAfter).toBeUndefined();
  });
});

// ============================================================================
// EXTERNAL SERVICE ERROR TESTS
// ============================================================================

describe('ExternalServiceError', () => {
  // Happy Path
  it('should create with service name', () => {
    const error = new ExternalServiceError('Payment Gateway');
    
    expect(error.message).toBe('Payment Gateway service unavailable');
    expect(error.statusCode).toBe(503);
    expect(error.serviceName).toBe('Payment Gateway');
  });

  it('should accept custom message', () => {
    const error = new ExternalServiceError('API', 'Connection timeout');
    expect(error.message).toBe('Connection timeout');
  });

  it('should include original error info', () => {
    const originalError = new Error('Socket timeout');
    const error = new ExternalServiceError('API', 'Connection failed', originalError);
    
    expect(error.context).toEqual({
      service: 'API',
      originalError: 'Socket timeout',
    });
  });
});

describe('DatabaseError', () => {
  // Happy Path
  it('should create database-specific error', () => {
    const error = new DatabaseError('Query failed');
    
    expect(error.message).toBe('Query failed');
    expect(error.serviceName).toBe('Database');
    expect(error.statusCode).toBe(503);
  });

  it('should be instance of ExternalServiceError', () => {
    const error = new DatabaseError();
    expect(error).toBeInstanceOf(ExternalServiceError);
  });
});

describe('AIServiceError', () => {
  // Happy Path
  it('should create AI-specific error', () => {
    const error = new AIServiceError('Model unavailable');
    
    expect(error.message).toBe('Model unavailable');
    expect(error.serviceName).toBe('AI');
  });

  it('should be instance of ExternalServiceError', () => {
    const error = new AIServiceError();
    expect(error).toBeInstanceOf(ExternalServiceError);
  });
});

// ============================================================================
// ERROR UTILITY FUNCTION TESTS
// ============================================================================

describe('isOperationalError', () => {
  // Happy Path
  it('should return true for operational AppError', () => {
    const error = new AppError('Test', 400, 'TEST', true);
    expect(isOperationalError(error)).toBe(true);
  });

  it('should return false for non-operational AppError', () => {
    const error = new AppError('Test', 500, 'TEST', false);
    expect(isOperationalError(error)).toBe(false);
  });

  // Unhappy Path
  it('should return false for standard Error', () => {
    const error = new Error('Test');
    expect(isOperationalError(error)).toBe(false);
  });

  it('should return false for non-error values', () => {
    expect(isOperationalError('error string')).toBe(false);
    expect(isOperationalError(null)).toBe(false);
    expect(isOperationalError(undefined)).toBe(false);
    expect(isOperationalError(123)).toBe(false);
  });
});

describe('normalizeError', () => {
  // Happy Path
  it('should return AppError as-is', () => {
    const original = new AppError('Test');
    const normalized = normalizeError(original);
    
    expect(normalized).toBe(original);
  });

  it('should convert standard Error to AppError', () => {
    const original = new Error('Standard error');
    const normalized = normalizeError(original);
    
    expect(normalized).toBeInstanceOf(AppError);
    expect(normalized.message).toBe('Standard error');
    expect(normalized.statusCode).toBe(500);
    expect(normalized.isOperational).toBe(false);
    expect(normalized.context).toEqual({ originalName: 'Error' });
  });

  // Edge Cases
  it('should handle string error', () => {
    const normalized = normalizeError('error string');
    
    expect(normalized).toBeInstanceOf(AppError);
    expect(normalized.message).toBe('An unexpected error occurred');
    expect(normalized.code).toBe('UNKNOWN_ERROR');
  });

  it('should handle null', () => {
    const normalized = normalizeError(null);
    expect(normalized).toBeInstanceOf(AppError);
  });

  it('should handle undefined', () => {
    const normalized = normalizeError(undefined);
    expect(normalized).toBeInstanceOf(AppError);
  });

  it('should handle object', () => {
    const normalized = normalizeError({ foo: 'bar' });
    expect(normalized).toBeInstanceOf(AppError);
  });
});

describe('getUserFriendlyMessage', () => {
  // Happy Path - Operational errors
  it('should return message for operational AppError', () => {
    const error = new ValidationError('Email is invalid');
    expect(getUserFriendlyMessage(error)).toBe('Email is invalid');
  });

  it('should return message for NotFoundError', () => {
    const error = new NotFoundError('User', '123');
    expect(getUserFriendlyMessage(error)).toBe('User not found: 123');
  });

  // Production behavior
  it('should hide internal errors in production', () => {
    vi.stubEnv('NODE_ENV', 'production');
    
    const error = new AppError('Internal details', 500, 'INTERNAL', false);
    const message = getUserFriendlyMessage(error);
    
    expect(message).toBe('An unexpected error occurred. Please try again later.');
    
    vi.unstubAllEnvs();
  });

  it('should hide standard errors in production', () => {
    vi.stubEnv('NODE_ENV', 'production');
    
    const error = new Error('Database connection failed');
    const message = getUserFriendlyMessage(error);
    
    expect(message).toBe('An unexpected error occurred. Please try again later.');
    
    vi.unstubAllEnvs();
  });

  // Development behavior
  it('should show details in development', () => {
    vi.stubEnv('NODE_ENV', 'development');
    
    const error = new Error('Database connection failed');
    const message = getUserFriendlyMessage(error);
    
    expect(message).toBe('Database connection failed');
    
    vi.unstubAllEnvs();
  });

  // Edge Cases
  it('should handle non-error values', () => {
    vi.stubEnv('NODE_ENV', 'production');
    
    expect(getUserFriendlyMessage('string error')).toBe(
      'An unexpected error occurred. Please try again later.'
    );
    expect(getUserFriendlyMessage(null)).toBe(
      'An unexpected error occurred. Please try again later.'
    );
    
    vi.unstubAllEnvs();
  });
});

describe('getErrorStatusCode', () => {
  // Happy Path
  it('should return statusCode from AppError', () => {
    expect(getErrorStatusCode(new ValidationError('Test'))).toBe(400);
    expect(getErrorStatusCode(new AuthenticationError())).toBe(401);
    expect(getErrorStatusCode(new AuthorizationError())).toBe(403);
    expect(getErrorStatusCode(new NotFoundError('Test'))).toBe(404);
    expect(getErrorStatusCode(new ConflictError('Test'))).toBe(409);
    expect(getErrorStatusCode(new RateLimitError())).toBe(429);
    expect(getErrorStatusCode(new DatabaseError())).toBe(503);
  });

  // Unhappy Path
  it('should return 500 for standard Error', () => {
    expect(getErrorStatusCode(new Error('Test'))).toBe(500);
  });

  it('should return 500 for non-error values', () => {
    expect(getErrorStatusCode('error')).toBe(500);
    expect(getErrorStatusCode(null)).toBe(500);
    expect(getErrorStatusCode(undefined)).toBe(500);
  });
});

// ============================================================================
// EDGE CASES & INTEGRATION TESTS
// ============================================================================

describe('Error Integration Tests', () => {
  describe('Error Chaining', () => {
    it('should properly chain errors', () => {
      const dbError = new Error('Connection refused');
      const serviceError = new DatabaseError('Failed to fetch user', dbError);
      
      expect(serviceError.context?.originalError).toBe('Connection refused');
    });
  });

  describe('Error Serialization', () => {
    it('should serialize and deserialize validation errors', () => {
      const error = new ValidationError('Invalid data', {
        email: 'Invalid email',
        age: 'Must be positive',
      });
      
      const json = JSON.stringify(error.toJSON());
      const parsed = JSON.parse(json);
      
      expect(parsed.error).toBe('Invalid data');
      expect(parsed.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('Error in Async Context', () => {
    it('should preserve error type in async/await', async () => {
      const asyncFn = async () => {
        throw new NotFoundError('User', '123');
      };
      
      try {
        await asyncFn();
        expect.fail('Should have thrown');
      } catch (error) {
        expect(error).toBeInstanceOf(NotFoundError);
        expect((error as NotFoundError).statusCode).toBe(404);
      }
    });

    it('should preserve error type in Promise rejection', async () => {
      const promise = Promise.reject(new AuthenticationError('Token expired'));
      
      await expect(promise).rejects.toBeInstanceOf(AuthenticationError);
    });
  });

  describe('Multiple Error Types in Try-Catch', () => {
    it('should differentiate error types', () => {
      const errors = [
        new ValidationError('Invalid'),
        new AuthenticationError(),
        new NotFoundError('Resource'),
        new RateLimitError(),
      ];

      errors.forEach(error => {
        if (error instanceof ValidationError) {
          expect(error.statusCode).toBe(400);
        } else if (error instanceof AuthenticationError) {
          expect(error.statusCode).toBe(401);
        } else if (error instanceof NotFoundError) {
          expect(error.statusCode).toBe(404);
        } else if (error instanceof RateLimitError) {
          expect(error.statusCode).toBe(429);
        }
      });
    });
  });
});
