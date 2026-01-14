/**
 * Validation Schemas Tests
 * 
 * Comprehensive tests for all Zod validation schemas
 * ensuring proper input validation and security
 * 
 * @module tests/unit/validation-schemas
 */

import { describe, it, expect } from 'vitest';
import {
  validationSchemas,
  loginSchema,
  createUserSchema,
  updatePasswordSchema,
  aiChatRequestSchema,
  aiReplyStreamSchema,
  testCaseSchema,
  evaluationRunSchema,
  paginationSchema,
  dateRangeSchema,
  ticketFilterSchema,
  createTicketSchema,
  updateTicketSchema,
} from '@/lib/utils/sanitize';

// ============================================================================
// AUTHENTICATION SCHEMAS
// ============================================================================

describe('Authentication Schemas', () => {
  describe('loginSchema', () => {
    it('should validate correct login credentials', () => {
      const result = loginSchema.safeParse({
        email: 'user@example.com',
        password: 'password123',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.email).toBe('user@example.com');
      }
    });

    it('should normalize email to lowercase', () => {
      const result = loginSchema.safeParse({
        email: 'USER@EXAMPLE.COM',
        password: 'password123',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.email).toBe('user@example.com');
      }
    });

    it('should reject invalid email format', () => {
      const result = loginSchema.safeParse({
        email: 'not-an-email',
        password: 'password123',
      });
      expect(result.success).toBe(false);
    });

    it('should reject empty password', () => {
      const result = loginSchema.safeParse({
        email: 'user@example.com',
        password: '',
      });
      expect(result.success).toBe(false);
    });

    it('should reject password shorter than 6 characters', () => {
      const result = loginSchema.safeParse({
        email: 'user@example.com',
        password: '12345',
      });
      expect(result.success).toBe(false);
    });

    it('should reject password longer than 128 characters', () => {
      const result = loginSchema.safeParse({
        email: 'user@example.com',
        password: 'a'.repeat(129),
      });
      expect(result.success).toBe(false);
    });
  });

  describe('createUserSchema', () => {
    it('should validate correct user creation data', () => {
      const result = createUserSchema.safeParse({
        email: 'newuser@example.com',
        password: 'Password123',
        name: 'John Doe',
        role: 'user',
      });
      expect(result.success).toBe(true);
    });

    it('should require uppercase, lowercase, and number in password', () => {
      const weakPassword = createUserSchema.safeParse({
        email: 'user@example.com',
        password: 'password', // no uppercase or number
        name: 'John Doe',
      });
      expect(weakPassword.success).toBe(false);
    });

    it('should accept strong password', () => {
      const strongPassword = createUserSchema.safeParse({
        email: 'user@example.com',
        password: 'Password1',
        name: 'John Doe',
      });
      expect(strongPassword.success).toBe(true);
    });

    it('should default role to user', () => {
      const result = createUserSchema.safeParse({
        email: 'user@example.com',
        password: 'Password1',
        name: 'John Doe',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.role).toBe('user');
      }
    });
  });

  describe('updatePasswordSchema', () => {
    it('should validate matching passwords', () => {
      const result = updatePasswordSchema.safeParse({
        currentPassword: 'oldPassword1',
        newPassword: 'NewPassword1',
        confirmPassword: 'NewPassword1',
      });
      expect(result.success).toBe(true);
    });

    it('should reject mismatched passwords', () => {
      const result = updatePasswordSchema.safeParse({
        currentPassword: 'oldPassword1',
        newPassword: 'NewPassword1',
        confirmPassword: 'DifferentPassword1',
      });
      expect(result.success).toBe(false);
    });
  });
});

// ============================================================================
// AI SCHEMAS
// ============================================================================

describe('AI Schemas', () => {
  describe('aiChatRequestSchema', () => {
    it('should validate correct chat request', () => {
      const result = aiChatRequestSchema.safeParse({
        message: 'Hello, I need help with an order.',
      });
      expect(result.success).toBe(true);
    });

    it('should set default context', () => {
      const result = aiChatRequestSchema.safeParse({
        message: 'Hello',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.context).toBe('support_assistant');
      }
    });

    it('should reject empty message', () => {
      const result = aiChatRequestSchema.safeParse({
        message: '',
      });
      expect(result.success).toBe(false);
    });

    it('should reject message longer than 5000 characters', () => {
      const result = aiChatRequestSchema.safeParse({
        message: 'a'.repeat(5001),
      });
      expect(result.success).toBe(false);
    });

    it('should validate history array', () => {
      const result = aiChatRequestSchema.safeParse({
        message: 'Hello',
        history: [
          { role: 'user', content: 'Previous message' },
          { role: 'assistant', content: 'Previous response' },
        ],
      });
      expect(result.success).toBe(true);
    });

    it('should reject history with more than 20 messages', () => {
      const history = Array(21).fill({ role: 'user', content: 'Message' });
      const result = aiChatRequestSchema.safeParse({
        message: 'Hello',
        history,
      });
      expect(result.success).toBe(false);
    });
  });

  describe('aiReplyStreamSchema', () => {
    it('should validate correct stream request', () => {
      const result = aiReplyStreamSchema.safeParse({
        ticketId: '123e4567-e89b-12d3-a456-426614174000',
        customerMessage: 'Where is my order?',
      });
      expect(result.success).toBe(true);
    });

    it('should set default values', () => {
      const result = aiReplyStreamSchema.safeParse({
        ticketId: 'TKT-001',
        customerMessage: 'Help me please',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.customerName).toBe('Müşterimiz');
        expect(result.data.sentiment).toBe('neutral');
        expect(result.data.priority).toBe('normal');
        expect(result.data.ticketStatus).toBe('open');
      }
    });

    it('should reject invalid ticket ID format', () => {
      const result = aiReplyStreamSchema.safeParse({
        ticketId: '',
        customerMessage: 'Help',
      });
      expect(result.success).toBe(false);
    });
  });
});

// ============================================================================
// EVALUATION SCHEMAS
// ============================================================================

describe('Evaluation Schemas', () => {
  describe('testCaseSchema', () => {
    it('should validate correct test case', () => {
      const result = testCaseSchema.safeParse({
        name: 'Order Delivery Test',
        category: 'Delivery',
        question: 'Where is my order ORD-12345?',
        ground_truth: 'The order ORD-12345 is currently in transit.',
      });
      expect(result.success).toBe(true);
    });

    it('should reject question shorter than 10 characters', () => {
      const result = testCaseSchema.safeParse({
        name: 'Test',
        category: 'Test',
        question: 'Short',
        ground_truth: 'Ground truth text here...',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('evaluationRunSchema', () => {
    it('should validate correct evaluation run', () => {
      const result = evaluationRunSchema.safeParse({
        testCaseIds: ['123e4567-e89b-12d3-a456-426614174000'],
        forceReEvaluate: true,
      });
      expect(result.success).toBe(true);
    });

    it('should require at least one test case', () => {
      const result = evaluationRunSchema.safeParse({
        testCaseIds: [],
      });
      expect(result.success).toBe(false);
    });
  });
});

// ============================================================================
// PAGINATION AND FILTER SCHEMAS
// ============================================================================

describe('Pagination and Filter Schemas', () => {
  describe('paginationSchema', () => {
    it('should set default values', () => {
      const result = paginationSchema.safeParse({});
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.page).toBe(1);
        expect(result.data.limit).toBe(50);
        expect(result.data.sortOrder).toBe('desc');
      }
    });

    it('should reject page less than 1', () => {
      const result = paginationSchema.safeParse({ page: 0 });
      expect(result.success).toBe(false);
    });

    it('should reject limit greater than 100', () => {
      const result = paginationSchema.safeParse({ limit: 101 });
      expect(result.success).toBe(false);
    });

    it('should coerce string values to numbers', () => {
      const result = paginationSchema.safeParse({ page: '5', limit: '25' });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.page).toBe(5);
        expect(result.data.limit).toBe(25);
      }
    });
  });

  describe('dateRangeSchema', () => {
    it('should validate correct date range', () => {
      const result = dateRangeSchema.safeParse({
        startDate: '2024-01-01T00:00:00Z',
        endDate: '2024-12-31T23:59:59Z',
      });
      expect(result.success).toBe(true);
    });

    it('should reject end date before start date', () => {
      const result = dateRangeSchema.safeParse({
        startDate: '2024-12-31T00:00:00Z',
        endDate: '2024-01-01T00:00:00Z',
      });
      expect(result.success).toBe(false);
    });
  });
});

// ============================================================================
// TICKET SCHEMAS
// ============================================================================

describe('Ticket Schemas', () => {
  describe('createTicketSchema', () => {
    it('should validate correct ticket creation', () => {
      const result = createTicketSchema.safeParse({
        customer_name: 'John Doe',
        customer_email: 'john@example.com',
        message_text: 'I need help with my order.',
      });
      expect(result.success).toBe(true);
    });

    it('should allow optional email', () => {
      const result = createTicketSchema.safeParse({
        customer_name: 'John Doe',
        message_text: 'I need help with my order.',
      });
      expect(result.success).toBe(true);
    });
  });

  describe('updateTicketSchema', () => {
    it('should validate partial update', () => {
      const result = updateTicketSchema.safeParse({
        status: 'closed',
      });
      expect(result.success).toBe(true);
    });

    it('should reject empty update', () => {
      const result = updateTicketSchema.safeParse({});
      expect(result.success).toBe(false);
    });
  });
});

// ============================================================================
// COMMON VALIDATION SCHEMAS
// ============================================================================

describe('Common Validation Schemas', () => {
  describe('validationSchemas.email', () => {
    it('should accept valid emails', () => {
      const validEmails = [
        'user@example.com',
        'user.name@example.com',
        'user+tag@example.com',
      ];
      validEmails.forEach(email => {
        expect(validationSchemas.email.safeParse(email).success).toBe(true);
      });
    });

    it('should reject invalid emails', () => {
      const invalidEmails = ['notanemail', 'missing@domain', '@nodomain.com'];
      invalidEmails.forEach(email => {
        expect(validationSchemas.email.safeParse(email).success).toBe(false);
      });
    });
  });

  describe('validationSchemas.orderId', () => {
    it('should accept valid order IDs', () => {
      const validIds = ['ORD-12345', 'ABC123', 'order_123_test'];
      validIds.forEach(id => {
        expect(validationSchemas.orderId.safeParse(id).success).toBe(true);
      });
    });

    it('should reject order IDs with special characters', () => {
      const invalidIds = ['ORD@123', 'order<script>', 'id with spaces'];
      invalidIds.forEach(id => {
        expect(validationSchemas.orderId.safeParse(id).success).toBe(false);
      });
    });
  });

  describe('validationSchemas.ticketId', () => {
    it('should accept UUID format', () => {
      const result = validationSchemas.ticketId.safeParse(
        '123e4567-e89b-12d3-a456-426614174000'
      );
      expect(result.success).toBe(true);
    });

    it('should accept custom format like TKT-001', () => {
      const result = validationSchemas.ticketId.safeParse('TKT-001');
      expect(result.success).toBe(true);
    });

    it('should accept numeric IDs', () => {
      const result = validationSchemas.ticketId.safeParse('12345');
      expect(result.success).toBe(true);
    });

    it('should reject invalid formats', () => {
      const result = validationSchemas.ticketId.safeParse('');
      expect(result.success).toBe(false);
    });
  });

  describe('validationSchemas.ticketStatus', () => {
    it('should accept valid statuses', () => {
      ['open', 'in_progress', 'closed'].forEach(status => {
        expect(validationSchemas.ticketStatus.safeParse(status).success).toBe(true);
      });
    });

    it('should reject invalid status', () => {
      const result = validationSchemas.ticketStatus.safeParse('invalid');
      expect(result.success).toBe(false);
    });
  });

  describe('validationSchemas.priority', () => {
    it('should accept valid priorities', () => {
      ['urgent', 'high', 'normal', 'low'].forEach(priority => {
        expect(validationSchemas.priority.safeParse(priority).success).toBe(true);
      });
    });
  });

  describe('validationSchemas.sentiment', () => {
    it('should accept valid sentiments', () => {
      ['angry', 'neutral', 'satisfied', 'potential'].forEach(sentiment => {
        expect(validationSchemas.sentiment.safeParse(sentiment).success).toBe(true);
      });
    });
  });
});
