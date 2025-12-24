/**
 * Logger Tests
 * 
 * Comprehensive unit tests for the logger module.
 * Tests logging levels, sensitive data redaction, and configuration.
 * 
 * @module tests/unit/logger.test
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { 
  createLogger, 
  Logger, 
  LogLevel, 
  loggers,
} from '@/lib/utils/logger';

// ============================================================================
// TEST SETUP
// ============================================================================

describe('Logger', () => {
  // Store original console methods
  let consoleLogSpy: ReturnType<typeof vi.spyOn>;
  let consoleInfoSpy: ReturnType<typeof vi.spyOn>;
  let consoleWarnSpy: ReturnType<typeof vi.spyOn>;
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    // Reset console spies before each test
    consoleLogSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    consoleInfoSpy = vi.spyOn(console, 'info').mockImplementation(() => {});
    consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // ============================================================================
  // LOGGER CREATION TESTS
  // ============================================================================

  describe('Logger Creation', () => {
    // Happy Path
    it('should create logger with context', () => {
      const logger = createLogger('TestModule');
      expect(logger).toBeDefined();
      expect(logger).toBeInstanceOf(Logger);
    });

    it('should create logger with custom config', () => {
      const logger = createLogger('Test', {
        minLevel: LogLevel.WARN,
        includeTimestamp: false,
      });
      expect(logger).toBeDefined();
    });

    it('should provide pre-configured loggers', () => {
      expect(loggers.api).toBeDefined();
      expect(loggers.db).toBeDefined();
      expect(loggers.ai).toBeDefined();
      expect(loggers.rag).toBeDefined();
      expect(loggers.vector).toBeDefined();
      expect(loggers.auth).toBeDefined();
    });
  });

  // ============================================================================
  // LOG LEVEL TESTS
  // ============================================================================

  describe('Log Levels', () => {
    it('should log debug messages', () => {
      const logger = createLogger('Test', { minLevel: LogLevel.DEBUG });
      logger.debug('Debug message');
      
      expect(consoleLogSpy).toHaveBeenCalled();
    });

    it('should log info messages', () => {
      const logger = createLogger('Test', { minLevel: LogLevel.DEBUG });
      logger.info('Info message');
      
      expect(consoleInfoSpy).toHaveBeenCalled();
    });

    it('should log warn messages', () => {
      const logger = createLogger('Test', { minLevel: LogLevel.DEBUG });
      logger.warn('Warning message');
      
      expect(consoleWarnSpy).toHaveBeenCalled();
    });

    it('should log error messages', () => {
      const logger = createLogger('Test', { minLevel: LogLevel.DEBUG });
      logger.error('Error message');
      
      expect(consoleErrorSpy).toHaveBeenCalled();
    });

    // Level filtering
    it('should filter debug when minLevel is INFO', () => {
      const logger = createLogger('Test', { minLevel: LogLevel.INFO });
      logger.debug('Debug message');
      
      expect(consoleLogSpy).not.toHaveBeenCalled();
    });

    it('should filter info when minLevel is WARN', () => {
      const logger = createLogger('Test', { minLevel: LogLevel.WARN });
      logger.info('Info message');
      
      expect(consoleInfoSpy).not.toHaveBeenCalled();
    });

    it('should filter warn when minLevel is ERROR', () => {
      const logger = createLogger('Test', { minLevel: LogLevel.ERROR });
      logger.warn('Warning message');
      
      expect(consoleWarnSpy).not.toHaveBeenCalled();
    });

    it('should log nothing when minLevel is NONE', () => {
      const logger = createLogger('Test', { minLevel: LogLevel.NONE });
      logger.debug('Debug');
      logger.info('Info');
      logger.warn('Warn');
      logger.error('Error');
      
      expect(consoleLogSpy).not.toHaveBeenCalled();
      expect(consoleInfoSpy).not.toHaveBeenCalled();
      expect(consoleWarnSpy).not.toHaveBeenCalled();
      expect(consoleErrorSpy).not.toHaveBeenCalled();
    });
  });

  // ============================================================================
  // MESSAGE FORMAT TESTS
  // ============================================================================

  describe('Message Formatting', () => {
    it('should include context in log message', () => {
      const logger = createLogger('MyModule', { 
        minLevel: LogLevel.DEBUG,
        includeTimestamp: false,
      });
      logger.info('Test message');
      
      const callArgs = consoleInfoSpy.mock.calls[0];
      expect(callArgs[0]).toContain('[MyModule]');
    });

    it('should include log level in message', () => {
      const logger = createLogger('Test', { 
        minLevel: LogLevel.DEBUG,
        includeTimestamp: false,
      });
      logger.info('Test');
      
      const callArgs = consoleInfoSpy.mock.calls[0];
      expect(callArgs[0]).toContain('[INFO]');
    });

    it('should include timestamp when enabled', () => {
      const logger = createLogger('Test', { 
        minLevel: LogLevel.DEBUG,
        includeTimestamp: true,
      });
      logger.info('Test');
      
      const callArgs = consoleInfoSpy.mock.calls[0];
      // ISO timestamp pattern
      expect(callArgs[0]).toMatch(/\[\d{4}-\d{2}-\d{2}T/);
    });

    it('should exclude timestamp when disabled', () => {
      const logger = createLogger('Test', { 
        minLevel: LogLevel.DEBUG,
        includeTimestamp: false,
      });
      logger.info('Test');
      
      const callArgs = consoleInfoSpy.mock.calls[0];
      // Should not contain ISO timestamp
      expect(callArgs[0]).not.toMatch(/\[\d{4}-\d{2}-\d{2}T/);
    });

    it('should pass additional data to console', () => {
      const logger = createLogger('Test', { minLevel: LogLevel.DEBUG });
      logger.info('Test', { key: 'value' });
      
      const callArgs = consoleInfoSpy.mock.calls[0];
      expect(callArgs[1]).toEqual({ key: 'value' });
    });
  });

  // ============================================================================
  // SENSITIVE DATA REDACTION TESTS
  // ============================================================================

  describe('Sensitive Data Redaction', () => {
    // Happy Path - Default sensitive fields
    it('should redact password field', () => {
      const logger = createLogger('Test', { minLevel: LogLevel.DEBUG });
      logger.info('User data', { username: 'john', password: 'secret123' });
      
      const callArgs = consoleInfoSpy.mock.calls[0];
      expect(callArgs[1]).toEqual({ 
        username: 'john', 
        password: '[REDACTED]' 
      });
    });

    it('should redact apiKey field', () => {
      const logger = createLogger('Test', { minLevel: LogLevel.DEBUG });
      logger.info('Config', { apiKey: 'sk-12345' });
      
      const callArgs = consoleInfoSpy.mock.calls[0];
      expect(callArgs[1]).toEqual({ apiKey: '[REDACTED]' });
    });

    it('should redact api_key field (snake_case)', () => {
      const logger = createLogger('Test', { minLevel: LogLevel.DEBUG });
      logger.info('Config', { api_key: 'sk-12345' });
      
      const callArgs = consoleInfoSpy.mock.calls[0];
      expect(callArgs[1]).toEqual({ api_key: '[REDACTED]' });
    });

    it('should redact token field', () => {
      const logger = createLogger('Test', { minLevel: LogLevel.DEBUG });
      logger.info('Auth', { token: 'jwt-token-here' });
      
      const callArgs = consoleInfoSpy.mock.calls[0];
      expect(callArgs[1]).toEqual({ token: '[REDACTED]' });
    });

    it('should redact secret field', () => {
      const logger = createLogger('Test', { minLevel: LogLevel.DEBUG });
      logger.info('Keys', { secret: 'my-secret' });
      
      const callArgs = consoleInfoSpy.mock.calls[0];
      expect(callArgs[1]).toEqual({ secret: '[REDACTED]' });
    });

    it('should redact authorization field', () => {
      const logger = createLogger('Test', { minLevel: LogLevel.DEBUG });
      logger.info('Headers', { authorization: 'Bearer token' });
      
      const callArgs = consoleInfoSpy.mock.calls[0];
      expect(callArgs[1]).toEqual({ authorization: '[REDACTED]' });
    });

    it('should redact cookie field', () => {
      const logger = createLogger('Test', { minLevel: LogLevel.DEBUG });
      logger.info('Request', { cookie: 'session=abc123' });
      
      const callArgs = consoleInfoSpy.mock.calls[0];
      expect(callArgs[1]).toEqual({ cookie: '[REDACTED]' });
    });

    it('should redact credit_card field', () => {
      const logger = createLogger('Test', { minLevel: LogLevel.DEBUG });
      logger.info('Payment', { credit_card: '4111111111111111' });
      
      const callArgs = consoleInfoSpy.mock.calls[0];
      expect(callArgs[1]).toEqual({ credit_card: '[REDACTED]' });
    });

    it('should redact creditCard field (camelCase)', () => {
      const logger = createLogger('Test', { minLevel: LogLevel.DEBUG });
      logger.info('Payment', { creditCard: '4111111111111111' });
      
      const callArgs = consoleInfoSpy.mock.calls[0];
      expect(callArgs[1]).toEqual({ creditCard: '[REDACTED]' });
    });

    it('should redact ssn field', () => {
      const logger = createLogger('Test', { minLevel: LogLevel.DEBUG });
      logger.info('User', { ssn: '123-45-6789' });
      
      const callArgs = consoleInfoSpy.mock.calls[0];
      expect(callArgs[1]).toEqual({ ssn: '[REDACTED]' });
    });

    it('should redact email field', () => {
      const logger = createLogger('Test', { minLevel: LogLevel.DEBUG });
      logger.info('User', { email: 'user@example.com' });
      
      const callArgs = consoleInfoSpy.mock.calls[0];
      expect(callArgs[1]).toEqual({ email: '[REDACTED]' });
    });

    // Nested objects
    it('should redact nested sensitive fields', () => {
      const logger = createLogger('Test', { minLevel: LogLevel.DEBUG });
      logger.info('Request', {
        user: {
          name: 'John',
          password: 'secret',
          profile: {
            ssn: '123-45-6789',
          },
        },
      });
      
      const callArgs = consoleInfoSpy.mock.calls[0];
      expect(callArgs[1]).toEqual({
        user: {
          name: 'John',
          password: '[REDACTED]',
          profile: {
            ssn: '[REDACTED]',
          },
        },
      });
    });

    // Case insensitivity
    it('should redact fields case-insensitively', () => {
      const logger = createLogger('Test', { minLevel: LogLevel.DEBUG });
      logger.info('Data', { 
        PASSWORD: 'secret1',
        Password: 'secret2',
        passWORD: 'secret3',
      });
      
      const callArgs = consoleInfoSpy.mock.calls[0];
      expect(callArgs[1]).toEqual({
        PASSWORD: '[REDACTED]',
        Password: '[REDACTED]',
        passWORD: '[REDACTED]',
      });
    });

    // Partial match
    it('should redact fields containing sensitive keywords', () => {
      const logger = createLogger('Test', { minLevel: LogLevel.DEBUG });
      logger.info('Data', { 
        userPassword: 'secret',
        apiSecretKey: 'key123',
        authorizationHeader: 'Bearer xyz',
      });
      
      const callArgs = consoleInfoSpy.mock.calls[0];
      expect(callArgs[1]).toEqual({
        userPassword: '[REDACTED]',
        apiSecretKey: '[REDACTED]',
        authorizationHeader: '[REDACTED]',
      });
    });

    // Preserve non-sensitive data
    it('should not redact non-sensitive fields', () => {
      const logger = createLogger('Test', { minLevel: LogLevel.DEBUG });
      logger.info('Data', {
        id: 123,
        name: 'John',
        status: 'active',
        count: 42,
      });
      
      const callArgs = consoleInfoSpy.mock.calls[0];
      expect(callArgs[1]).toEqual({
        id: 123,
        name: 'John',
        status: 'active',
        count: 42,
      });
    });
  });

  // ============================================================================
  // ERROR LOGGING TESTS
  // ============================================================================

  describe('Error Logging', () => {
    // Happy Path
    it('should log Error object with details', () => {
      const logger = createLogger('Test', { 
        minLevel: LogLevel.DEBUG,
        includeStackTrace: true,
      });
      const error = new Error('Something went wrong');
      logger.error('Operation failed', error);
      
      const callArgs = consoleErrorSpy.mock.calls[0];
      expect(callArgs[1].errorName).toBe('Error');
      expect(callArgs[1].errorMessage).toBe('Something went wrong');
    });

    it('should include stack trace when enabled', () => {
      const logger = createLogger('Test', { 
        minLevel: LogLevel.DEBUG,
        includeStackTrace: true,
      });
      const error = new Error('Test error');
      logger.error('Failed', error);
      
      const callArgs = consoleErrorSpy.mock.calls[0];
      expect(callArgs[1].stack).toBeDefined();
      expect(callArgs[1].stack).toContain('Error');
    });

    it('should exclude stack trace when disabled', () => {
      const logger = createLogger('Test', { 
        minLevel: LogLevel.DEBUG,
        includeStackTrace: false,
      });
      const error = new Error('Test error');
      logger.error('Failed', error);
      
      const callArgs = consoleErrorSpy.mock.calls[0];
      expect(callArgs[1].stack).toBeUndefined();
    });

    it('should handle non-Error objects', () => {
      const logger = createLogger('Test', { minLevel: LogLevel.DEBUG });
      logger.error('Failed', 'string error');
      
      const callArgs = consoleErrorSpy.mock.calls[0];
      expect(callArgs[1].error).toBe('string error');
    });

    it('should handle null error', () => {
      const logger = createLogger('Test', { minLevel: LogLevel.DEBUG });
      logger.error('Failed', null);
      
      expect(consoleErrorSpy).toHaveBeenCalled();
    });

    it('should merge error data with additional data', () => {
      const logger = createLogger('Test', { minLevel: LogLevel.DEBUG });
      const error = new Error('Test');
      logger.error('Failed', error, { requestId: '123' });
      
      const callArgs = consoleErrorSpy.mock.calls[0];
      expect(callArgs[1].requestId).toBe('123');
      expect(callArgs[1].errorMessage).toBe('Test');
    });
  });

  // ============================================================================
  // CHILD LOGGER TESTS
  // ============================================================================

  describe('Child Loggers', () => {
    it('should create child logger with sub-context', () => {
      const logger = createLogger('Parent', { 
        minLevel: LogLevel.DEBUG,
        includeTimestamp: false,
      });
      const childLogger = logger.child('Child');
      childLogger.info('Test');
      
      const callArgs = consoleInfoSpy.mock.calls[0];
      expect(callArgs[0]).toContain('[Parent:Child]');
    });

    it('should inherit parent configuration', () => {
      const logger = createLogger('Parent', { minLevel: LogLevel.WARN });
      const childLogger = logger.child('Child');
      
      // Should not log INFO since parent has WARN level
      childLogger.info('Should not appear');
      expect(consoleInfoSpy).not.toHaveBeenCalled();
      
      // Should log WARN
      childLogger.warn('Should appear');
      expect(consoleWarnSpy).toHaveBeenCalled();
    });

    it('should support multiple levels of children', () => {
      const logger = createLogger('App', { 
        minLevel: LogLevel.DEBUG,
        includeTimestamp: false,
      });
      const level1 = logger.child('Service');
      const level2 = level1.child('Handler');
      
      level2.info('Deep log');
      
      const callArgs = consoleInfoSpy.mock.calls[0];
      expect(callArgs[0]).toContain('[App:Service:Handler]');
    });
  });

  // ============================================================================
  // EDGE CASES
  // ============================================================================

  describe('Edge Cases', () => {
    it('should handle empty data object', () => {
      const logger = createLogger('Test', { minLevel: LogLevel.DEBUG });
      logger.info('Test', {});
      
      const callArgs = consoleInfoSpy.mock.calls[0];
      expect(callArgs[1]).toEqual({});
    });

    it('should handle undefined data', () => {
      const logger = createLogger('Test', { minLevel: LogLevel.DEBUG });
      logger.info('Test', undefined);
      
      expect(consoleInfoSpy).toHaveBeenCalled();
    });

    it('should handle array in data', () => {
      const logger = createLogger('Test', { minLevel: LogLevel.DEBUG });
      logger.info('Test', { items: [1, 2, 3] });
      
      const callArgs = consoleInfoSpy.mock.calls[0];
      expect(callArgs[1].items).toEqual([1, 2, 3]);
    });

    it('should handle very long messages', () => {
      const logger = createLogger('Test', { minLevel: LogLevel.DEBUG });
      const longMessage = 'A'.repeat(10000);
      logger.info(longMessage);
      
      const callArgs = consoleInfoSpy.mock.calls[0];
      expect(callArgs[0]).toContain(longMessage);
    });

    it('should handle special characters in context', () => {
      const logger = createLogger('Test:Module/Sub', { 
        minLevel: LogLevel.DEBUG,
        includeTimestamp: false,
      });
      logger.info('Test');
      
      const callArgs = consoleInfoSpy.mock.calls[0];
      expect(callArgs[0]).toContain('[Test:Module/Sub]');
    });

    it('should handle deeply nested objects', () => {
      const logger = createLogger('Test', { minLevel: LogLevel.DEBUG });
      
      // Deeply nested object (not circular)
      const obj = {
        level1: {
          level2: {
            level3: {
              value: 'deep',
            },
          },
        },
      };
      
      // Should not throw
      expect(() => logger.info('Test', obj)).not.toThrow();
    });
  });

  // ============================================================================
  // PERFORMANCE TESTS
  // ============================================================================

  describe('Performance', () => {
    it('should be efficient when log level is filtered', () => {
      const logger = createLogger('Test', { minLevel: LogLevel.ERROR });
      
      const start = performance.now();
      for (let i = 0; i < 10000; i++) {
        logger.debug('This should not be logged', { data: 'ignored' });
      }
      const end = performance.now();
      
      // Should be very fast since nothing is actually logged
      expect(end - start).toBeLessThan(100);
      expect(consoleLogSpy).not.toHaveBeenCalled();
    });

    it('should handle rapid logging', () => {
      const logger = createLogger('Test', { minLevel: LogLevel.DEBUG });
      
      const start = performance.now();
      for (let i = 0; i < 1000; i++) {
        logger.info(`Message ${i}`, { index: i });
      }
      const end = performance.now();
      
      expect(consoleInfoSpy).toHaveBeenCalledTimes(1000);
      expect(end - start).toBeLessThan(5000); // Should complete in < 5s
    });
  });
});
