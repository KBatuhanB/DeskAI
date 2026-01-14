/**
 * Input Validation and Sanitization
 * 
 * Provides security utilities for input validation,
 * XSS prevention, and SQL injection protection
 * 
 * @module lib/utils/sanitize
 */

import { z } from 'zod';

// ============================================================================
// XSS PREVENTION
// ============================================================================

/**
 * HTML entities to escape for XSS prevention
 */
const HTML_ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#x27;',
  '/': '&#x2F;',
  '`': '&#x60;',
  '=': '&#x3D;',
};

/**
 * Escape HTML special characters to prevent XSS
 * @param input - String to escape
 * @returns Escaped string
 */
export function escapeHtml(input: string): string {
  return input.replace(/[&<>"'`=/]/g, char => HTML_ENTITIES[char] || char);
}

/**
 * Strip all HTML tags from a string
 * @param input - String with potential HTML
 * @returns String without HTML tags
 */
export function stripHtml(input: string): string {
  return input.replace(/<[^>]*>/g, '');
}

/**
 * Sanitize string for safe HTML display
 * - Strips dangerous tags
 * - Escapes remaining HTML entities
 */
export function sanitizeHtml(input: string): string {
  // First strip dangerous tags
  let sanitized = input
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
    .replace(/on\w+\s*=/gi, '')
    .replace(/javascript:/gi, '');
  
  // Then escape remaining HTML
  return escapeHtml(sanitized);
}

// ============================================================================
// SQL INJECTION PREVENTION
// ============================================================================

/**
 * Characters that could be used for SQL injection
 */
const SQL_DANGEROUS_CHARS = /[';"\\\x00\x1a\r\n]/g;

/**
 * Escape potentially dangerous SQL characters
 * Note: Always use parameterized queries instead when possible
 * @param input - String to escape
 * @returns Escaped string
 */
export function escapeSql(input: string): string {
  return input.replace(SQL_DANGEROUS_CHARS, char => {
    switch (char) {
      case "'": return "''";
      case '"': return '""';
      case '\\': return '\\\\';
      case '\x00': return '\\0';
      case '\x1a': return '\\Z';
      case '\r': return '\\r';
      case '\n': return '\\n';
      default: return char;
    }
  });
}

// ============================================================================
// GENERAL SANITIZATION
// ============================================================================

/**
 * Remove control characters from string
 */
export function removeControlChars(input: string): string {
  // eslint-disable-next-line no-control-regex
  return input.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
}

/**
 * Trim and normalize whitespace
 */
export function normalizeWhitespace(input: string): string {
  return input.trim().replace(/\s+/g, ' ');
}

/**
 * Truncate string to maximum length
 */
export function truncate(input: string, maxLength: number): string {
  if (input.length <= maxLength) return input;
  return input.slice(0, maxLength);
}

/**
 * Full sanitization pipeline for user input
 * @param input - Raw user input
 * @param options - Sanitization options
 * @returns Sanitized string
 */
export function sanitizeInput(
  input: string,
  options: {
    maxLength?: number;
    stripHtml?: boolean;
    normalizeWhitespace?: boolean;
    removeControlChars?: boolean;
  } = {}
): string {
  const {
    maxLength = 10000,
    stripHtml: shouldStripHtml = true,
    normalizeWhitespace: shouldNormalizeWhitespace = true,
    removeControlChars: shouldRemoveControlChars = true,
  } = options;

  let sanitized = input;

  // Remove control characters first
  if (shouldRemoveControlChars) {
    sanitized = removeControlChars(sanitized);
  }

  // Strip HTML tags
  if (shouldStripHtml) {
    sanitized = stripHtml(sanitized);
  }

  // Normalize whitespace
  if (shouldNormalizeWhitespace) {
    sanitized = normalizeWhitespace(sanitized);
  }

  // Truncate to max length
  sanitized = truncate(sanitized, maxLength);

  return sanitized;
}

// ============================================================================
// ZOD VALIDATION SCHEMAS
// ============================================================================

/**
 * Common validation schemas for reuse
 */
export const validationSchemas = {
  /** Email validation */
  email: z.string().email('Invalid email address'),

  /** URL validation */
  url: z.string().url('Invalid URL'),

  /** Order ID validation (alphanumeric, 5-50 chars) */
  orderId: z.string()
    .min(5, 'Order ID too short')
    .max(50, 'Order ID too long')
    .regex(/^[a-zA-Z0-9-_]+$/, 'Order ID contains invalid characters'),

  /** Tracking number validation */
  trackingNumber: z.string()
    .min(8, 'Tracking number too short')
    .max(50, 'Tracking number too long')
    .regex(/^[a-zA-Z0-9-]+$/, 'Tracking number contains invalid characters'),

  /** Customer name validation */
  customerName: z.string()
    .min(1, 'Name is required')
    .max(200, 'Name too long')
    .transform(s => sanitizeInput(s, { maxLength: 200 })),

  /** Message text validation */
  messageText: z.string()
    .min(1, 'Message is required')
    .max(10000, 'Message too long')
    .transform(s => sanitizeInput(s, { maxLength: 10000 })),

  /** Ticket status validation */
  ticketStatus: z.enum(['open', 'in_progress', 'closed']),

  /** Sentiment validation */
  sentiment: z.enum(['angry', 'neutral', 'satisfied', 'potential']),

  /** Priority validation */
  priority: z.enum(['urgent', 'high', 'normal', 'low']),

  /** Page number validation */
  pageNumber: z.coerce.number().int().min(1).default(1),

  /** Limit validation */
  limit: z.coerce.number().int().min(1).max(100).default(50),

  /** UUID validation */
  uuid: z.string().uuid('Invalid ID format'),

  /** Ticket ID validation - supports both UUID and custom formats (TKT-XXX) */
  ticketId: z.string()
    .min(1, 'Ticket ID is required')
    .max(100, 'Ticket ID too long')
    .refine(
      (id) => {
        // Accept UUID format
        const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        // Accept custom format like TKT-001
        const customPattern = /^[A-Z]+-\d+$/i;
        // Accept simple numeric IDs
        const numericPattern = /^\d+$/;
        
        return uuidPattern.test(id) || customPattern.test(id) || numericPattern.test(id);
      },
      'Invalid ticket ID format'
    ),
};

/**
 * Create ticket input schema
 */
export const createTicketSchema = z.object({
  customer_name: validationSchemas.customerName,
  customer_email: validationSchemas.email.optional(),
  message_text: validationSchemas.messageText,
});

/**
 * Update ticket input schema
 */
export const updateTicketSchema = z.object({
  status: validationSchemas.ticketStatus.optional(),
  ai_sentiment: validationSchemas.sentiment.optional(),
  ai_priority: validationSchemas.priority.optional(),
  ai_suggested_reply: z.string().max(10000).optional(),
  resolved_at: z.string().optional(),
}).refine(
  data => Object.keys(data).length > 0,
  { message: 'At least one field must be provided' }
);

/**
 * AI stream request schema
 */
export const aiStreamRequestSchema = z.object({
  ticketId: validationSchemas.ticketId,
  customerMessage: validationSchemas.messageText,
  customerName: validationSchemas.customerName.optional(),
  conversationHistory: z.array(z.object({
    role: z.enum(['user', 'assistant']),
    content: z.string().max(10000),
  })).optional(),
});

// ============================================================================
// AUTHENTICATION SCHEMAS
// ============================================================================

/**
 * Login credentials schema
 * - Email must be valid format
 * - Password must be 6-128 characters
 */
export const loginSchema = z.object({
  email: z.string()
    .min(1, 'Email is required')
    .email('Invalid email format')
    .max(255, 'Email too long')
    .transform(s => s.toLowerCase().trim()),
  password: z.string()
    .min(6, 'Password must be at least 6 characters')
    .max(128, 'Password too long'),
});

/**
 * Create user schema (admin only)
 */
export const createUserSchema = z.object({
  email: z.string()
    .min(1, 'Email is required')
    .email('Invalid email format')
    .max(255, 'Email too long')
    .transform(s => s.toLowerCase().trim()),
  password: z.string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password too long')
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
      'Password must contain uppercase, lowercase, and number'
    ),
  name: z.string()
    .min(1, 'Name is required')
    .max(100, 'Name too long')
    .transform(s => sanitizeInput(s, { maxLength: 100 })),
  role: z.enum(['user', 'admin']).default('user'),
});

/**
 * Update password schema
 */
export const updatePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string()
    .min(8, 'New password must be at least 8 characters')
    .max(128, 'Password too long')
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
      'Password must contain uppercase, lowercase, and number'
    ),
  confirmPassword: z.string(),
}).refine(data => data.newPassword === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

// ============================================================================
// AI CHAT SCHEMAS
// ============================================================================

/**
 * AI chat message schema
 */
export const chatMessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string()
    .min(1, 'Content is required')
    .max(10000, 'Message too long'),
});

/**
 * AI chat request schema
 */
export const aiChatRequestSchema = z.object({
  message: z.string()
    .min(1, 'Message is required')
    .max(5000, 'Message too long')
    .transform(s => sanitizeInput(s, { maxLength: 5000 })),
  context: z.enum(['support_assistant', 'general']).optional().default('support_assistant'),
  history: z.array(chatMessageSchema).max(20, 'Too many messages in history').optional(),
});

/**
 * AI reply stream request schema (for ticket reply generation)
 */
export const aiReplyStreamSchema = z.object({
  ticketId: validationSchemas.ticketId,
  customerMessage: z.string()
    .min(1, 'Customer message is required')
    .max(10000, 'Message too long'),
  customerName: z.string().max(200).default('Müşterimiz'),
  sentiment: z.enum(['angry', 'neutral', 'satisfied', 'potential']).default('neutral'),
  priority: z.enum(['urgent', 'high', 'normal', 'low']).default('normal'),
  ticketStatus: z.enum(['open', 'in_progress', 'closed']).default('open'),
});

// ============================================================================
// EVALUATION SCHEMAS
// ============================================================================

/**
 * Evaluation test case schema
 */
export const testCaseSchema = z.object({
  name: z.string()
    .min(1, 'Name is required')
    .max(200, 'Name too long'),
  category: z.string()
    .min(1, 'Category is required')
    .max(100, 'Category too long'),
  question: z.string()
    .min(10, 'Question must be at least 10 characters')
    .max(5000, 'Question too long'),
  ground_truth: z.string()
    .min(10, 'Ground truth must be at least 10 characters')
    .max(10000, 'Ground truth too long'),
  order_id: z.string().max(50).optional().nullable(),
  metadata: z.any().optional(),
});

/**
 * Evaluation run schema
 */
export const evaluationRunSchema = z.object({
  name: z.string()
    .min(1, 'Name is required')
    .max(200, 'Name too long')
    .optional(),
  testCaseIds: z.array(z.string().uuid()).min(1, 'At least one test case required'),
  forceReEvaluate: z.boolean().default(false),
});

// ============================================================================
// QUERY PARAMETER SCHEMAS
// ============================================================================

/**
 * Pagination query parameters
 */
export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  sortBy: z.string().max(50).optional(),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

/**
 * Date range filter schema
 */
export const dateRangeSchema = z.object({
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
}).refine(
  data => {
    if (data.startDate && data.endDate) {
      return new Date(data.startDate) <= new Date(data.endDate);
    }
    return true;
  },
  { message: 'Start date must be before end date' }
);

/**
 * Ticket filter schema
 */
export const ticketFilterSchema = z.object({
  status: validationSchemas.ticketStatus.optional(),
  priority: validationSchemas.priority.optional(),
  sentiment: validationSchemas.sentiment.optional(),
  search: z.string().max(200).optional(),
}).merge(paginationSchema).merge(dateRangeSchema);

// ============================================================================
// VALIDATION HELPERS
// ============================================================================

/**
 * Validate and parse input with Zod schema
 * @param schema - Zod schema to validate against
 * @param data - Data to validate
 * @returns Validated and transformed data
 * @throws ZodError if validation fails
 */
export function validateInput<T extends z.ZodSchema>(
  schema: T,
  data: unknown
): z.infer<T> {
  return schema.parse(data);
}

/**
 * Safely validate input (returns result object instead of throwing)
 */
export function safeValidateInput<T extends z.ZodSchema>(
  schema: T,
  data: unknown
): { success: true; data: z.infer<T> } | { success: false; error: z.ZodError } {
  const result = schema.safeParse(data);
  if (result.success) {
    return { success: true, data: result.data };
  }
  return { success: false, error: result.error };
}

/**
 * Format Zod errors for API response
 */
export function formatValidationErrors(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  
  for (const issue of error.issues) {
    const path = issue.path.join('.');
    errors[path] = issue.message;
  }
  
  return errors;
}

// ============================================================================
// EXPORTS
// ============================================================================

export type { z };
export { z as zod };

/**
 * Sanitize string for safe display in UI
 * - Escapes HTML entities to prevent XSS
 * - Preserves newlines and whitespace for readability
 * @param input - String to sanitize for display
 * @returns Safely escaped string
 */
export function sanitizeForDisplay(input: string): string {
  if (!input) return '';
  
  // Escape HTML entities
  let sanitized = escapeHtml(input);
  
  // Remove any null bytes or control characters
  // eslint-disable-next-line no-control-regex
  sanitized = sanitized.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
  
  return sanitized;
}

