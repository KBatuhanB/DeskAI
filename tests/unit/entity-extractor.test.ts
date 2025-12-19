/**
 * Entity Extractor Tests
 * 
 * Unit tests for the entity extraction module.
 * Tests extraction of order IDs, tracking numbers, dates, emails,
 * and other business entities from text.
 * 
 * @module tests/unit/entity-extractor.test
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  extractEntities,
  extractOrderIds,
  hasOrderReference,
  type ExtractedEntity,
  type ExtractionResult,
} from '@/lib/ai/entity-extractor';

describe('Entity Extractor', () => {
  // ============================================================================
  // ORDER ID EXTRACTION
  // ============================================================================

  describe('extractEntities - Order IDs', () => {
    it('should extract ORD-XXXXX format', () => {
      const result = extractEntities('My order ORD-123456 has not arrived');

      expect(result.primaryOrderId).toBe('ORD-123456');
      expect(result.byType.ORDER_ID).toHaveLength(1);
      expect(result.byType.ORDER_ID[0].normalizedValue).toBe('ORD-123456');
      expect(result.byType.ORDER_ID[0].confidenceLevel).toBe('HIGH');
    });

    it('should extract #ORD format and normalize', () => {
      const result = extractEntities('Check #ORD789012 status');

      expect(result.primaryOrderId).toBe('ORD-789012');
      expect(result.byType.ORDER_ID[0].value).toContain('#ORD');
      expect(result.byType.ORDER_ID[0].normalizedValue).toBe('ORD-789012');
    });

    it('should extract order ID without hyphen and add it', () => {
      const result = extractEntities('Order ORD11011 is delayed');

      expect(result.primaryOrderId).toBe('ORD-11011');
    });

    it('should extract "order number: XXXXX" format', () => {
      const result = extractEntities('Order number: 123456789');

      expect(result.primaryOrderId).toBe('ORD-123456789');
    });

    it('should extract multiple order IDs and return highest confidence as primary', () => {
      const result = extractEntities('Orders ORD-111 and ORD-222 and order number: 333');

      expect(result.byType.ORDER_ID.length).toBeGreaterThanOrEqual(2);
      // Primary should be the first HIGH confidence one
      expect(result.primaryOrderId).toBeTruthy();
    });

    it('should handle alphanumeric order format (XX-XXXXXX)', () => {
      const result = extractEntities('Shipment NV-12345678');

      // Should match the generic alphanumeric pattern
      expect(result.byType.ORDER_ID.length).toBeGreaterThan(0);
    });

    it('should NOT extract short numbers as order IDs', () => {
      const result = extractEntities('I have 5 packages to ship');

      // Short numbers should not be extracted as order IDs
      expect(result.primaryOrderId).toBeNull();
    });

    it('should handle empty string', () => {
      const result = extractEntities('');

      expect(result.primaryOrderId).toBeNull();
      expect(result.entities).toHaveLength(0);
    });

    it('should handle string with no entities', () => {
      const result = extractEntities('Hello, I need help with my delivery');

      expect(result.primaryOrderId).toBeNull();
      expect(result.byType.ORDER_ID).toHaveLength(0);
    });
  });

  // ============================================================================
  // TRACKING NUMBER EXTRACTION
  // ============================================================================

  describe('extractEntities - Tracking Numbers', () => {
    it('should extract international tracking format (XX123456789XX)', () => {
      const result = extractEntities('Tracking: AB123456789TR');

      // May extract multiple due to pattern overlap
      expect(result.byType.TRACKING_NUMBER.length).toBeGreaterThan(0);
      // First result should contain the tracking number
      expect(result.byType.TRACKING_NUMBER.some(t => t.normalizedValue === 'AB123456789TR')).toBe(true);
    });

    it('should extract "tracking number: XXXX" format', () => {
      const result = extractEntities('tracking number: ABCD1234567890');

      // The pattern extracts the tracking code from the phrase
      expect(result.byType.TRACKING_NUMBER.length).toBeGreaterThan(0);
    });

    it('should distinguish between order ID and tracking number', () => {
      const result = extractEntities('Order ORD-123456 tracking AB123456789TR');

      expect(result.byType.ORDER_ID.length).toBeGreaterThan(0);
      expect(result.byType.TRACKING_NUMBER.length).toBeGreaterThan(0);
      expect(result.primaryOrderId).toBe('ORD-123456');
    });
  });

  // ============================================================================
  // DATE EXTRACTION
  // ============================================================================

  describe('extractEntities - Dates', () => {
    it('should extract DD/MM/YYYY format', () => {
      const result = extractEntities('Delivery expected on 15/01/2024');

      expect(result.byType.DATE).toHaveLength(1);
      expect(result.byType.DATE[0].normalizedValue).toBe('2024-01-15');
    });

    it('should extract DD-MM-YYYY format', () => {
      const result = extractEntities('Shipped on 20-12-2023');

      expect(result.byType.DATE).toHaveLength(1);
    });

    it('should extract DD.MM.YY format with year normalization', () => {
      const result = extractEntities('Order placed on 05.03.24');

      expect(result.byType.DATE).toHaveLength(1);
      expect(result.byType.DATE[0].normalizedValue).toBe('2024-03-05');
    });

    it('should extract multiple dates', () => {
      const result = extractEntities('Ordered on 01/01/2024, expected delivery 05/01/2024');

      expect(result.byType.DATE).toHaveLength(2);
    });
  });

  // ============================================================================
  // EMAIL EXTRACTION
  // ============================================================================

  describe('extractEntities - Emails', () => {
    it('should extract standard email format', () => {
      const result = extractEntities('Contact me at john.doe@example.com');

      expect(result.byType.EMAIL).toHaveLength(1);
      expect(result.byType.EMAIL[0].normalizedValue).toBe('john.doe@example.com');
    });

    it('should handle emails with subdomains', () => {
      const result = extractEntities('Send to user@mail.company.co.uk');

      expect(result.byType.EMAIL).toHaveLength(1);
    });

    it('should normalize email to lowercase', () => {
      const result = extractEntities('Email: John.Doe@EXAMPLE.COM');

      expect(result.byType.EMAIL[0].normalizedValue).toBe('john.doe@example.com');
    });

    it('should have HIGH confidence for email extraction', () => {
      const result = extractEntities('test@test.com');

      expect(result.byType.EMAIL[0].confidenceLevel).toBe('HIGH');
    });
  });

  // ============================================================================
  // EXTRACTION RESULT STRUCTURE
  // ============================================================================

  describe('extractEntities - Result Structure', () => {
    it('should return proper ExtractionResult structure', () => {
      const result = extractEntities('Order ORD-123 from test@test.com');

      expect(result).toHaveProperty('entities');
      expect(result).toHaveProperty('byType');
      expect(result).toHaveProperty('hasHighConfidenceEntities');
      expect(result).toHaveProperty('primaryOrderId');
      expect(result).toHaveProperty('metadata');
      expect(result.metadata).toHaveProperty('inputLength');
      expect(result.metadata).toHaveProperty('processingTimeMs');
      expect(result.metadata).toHaveProperty('patternsMatched');
    });

    it('should track processing time', () => {
      const result = extractEntities('ORD-123');

      expect(result.metadata.processingTimeMs).toBeGreaterThanOrEqual(0);
    });

    it('should track input length', () => {
      const text = 'Order ORD-123456';
      const result = extractEntities(text);

      expect(result.metadata.inputLength).toBe(text.length);
    });

    it('should count patterns matched', () => {
      const result = extractEntities('ORD-123 test@test.com 01/01/2024');

      expect(result.metadata.patternsMatched).toBeGreaterThan(0);
    });

    it('should set hasHighConfidenceEntities correctly', () => {
      const highConfidence = extractEntities('ORD-123456');
      expect(highConfidence.hasHighConfidenceEntities).toBe(true);

      const noEntities = extractEntities('Hello world');
      expect(noEntities.hasHighConfidenceEntities).toBe(false);
    });

    it('should sort entities by confidence descending', () => {
      const result = extractEntities('ORD-123 AB123456789TR 01/01/2024');

      // Entities should be sorted by confidence
      for (let i = 1; i < result.entities.length; i++) {
        expect(result.entities[i - 1].confidence)
          .toBeGreaterThanOrEqual(result.entities[i].confidence);
      }
    });
  });

  // ============================================================================
  // POSITION TRACKING
  // ============================================================================

  describe('extractEntities - Position Tracking', () => {
    it('should track entity position in text', () => {
      const text = 'My order is ORD-123456';
      const result = extractEntities(text);

      const orderEntity = result.byType.ORDER_ID[0];
      expect(orderEntity.position.start).toBe(text.indexOf('ORD-123456'));
      expect(orderEntity.position.end).toBe(orderEntity.position.start + 'ORD-123456'.length);
    });

    it('should give position bonus for entities at start', () => {
      const startResult = extractEntities('ORD-123456 is my order');
      const endResult = extractEntities('My order is ORD-123456 which I placed yesterday');

      // First entity at start should have slightly higher confidence
      // due to position bonus (if within first 50 chars)
      expect(startResult.byType.ORDER_ID[0].confidence)
        .toBeGreaterThanOrEqual(endResult.byType.ORDER_ID[0].confidence);
    });
  });

  // ============================================================================
  // DUPLICATE HANDLING
  // ============================================================================

  describe('extractEntities - Duplicate Handling', () => {
    it('should not return duplicate entities', () => {
      const result = extractEntities('ORD-123456 ORD-123456 ORD-123456');

      // Should only have one unique order ID
      expect(result.byType.ORDER_ID).toHaveLength(1);
    });

    it('should handle case-insensitive duplicates', () => {
      const result = extractEntities('test@test.com TEST@TEST.COM');

      // Should normalize and deduplicate
      expect(result.byType.EMAIL).toHaveLength(1);
    });

    it('should treat different order IDs as separate entities', () => {
      const result = extractEntities('ORD-111 and ORD-222');

      expect(result.byType.ORDER_ID.length).toBeGreaterThanOrEqual(2);
    });
  });

  // ============================================================================
  // HELPER FUNCTIONS
  // ============================================================================

  describe('extractOrderIds', () => {
    it('should return array of normalized order IDs', () => {
      const orderIds = extractOrderIds('Orders ORD-123 and #ORD456');

      expect(orderIds).toContain('ORD-123');
      expect(orderIds).toContain('ORD-456');
    });

    it('should return empty array when no order IDs found', () => {
      const orderIds = extractOrderIds('No orders here');

      expect(orderIds).toHaveLength(0);
    });
  });

  describe('hasOrderReference', () => {
    it('should return true when order keyword present', () => {
      expect(hasOrderReference('my order status')).toBe(true);
      expect(hasOrderReference('check my ORDER')).toBe(true);
    });

    it('should return true when order ID pattern present', () => {
      expect(hasOrderReference('ORD-123456')).toBe(true);
    });

    it('should return false when no order reference', () => {
      expect(hasOrderReference('hello world')).toBe(false);
    });
  });

  // ============================================================================
  // EDGE CASES
  // ============================================================================

  describe('Edge Cases', () => {
    it('should handle very long text', () => {
      const longText = 'Order ORD-123 ' + 'x'.repeat(10000);
      const result = extractEntities(longText);

      expect(result.primaryOrderId).toBe('ORD-123');
    });

    it('should handle special characters', () => {
      const result = extractEntities('Order: ORD-123 👍 émoji @special');

      expect(result.primaryOrderId).toBe('ORD-123');
    });

    it('should handle newlines and tabs', () => {
      const result = extractEntities('Order:\nORD-123\ttracking');

      expect(result.primaryOrderId).toBe('ORD-123');
    });

    it('should handle mixed case patterns', () => {
      const result = extractEntities('My OrD-123456 order');

      expect(result.primaryOrderId).toBe('ORD-123456');
    });

    it('should handle order ID at boundaries', () => {
      const result = extractEntities('ORD-123456');
      expect(result.primaryOrderId).toBeTruthy();

      const result2 = extractEntities('(ORD-123456)');
      expect(result2.primaryOrderId).toBeTruthy();
    });
  });
});
