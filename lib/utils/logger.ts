/**
 * Professional Logger Utility
 * 
 * Environment-aware logging system that:
 * - Hides sensitive data in production
 * - Provides structured logging
 * - Supports different log levels
 * - Prevents information leakage
 * 
 * @module lib/utils/logger
 */

// ============================================================================
// TYPES
// ============================================================================

/**
 * Log levels ordered by severity
 */
export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
  NONE = 4,
}

/**
 * Log entry structure for consistent formatting
 */
export interface LogEntry {
  timestamp: string;
  level: keyof typeof LogLevel;
  context: string;
  message: string;
  data?: Record<string, unknown>;
}

/**
 * Logger configuration options
 */
export interface LoggerConfig {
  /** Minimum log level to output */
  minLevel: LogLevel;
  /** Whether to include timestamps */
  includeTimestamp: boolean;
  /** Whether to include stack traces in errors */
  includeStackTrace: boolean;
  /** Sensitive fields to redact from logs */
  sensitiveFields: string[];
}

// ============================================================================
// CONFIGURATION
// ============================================================================

/**
 * Environment detection
 */
const isProduction = process.env.NODE_ENV === 'production';
const isDevelopment = process.env.NODE_ENV === 'development';
const isTest = process.env.NODE_ENV === 'test';

/**
 * Default configuration based on environment
 */
const DEFAULT_CONFIG: LoggerConfig = {
  minLevel: isProduction ? LogLevel.WARN : (isTest ? LogLevel.NONE : LogLevel.DEBUG),
  includeTimestamp: !isTest,
  includeStackTrace: isDevelopment,
  sensitiveFields: [
    'password',
    'apiKey',
    'api_key',
    'token',
    'secret',
    'authorization',
    'cookie',
    'credit_card',
    'creditCard',
    'ssn',
    'email',
  ],
};

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Redact sensitive fields from an object
 * @param data - Object to redact
 * @param sensitiveFields - Fields to redact
 * @returns Object with redacted values
 */
function redactSensitiveData(
  data: Record<string, unknown>,
  sensitiveFields: string[]
): Record<string, unknown> {
  const redacted: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(data)) {
    const lowerKey = key.toLowerCase();
    
    // Check if this field should be redacted
    if (sensitiveFields.some(field => lowerKey.includes(field.toLowerCase()))) {
      redacted[key] = '[REDACTED]';
    } else if (value && typeof value === 'object' && !Array.isArray(value)) {
      // Recursively redact nested objects
      redacted[key] = redactSensitiveData(value as Record<string, unknown>, sensitiveFields);
    } else {
      redacted[key] = value;
    }
  }

  return redacted;
}

/**
 * Format log entry for output
 */
function formatLogEntry(entry: LogEntry, config: LoggerConfig): string {
  const parts: string[] = [];

  if (config.includeTimestamp) {
    parts.push(`[${entry.timestamp}]`);
  }

  parts.push(`[${entry.level}]`);
  parts.push(`[${entry.context}]`);
  parts.push(entry.message);

  return parts.join(' ');
}

// ============================================================================
// LOGGER CLASS
// ============================================================================

/**
 * Logger class for structured, environment-aware logging
 */
class Logger {
  private config: LoggerConfig;
  private context: string;

  constructor(context: string, config: Partial<LoggerConfig> = {}) {
    this.context = context;
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * Check if a log level should be output
   */
  private shouldLog(level: LogLevel): boolean {
    return level >= this.config.minLevel;
  }

  /**
   * Create a log entry
   */
  private createEntry(
    level: keyof typeof LogLevel,
    message: string,
    data?: Record<string, unknown>
  ): LogEntry {
    return {
      timestamp: new Date().toISOString(),
      level,
      context: this.context,
      message,
      data: data ? redactSensitiveData(data, this.config.sensitiveFields) : undefined,
    };
  }

  /**
   * Output a log entry
   */
  private output(entry: LogEntry, level: LogLevel): void {
    if (!this.shouldLog(level)) return;

    const formatted = formatLogEntry(entry, this.config);

    switch (level) {
      case LogLevel.ERROR:
        console.error(formatted, entry.data || '');
        break;
      case LogLevel.WARN:
        console.warn(formatted, entry.data || '');
        break;
      case LogLevel.INFO:
        console.info(formatted, entry.data || '');
        break;
      case LogLevel.DEBUG:
      default:
        console.log(formatted, entry.data || '');
        break;
    }
  }

  /**
   * Log a debug message (development only)
   */
  debug(message: string, data?: Record<string, unknown>): void {
    const entry = this.createEntry('DEBUG', message, data);
    this.output(entry, LogLevel.DEBUG);
  }

  /**
   * Log an info message
   */
  info(message: string, data?: Record<string, unknown>): void {
    const entry = this.createEntry('INFO', message, data);
    this.output(entry, LogLevel.INFO);
  }

  /**
   * Log a warning message
   */
  warn(message: string, data?: Record<string, unknown>): void {
    const entry = this.createEntry('WARN', message, data);
    this.output(entry, LogLevel.WARN);
  }

  /**
   * Log an error message
   */
  error(message: string, error?: unknown, data?: Record<string, unknown>): void {
    const errorData: Record<string, unknown> = { ...data };

    if (error instanceof Error) {
      errorData.errorName = error.name;
      errorData.errorMessage = error.message;
      
      if (this.config.includeStackTrace && error.stack) {
        errorData.stack = error.stack;
      }
    } else if (error) {
      errorData.error = String(error);
    }

    const entry = this.createEntry('ERROR', message, errorData);
    this.output(entry, LogLevel.ERROR);
  }

  /**
   * Create a child logger with a sub-context
   */
  child(subContext: string): Logger {
    return new Logger(`${this.context}:${subContext}`, this.config);
  }
}

// ============================================================================
// FACTORY FUNCTION
// ============================================================================

/**
 * Create a new logger instance
 * @param context - The context/module name for this logger
 * @param config - Optional configuration overrides
 * @returns Logger instance
 * 
 * @example
 * const logger = createLogger('API');
 * logger.info('Request received', { path: '/api/tickets' });
 * logger.error('Request failed', error);
 */
export function createLogger(context: string, config?: Partial<LoggerConfig>): Logger {
  return new Logger(context, config);
}

// ============================================================================
// PRE-CONFIGURED LOGGERS
// ============================================================================

/**
 * Pre-configured loggers for common contexts
 */
export const loggers = {
  api: createLogger('API'),
  db: createLogger('Database'),
  ai: createLogger('AI'),
  rag: createLogger('RAG'),
  vector: createLogger('Vector'),
  auth: createLogger('Auth'),
} as const;

// ============================================================================
// EXPORTS
// ============================================================================

export { Logger };
export default createLogger;
