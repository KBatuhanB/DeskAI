/**
 * Input Sanitization Tests
 * 
 * Comprehensive unit tests for the sanitize module.
 * Tests XSS prevention, SQL injection protection, and input validation.
 * 
 * @module tests/unit/sanitize.test
 */

import { describe, it, expect } from 'vitest';
import {
  escapeHtml,
  stripHtml,
  sanitizeHtml,
  escapeSql,
  removeControlChars,
  normalizeWhitespace,
  truncate,
  sanitizeInput,
  validationSchemas,
  validateInput,
  safeValidateInput,
  formatValidationErrors,
} from '@/lib/utils/sanitize';
import { z } from 'zod';

// ============================================================================
// XSS PREVENTION TESTS
// ============================================================================

describe('XSS Prevention', () => {
  describe('escapeHtml', () => {
    // Happy Path
    it('should escape basic HTML entities', () => {
      expect(escapeHtml('<script>alert("xss")</script>')).toBe(
        '&lt;script&gt;alert(&quot;xss&quot;)&lt;&#x2F;script&gt;'
      );
    });

    it('should escape ampersand', () => {
      expect(escapeHtml('foo & bar')).toBe('foo &amp; bar');
    });

    it('should escape single quotes', () => {
      expect(escapeHtml("it's a test")).toBe('it&#x27;s a test');
    });

    it('should escape backticks', () => {
      expect(escapeHtml('`template`')).toBe('&#x60;template&#x60;');
    });

    it('should escape equals sign', () => {
      expect(escapeHtml('1=1')).toBe('1&#x3D;1');
    });

    // Edge Cases
    it('should handle empty string', () => {
      expect(escapeHtml('')).toBe('');
    });

    it('should handle string without special characters', () => {
      expect(escapeHtml('Hello World')).toBe('Hello World');
    });

    it('should handle multiple occurrences', () => {
      expect(escapeHtml('<div><span></span></div>')).toBe(
        '&lt;div&gt;&lt;span&gt;&lt;&#x2F;span&gt;&lt;&#x2F;div&gt;'
      );
    });

    it('should handle nested quotes', () => {
      expect(escapeHtml('"Hello \'World\'"')).toBe(
        '&quot;Hello &#x27;World&#x27;&quot;'
      );
    });

    // Attack Vectors
    it('should neutralize script injection', () => {
      const result = escapeHtml('<script>document.cookie</script>');
      expect(result).not.toContain('<script>');
      expect(result).not.toContain('</script>');
    });

    it('should neutralize event handler injection', () => {
      const result = escapeHtml('<img onerror="alert(1)" src="x">');
      expect(result).not.toContain('<img');
    });

    it('should neutralize SVG XSS', () => {
      const result = escapeHtml('<svg onload="alert(1)">');
      expect(result).not.toContain('<svg');
    });
  });

  describe('stripHtml', () => {
    // Happy Path
    it('should remove simple HTML tags', () => {
      expect(stripHtml('<p>Hello</p>')).toBe('Hello');
    });

    it('should remove nested tags', () => {
      expect(stripHtml('<div><span>Text</span></div>')).toBe('Text');
    });

    it('should remove tags with attributes', () => {
      expect(stripHtml('<a href="http://example.com">Link</a>')).toBe('Link');
    });

    it('should remove self-closing tags', () => {
      expect(stripHtml('Before<br/>After')).toBe('BeforeAfter');
    });

    // Edge Cases
    it('should handle empty string', () => {
      expect(stripHtml('')).toBe('');
    });

    it('should handle string without tags', () => {
      expect(stripHtml('Plain text')).toBe('Plain text');
    });

    it('should preserve text between tags', () => {
      expect(stripHtml('Start <b>Middle</b> End')).toBe('Start Middle End');
    });

    it('should handle malformed tags', () => {
      expect(stripHtml('<div<p>Text</p>')).toBe('Text');
    });

    // Security - stripHtml removes tags but keeps content
    it('should remove script tags but keep their content (use sanitizeHtml for full removal)', () => {
      // stripHtml only removes tags, not their content
      // Use sanitizeHtml for complete script removal
      const result = stripHtml('<script>alert(1)</script>Test');
      expect(result).not.toContain('<script>');
      expect(result).not.toContain('</script>');
    });
  });

  describe('sanitizeHtml', () => {
    // Happy Path
    it('should remove script tags completely', () => {
      const result = sanitizeHtml('<script>evil()</script>Safe content');
      expect(result).not.toContain('script');
      expect(result).toContain('Safe content');
    });

    it('should remove style tags', () => {
      const result = sanitizeHtml('<style>body{display:none}</style>Content');
      expect(result).not.toContain('style');
      expect(result).not.toContain('display:none');
    });

    it('should remove event handlers', () => {
      const result = sanitizeHtml('<div onclick="evil()">Click</div>');
      expect(result).not.toContain('onclick');
    });

    it('should remove javascript: URLs', () => {
      const result = sanitizeHtml('<a href="javascript:alert(1)">Link</a>');
      expect(result).not.toContain('javascript:');
    });

    // Complex Attack Vectors
    it('should handle multi-line scripts', () => {
      const result = sanitizeHtml(`
        <script>
          function evil() {
            document.cookie = 'stolen';
          }
          evil();
        </script>
        Safe content
      `);
      expect(result).not.toContain('function');
      expect(result).not.toContain('document.cookie');
    });

    it('should handle obfuscated event handlers', () => {
      const result = sanitizeHtml('<div ONCLICK="x()" OnMoUsEoVeR="y()">');
      expect(result).not.toContain('onclick');
      expect(result).not.toContain('onmouseover');
    });

    it('should handle nested script tags', () => {
      const result = sanitizeHtml('<scr<script>ipt>alert(1)</scr</script>ipt>');
      expect(result).not.toContain('alert');
    });
  });
});

// ============================================================================
// SQL INJECTION PREVENTION TESTS
// ============================================================================

describe('SQL Injection Prevention', () => {
  describe('escapeSql', () => {
    // Happy Path
    it('should escape single quotes', () => {
      expect(escapeSql("O'Brien")).toBe("O''Brien");
    });

    it('should escape double quotes', () => {
      expect(escapeSql('Say "Hello"')).toBe('Say ""Hello""');
    });

    it('should escape backslashes', () => {
      expect(escapeSql('path\\to\\file')).toBe('path\\\\to\\\\file');
    });

    // Edge Cases
    it('should handle empty string', () => {
      expect(escapeSql('')).toBe('');
    });

    it('should handle string without special characters', () => {
      expect(escapeSql('Hello World')).toBe('Hello World');
    });

    it('should escape null byte', () => {
      expect(escapeSql('test\x00test')).toBe('test\\0test');
    });

    it('should escape carriage return', () => {
      expect(escapeSql('line1\rline2')).toBe('line1\\rline2');
    });

    it('should escape newline', () => {
      expect(escapeSql('line1\nline2')).toBe('line1\\nline2');
    });

    // Attack Vectors
    it('should neutralize classic SQL injection', () => {
      const result = escapeSql("'; DROP TABLE users; --");
      expect(result).toBe("''; DROP TABLE users; --");
      // Double quotes around the value would prevent injection
    });

    it('should neutralize UNION injection', () => {
      const result = escapeSql("' UNION SELECT * FROM passwords --");
      expect(result).toBe("'' UNION SELECT * FROM passwords --");
    });

    it('should handle combined attack', () => {
      const result = escapeSql("admin'--\x00");
      expect(result).toBe("admin''--\\0");
    });
  });
});

// ============================================================================
// GENERAL SANITIZATION TESTS
// ============================================================================

describe('General Sanitization', () => {
  describe('removeControlChars', () => {
    // Happy Path
    it('should remove null bytes', () => {
      expect(removeControlChars('test\x00test')).toBe('testtest');
    });

    it('should remove bell character', () => {
      expect(removeControlChars('test\x07test')).toBe('testtest');
    });

    it('should remove backspace', () => {
      expect(removeControlChars('test\x08test')).toBe('testtest');
    });

    it('should remove delete character', () => {
      expect(removeControlChars('test\x7Ftest')).toBe('testtest');
    });

    // Edge Cases
    it('should preserve normal whitespace', () => {
      expect(removeControlChars('hello world\n\t')).toBe('hello world\n\t');
    });

    it('should handle empty string', () => {
      expect(removeControlChars('')).toBe('');
    });

    it('should handle string without control chars', () => {
      expect(removeControlChars('Normal text')).toBe('Normal text');
    });

    // Security
    it('should remove form feed', () => {
      expect(removeControlChars('test\x0Ctest')).toBe('testtest');
    });

    it('should handle multiple control chars', () => {
      expect(removeControlChars('\x00\x01\x02Hello\x03\x04')).toBe('Hello');
    });
  });

  describe('normalizeWhitespace', () => {
    // Happy Path
    it('should trim leading/trailing whitespace', () => {
      expect(normalizeWhitespace('  hello  ')).toBe('hello');
    });

    it('should collapse multiple spaces', () => {
      expect(normalizeWhitespace('hello    world')).toBe('hello world');
    });

    it('should collapse tabs', () => {
      expect(normalizeWhitespace('hello\t\tworld')).toBe('hello world');
    });

    it('should collapse newlines', () => {
      expect(normalizeWhitespace('hello\n\nworld')).toBe('hello world');
    });

    // Edge Cases
    it('should handle empty string', () => {
      expect(normalizeWhitespace('')).toBe('');
    });

    it('should handle only whitespace', () => {
      expect(normalizeWhitespace('   \t\n   ')).toBe('');
    });

    it('should handle single word', () => {
      expect(normalizeWhitespace('hello')).toBe('hello');
    });

    it('should handle mixed whitespace', () => {
      expect(normalizeWhitespace('  \t hello \n\n world  \t')).toBe('hello world');
    });
  });

  describe('truncate', () => {
    // Happy Path
    it('should truncate long strings', () => {
      expect(truncate('Hello World', 5)).toBe('Hello');
    });

    it('should not modify short strings', () => {
      expect(truncate('Hi', 10)).toBe('Hi');
    });

    it('should handle exact length', () => {
      expect(truncate('Hello', 5)).toBe('Hello');
    });

    // Edge Cases
    it('should handle empty string', () => {
      expect(truncate('', 10)).toBe('');
    });

    it('should handle zero maxLength', () => {
      expect(truncate('Hello', 0)).toBe('');
    });

    it('should handle unicode characters', () => {
      expect(truncate('你好世界', 2)).toBe('你好');
    });
  });

  describe('sanitizeInput', () => {
    // Happy Path
    it('should apply full sanitization pipeline', () => {
      // Note: stripHtml removes tags but keeps content
      // sanitizeInput uses stripHtml, not sanitizeHtml
      const result = sanitizeInput('  <div>Hello</div>  <span>World</span>  ');
      expect(result).toBe('Hello World');
    });

    it('should respect maxLength option', () => {
      const result = sanitizeInput('Hello World', { maxLength: 5 });
      expect(result).toBe('Hello');
    });

    it('should optionally preserve HTML', () => {
      const result = sanitizeInput('<b>Bold</b>', { stripHtml: false });
      expect(result).toContain('<b>');
    });

    it('should optionally preserve whitespace', () => {
      const result = sanitizeInput('  spaces  ', { normalizeWhitespace: false });
      expect(result).toBe('  spaces  ');
    });

    // Edge Cases
    it('should handle empty string', () => {
      expect(sanitizeInput('')).toBe('');
    });

    it('should handle null-like inputs', () => {
      expect(sanitizeInput('null')).toBe('null');
      expect(sanitizeInput('undefined')).toBe('undefined');
    });

    // Security - Note: sanitizeInput uses stripHtml which removes tags but not content
    // For script content removal, use sanitizeHtml directly
    it('should remove HTML tags from input', () => {
      const result = sanitizeInput('<div><b>Text</b></div>');
      expect(result).not.toContain('<');
      expect(result).not.toContain('>');
      expect(result).toContain('Text');
    });

    it('should remove control characters', () => {
      const result = sanitizeInput('\x00Hello\x7FWorld');
      expect(result).toBe('HelloWorld');
    });

    it('should enforce maximum length', () => {
      const longString = 'a'.repeat(20000);
      const result = sanitizeInput(longString);
      expect(result.length).toBeLessThanOrEqual(10000);
    });
  });
});

// ============================================================================
// ZOD VALIDATION TESTS
// ============================================================================

describe('Zod Validation Schemas', () => {
  describe('email validation', () => {
    // Happy Path
    it('should accept valid email', () => {
      expect(() => validationSchemas.email.parse('test@example.com')).not.toThrow();
    });

    it('should accept email with subdomain', () => {
      expect(() => validationSchemas.email.parse('user@mail.example.com')).not.toThrow();
    });

    // Unhappy Path
    it('should reject invalid email', () => {
      expect(() => validationSchemas.email.parse('not-an-email')).toThrow();
    });

    it('should reject email without domain', () => {
      expect(() => validationSchemas.email.parse('user@')).toThrow();
    });

    it('should reject email without @', () => {
      expect(() => validationSchemas.email.parse('userexample.com')).toThrow();
    });
  });

  describe('orderId validation', () => {
    // Happy Path
    it('should accept valid order ID', () => {
      expect(() => validationSchemas.orderId.parse('ORD-12345')).not.toThrow();
    });

    it('should accept alphanumeric with dashes', () => {
      expect(() => validationSchemas.orderId.parse('ABC-123-XYZ')).not.toThrow();
    });

    it('should accept underscores', () => {
      expect(() => validationSchemas.orderId.parse('ORD_12345')).not.toThrow();
    });

    // Unhappy Path
    it('should reject too short order ID', () => {
      expect(() => validationSchemas.orderId.parse('ABC')).toThrow();
    });

    it('should reject special characters', () => {
      expect(() => validationSchemas.orderId.parse('ORD@123!')).toThrow();
    });

    it('should reject spaces', () => {
      expect(() => validationSchemas.orderId.parse('ORD 123')).toThrow();
    });

    it('should reject too long order ID', () => {
      const longId = 'A'.repeat(51);
      expect(() => validationSchemas.orderId.parse(longId)).toThrow();
    });
  });

  describe('trackingNumber validation', () => {
    // Happy Path
    it('should accept valid tracking number', () => {
      expect(() => validationSchemas.trackingNumber.parse('TRK-ABC-12345')).not.toThrow();
    });

    // Unhappy Path
    it('should reject too short tracking number', () => {
      expect(() => validationSchemas.trackingNumber.parse('TRK123')).toThrow();
    });

    it('should reject special characters', () => {
      expect(() => validationSchemas.trackingNumber.parse('TRK@123#')).toThrow();
    });
  });

  describe('messageText validation', () => {
    // Happy Path
    it('should accept valid message', () => {
      const result = validationSchemas.messageText.parse('Hello, I need help with my order.');
      expect(result).toBeTruthy();
    });

    it('should sanitize message text', () => {
      const result = validationSchemas.messageText.parse('<script>evil()</script>Hello');
      expect(result).not.toContain('<script>');
    });

    // Unhappy Path
    it('should reject empty message', () => {
      expect(() => validationSchemas.messageText.parse('')).toThrow();
    });

    it('should reject too long message', () => {
      const longMessage = 'a'.repeat(10001);
      expect(() => validationSchemas.messageText.parse(longMessage)).toThrow();
    });
  });

  describe('ticketStatus validation', () => {
    // Happy Path
    it('should accept valid statuses', () => {
      expect(() => validationSchemas.ticketStatus.parse('open')).not.toThrow();
      expect(() => validationSchemas.ticketStatus.parse('in_progress')).not.toThrow();
      expect(() => validationSchemas.ticketStatus.parse('closed')).not.toThrow();
    });

    // Unhappy Path
    it('should reject invalid status', () => {
      expect(() => validationSchemas.ticketStatus.parse('pending')).toThrow();
      expect(() => validationSchemas.ticketStatus.parse('OPEN')).toThrow();
    });
  });

  describe('ticketId validation', () => {
    // UUID format
    it('should accept valid UUID', () => {
      const uuid = '550e8400-e29b-41d4-a716-446655440000';
      expect(validationSchemas.ticketId.parse(uuid)).toBe(uuid);
    });

    it('should accept UUID in mixed case', () => {
      const uuid = '550E8400-E29B-41D4-A716-446655440000';
      expect(validationSchemas.ticketId.parse(uuid)).toBe(uuid);
    });

    // Custom format (TKT-XXX)
    it('should accept custom format TKT-001', () => {
      expect(validationSchemas.ticketId.parse('TKT-001')).toBe('TKT-001');
    });

    it('should accept custom format with letters', () => {
      expect(validationSchemas.ticketId.parse('TICKET-12345')).toBe('TICKET-12345');
    });

    it('should accept lowercase custom format', () => {
      expect(validationSchemas.ticketId.parse('tkt-001')).toBe('tkt-001');
    });

    // Numeric format
    it('should accept simple numeric ID', () => {
      expect(validationSchemas.ticketId.parse('12345')).toBe('12345');
    });

    it('should accept single digit ID', () => {
      expect(validationSchemas.ticketId.parse('1')).toBe('1');
    });

    // Unhappy Path
    it('should reject empty string', () => {
      expect(() => validationSchemas.ticketId.parse('')).toThrow('Ticket ID is required');
    });

    it('should reject too long ID', () => {
      const longId = 'T'.repeat(101);
      expect(() => validationSchemas.ticketId.parse(longId)).toThrow('Ticket ID too long');
    });

    it('should reject invalid format with special characters', () => {
      expect(() => validationSchemas.ticketId.parse('TKT@001')).toThrow('Invalid ticket ID format');
    });

    it('should reject invalid format with spaces', () => {
      expect(() => validationSchemas.ticketId.parse('TKT 001')).toThrow('Invalid ticket ID format');
    });

    it('should reject random string without pattern', () => {
      expect(() => validationSchemas.ticketId.parse('random-string-abc')).toThrow('Invalid ticket ID format');
    });
  });

  describe('pagination validation', () => {
    // Happy Path
    it('should accept valid page number', () => {
      expect(validationSchemas.pageNumber.parse('5')).toBe(5);
    });

    it('should default page to 1', () => {
      expect(validationSchemas.pageNumber.parse(undefined)).toBe(1);
    });

    it('should accept valid limit', () => {
      expect(validationSchemas.limit.parse('25')).toBe(25);
    });

    it('should default limit to 50', () => {
      expect(validationSchemas.limit.parse(undefined)).toBe(50);
    });

    // Unhappy Path
    it('should reject zero page', () => {
      expect(() => validationSchemas.pageNumber.parse('0')).toThrow();
    });

    it('should reject negative page', () => {
      expect(() => validationSchemas.pageNumber.parse('-1')).toThrow();
    });

    it('should reject limit over 100', () => {
      expect(() => validationSchemas.limit.parse('101')).toThrow();
    });
  });
});

// ============================================================================
// VALIDATION HELPER TESTS
// ============================================================================

describe('Validation Helpers', () => {
  const testSchema = z.object({
    name: z.string().min(1),
    age: z.number().min(0),
  });

  describe('validateInput', () => {
    // Happy Path
    it('should return validated data', () => {
      const result = validateInput(testSchema, { name: 'John', age: 30 });
      expect(result).toEqual({ name: 'John', age: 30 });
    });

    // Unhappy Path
    it('should throw on invalid data', () => {
      expect(() => validateInput(testSchema, { name: '', age: -1 })).toThrow();
    });
  });

  describe('safeValidateInput', () => {
    // Happy Path
    it('should return success result for valid data', () => {
      const result = safeValidateInput(testSchema, { name: 'John', age: 30 });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual({ name: 'John', age: 30 });
      }
    });

    // Unhappy Path
    it('should return error result for invalid data', () => {
      const result = safeValidateInput(testSchema, { name: '', age: -1 });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error).toBeDefined();
      }
    });
  });

  describe('formatValidationErrors', () => {
    it('should format errors to field map', () => {
      const result = safeValidateInput(testSchema, { name: '', age: -1 });
      if (!result.success) {
        const formatted = formatValidationErrors(result.error);
        expect(formatted).toHaveProperty('name');
        expect(formatted).toHaveProperty('age');
      }
    });

    it('should handle nested paths', () => {
      const nestedSchema = z.object({
        user: z.object({
          email: z.string().email(),
        }),
      });
      const result = safeValidateInput(nestedSchema, { user: { email: 'invalid' } });
      if (!result.success) {
        const formatted = formatValidationErrors(result.error);
        expect(formatted).toHaveProperty('user.email');
      }
    });
  });
});

// ============================================================================
// EDGE CASES & SECURITY STRESS TESTS
// ============================================================================

describe('Security Stress Tests', () => {
  describe('XSS Attack Vectors', () => {
    const xssVectors = [
      '<script>alert(1)</script>',
      '<img src=x onerror=alert(1)>',
      '<svg onload=alert(1)>',
      '<body onload=alert(1)>',
      '"><script>alert(1)</script>',
      "'-alert(1)-'",
      '<iframe src="javascript:alert(1)">',
      '<object data="javascript:alert(1)">',
      '<embed src="javascript:alert(1)">',
      '<math><maction xlink:href="javascript:alert(1)">',
      '<input onfocus=alert(1) autofocus>',
      '<marquee onstart=alert(1)>',
      '<video><source onerror=alert(1)>',
      '<details open ontoggle=alert(1)>',
    ];

    xssVectors.forEach((vector, index) => {
      it(`should neutralize XSS vector #${index + 1}`, () => {
        // Use sanitizeHtml for complete sanitization including script removal
        const result = sanitizeHtml(vector);
        // Verify no raw script or javascript protocol remains
        expect(result.toLowerCase()).not.toContain('<script');
        expect(result.toLowerCase()).not.toContain('javascript:');
        // Event handlers should be removed
        expect(result.toLowerCase()).not.toMatch(/on\w+\s*=/);
      });
    });
  });

  describe('SQL Injection Vectors', () => {
    const sqlVectors = [
      "'; DROP TABLE users; --",
      "' OR '1'='1",
      "' UNION SELECT * FROM users --",
      "admin'--",
      "1; DELETE FROM users",
      "' OR 1=1 --",
      "'; EXEC xp_cmdshell('dir'); --",
    ];

    sqlVectors.forEach((vector, index) => {
      it(`should escape SQL injection vector #${index + 1}`, () => {
        const result = escapeSql(vector);
        // Single quotes should be doubled
        expect(result.match(/''/g)?.length || 0).toBeGreaterThanOrEqual(
          vector.match(/'/g)?.length || 0
        );
      });
    });
  });

  describe('Unicode & Encoding Attacks', () => {
    it('should handle UTF-8 overlong encoding attempt', () => {
      const result = sanitizeInput('Test\xC0\x80Test'); // Overlong null
      expect(result).toBeTruthy();
    });

    it('should handle RTL override character', () => {
      const result = sanitizeInput('Test\u202EtseT'); // RTL override
      expect(result).toBeTruthy();
    });

    it('should handle zero-width characters', () => {
      const result = sanitizeInput('Te\u200Bst'); // Zero-width space
      expect(result).toBeTruthy();
    });

    it('should handle homoglyph characters', () => {
      // Cyrillic 'а' looks like Latin 'a'
      const result = sanitizeInput('pаypal'); // Contains Cyrillic а
      expect(result).toBeTruthy();
    });
  });

  describe('Length Limits', () => {
    it('should handle extremely long strings', () => {
      const longString = 'a'.repeat(1000000);
      const start = performance.now();
      const result = sanitizeInput(longString, { maxLength: 1000 });
      const end = performance.now();
      
      expect(result.length).toBeLessThanOrEqual(1000);
      expect(end - start).toBeLessThan(1000); // Should complete in < 1s
    });

    it('should handle many special characters', () => {
      const specialChars = '<>&"\'`=/'.repeat(10000);
      const result = escapeHtml(specialChars);
      expect(result).not.toContain('<');
      expect(result).not.toContain('>');
    });
  });
});
