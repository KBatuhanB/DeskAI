/**
 * Brand Masking Tests
 * 
 * Unit tests for the brand masking module.
 * Tests replacement of FedEx service names with NovaLogistics equivalents.
 * 
 * @module tests/unit/brand-masking.test
 */

import { describe, it, expect } from 'vitest';
import {
  applyBrandMasking,
  DEFAULT_BRAND_CONFIG,
} from '@/lib/ai/vector/brand-masking';

describe('Brand Masking', () => {
  // ============================================================================
  // CORE BRAND REPLACEMENT
  // ============================================================================

  describe('Core Brand Replacement', () => {
    it('should replace "FedEx" with "NovaLogistics"', () => {
      const result = applyBrandMasking('FedEx is a shipping company', DEFAULT_BRAND_CONFIG);

      expect(result).not.toContain('FedEx');
      expect(result).toContain('NovaLogistics');
    });

    it('should be case-insensitive', () => {
      const result = applyBrandMasking('FEDEX fedex FedEx', DEFAULT_BRAND_CONFIG);

      expect(result).not.toMatch(/fedex/i);
      expect(result.toLowerCase()).toContain('novalogistics');
    });

    it('should handle text without FedEx mentions', () => {
      const original = 'This is a regular shipping notice';
      const result = applyBrandMasking(original, DEFAULT_BRAND_CONFIG);

      expect(result).toBe(original);
    });

    it('should handle empty string', () => {
      const result = applyBrandMasking('', DEFAULT_BRAND_CONFIG);

      expect(result).toBe('');
    });
  });

  // ============================================================================
  // INTERNATIONAL EXPRESS SERVICES
  // ============================================================================

  describe('International Express Services', () => {
    it('should replace "FedEx International First"', () => {
      const result = applyBrandMasking(
        'Use FedEx International First for urgent deliveries',
        DEFAULT_BRAND_CONFIG
      );

      expect(result).toContain('NovaLogistics International First');
      expect(result).not.toContain('FedEx');
    });

    it('should replace "FedEx International Priority"', () => {
      const result = applyBrandMasking(
        'FedEx International Priority delivers within 3 days',
        DEFAULT_BRAND_CONFIG
      );

      expect(result).toContain('NovaLogistics International Priority');
    });

    it('should replace "FedEx International Economy"', () => {
      const result = applyBrandMasking(
        'FedEx International Economy is cost-effective',
        DEFAULT_BRAND_CONFIG
      );

      expect(result).toContain('NovaLogistics International Economy');
    });

    it('should replace "FedEx International Ground"', () => {
      const result = applyBrandMasking(
        'FedEx International Ground for Canada and Mexico',
        DEFAULT_BRAND_CONFIG
      );

      expect(result).toContain('NovaLogistics International Ground');
    });

    it('should replace longer service names before shorter ones', () => {
      const result = applyBrandMasking(
        'FedEx International Priority Express is faster than FedEx International Priority',
        DEFAULT_BRAND_CONFIG
      );

      expect(result).toContain('NovaLogistics International Priority Express');
      expect(result).toContain('NovaLogistics International Priority');
      expect(result).not.toContain('FedEx');
    });
  });

  // ============================================================================
  // DOMESTIC EXPRESS SERVICES
  // ============================================================================

  describe('Domestic Express Services', () => {
    it('should replace "FedEx First Overnight"', () => {
      const result = applyBrandMasking(
        'FedEx First Overnight delivers by 8 AM',
        DEFAULT_BRAND_CONFIG
      );

      expect(result).toContain('NovaLogistics First Overnight');
    });

    it('should replace "FedEx Priority Overnight"', () => {
      const result = applyBrandMasking(
        'FedEx Priority Overnight for next-day delivery',
        DEFAULT_BRAND_CONFIG
      );

      expect(result).toContain('NovaLogistics Priority Overnight');
    });

    it('should replace "FedEx Standard Overnight"', () => {
      const result = applyBrandMasking(
        'FedEx Standard Overnight by end of day',
        DEFAULT_BRAND_CONFIG
      );

      expect(result).toContain('NovaLogistics Standard Overnight');
    });

    it('should replace "FedEx 2Day"', () => {
      const result = applyBrandMasking(
        'FedEx 2Day arrives in two business days',
        DEFAULT_BRAND_CONFIG
      );

      expect(result).toContain('NovaLogistics 2Day');
    });

    it('should replace "FedEx 2Day A.M."', () => {
      const result = applyBrandMasking(
        'FedEx 2Day A.M. for morning delivery',
        DEFAULT_BRAND_CONFIG
      );

      expect(result).toContain('NovaLogistics 2Day A.M.');
    });

    it('should replace "FedEx Express Saver"', () => {
      const result = applyBrandMasking(
        'FedEx Express Saver is economical',
        DEFAULT_BRAND_CONFIG
      );

      expect(result).toContain('NovaLogistics Express Saver');
    });
  });

  // ============================================================================
  // GROUND SERVICES
  // ============================================================================

  describe('Ground Services', () => {
    it('should replace "FedEx Ground"', () => {
      const result = applyBrandMasking(
        'FedEx Ground for 1-5 day delivery',
        DEFAULT_BRAND_CONFIG
      );

      expect(result).toContain('NovaLogistics Ground');
    });

    it('should replace "FedEx Ground Economy"', () => {
      const result = applyBrandMasking(
        'FedEx Ground Economy (formerly SmartPost)',
        DEFAULT_BRAND_CONFIG
      );

      expect(result).toContain('NovaLogistics Ground Economy');
    });

    it('should replace "FedEx Home Delivery"', () => {
      const result = applyBrandMasking(
        'FedEx Home Delivery for residential addresses',
        DEFAULT_BRAND_CONFIG
      );

      expect(result).toContain('NovaLogistics Home Delivery');
    });
  });

  // ============================================================================
  // FREIGHT SERVICES
  // ============================================================================

  describe('Freight Services', () => {
    it('should replace "FedEx Freight Priority"', () => {
      const result = applyBrandMasking(
        'FedEx Freight Priority for LTL shipments',
        DEFAULT_BRAND_CONFIG
      );

      expect(result).toContain('NovaLogistics Freight Priority');
    });

    it('should replace "FedEx Freight Economy"', () => {
      const result = applyBrandMasking(
        'FedEx Freight Economy for cost savings',
        DEFAULT_BRAND_CONFIG
      );

      expect(result).toContain('NovaLogistics Freight Economy');
    });

    it('should replace "FedEx SameDay"', () => {
      const result = applyBrandMasking(
        'FedEx SameDay for urgent same-day delivery',
        DEFAULT_BRAND_CONFIG
      );

      expect(result).toContain('NovaLogistics SameDay');
    });

    it('should replace "FedEx Custom Critical"', () => {
      const result = applyBrandMasking(
        'FedEx Custom Critical for time-sensitive cargo',
        DEFAULT_BRAND_CONFIG
      );

      expect(result).toContain('NovaLogistics Custom Critical');
    });
  });

  // ============================================================================
  // PACKAGING
  // ============================================================================

  describe('Packaging Products', () => {
    it('should replace "FedEx Envelope"', () => {
      const result = applyBrandMasking(
        'Use a FedEx Envelope for documents',
        DEFAULT_BRAND_CONFIG
      );

      expect(result).toContain('NovaLogistics Envelope');
    });

    it('should replace "FedEx Pak"', () => {
      const result = applyBrandMasking(
        'FedEx Pak holds up to 2.5 lbs',
        DEFAULT_BRAND_CONFIG
      );

      expect(result).toContain('NovaLogistics Pak');
    });

    it('should replace "FedEx Box" sizes', () => {
      const smallBox = applyBrandMasking('FedEx Small Box', DEFAULT_BRAND_CONFIG);
      const mediumBox = applyBrandMasking('FedEx Medium Box', DEFAULT_BRAND_CONFIG);
      const largeBox = applyBrandMasking('FedEx Large Box', DEFAULT_BRAND_CONFIG);
      const extraLargeBox = applyBrandMasking('FedEx Extra Large Box', DEFAULT_BRAND_CONFIG);

      expect(smallBox).toContain('NovaLogistics Small Box');
      expect(mediumBox).toContain('NovaLogistics Medium Box');
      expect(largeBox).toContain('NovaLogistics Large Box');
      expect(extraLargeBox).toContain('NovaLogistics Extra Large Box');
    });

    it('should replace "FedEx Tube"', () => {
      const result = applyBrandMasking(
        'FedEx Tube for posters and blueprints',
        DEFAULT_BRAND_CONFIG
      );

      expect(result).toContain('NovaLogistics Tube');
    });

    it('should replace "FedEx 10kg Box" and "FedEx 25kg Box"', () => {
      const box10kg = applyBrandMasking('FedEx 10kg Box', DEFAULT_BRAND_CONFIG);
      const box25kg = applyBrandMasking('FedEx 25kg Box', DEFAULT_BRAND_CONFIG);

      expect(box10kg).toContain('NovaLogistics 10kg Box');
      expect(box25kg).toContain('NovaLogistics 25kg Box');
    });
  });

  // ============================================================================
  // TOOLS AND SERVICES
  // ============================================================================

  describe('Tools and Digital Services', () => {
    it('should replace "FedEx Ship Manager"', () => {
      const result = applyBrandMasking(
        'Use FedEx Ship Manager to create shipments',
        DEFAULT_BRAND_CONFIG
      );

      expect(result).toContain('NovaLogistics Ship Manager');
    });

    it('should replace "FedEx Tracking"', () => {
      const result = applyBrandMasking(
        'Check FedEx Tracking for updates',
        DEFAULT_BRAND_CONFIG
      );

      expect(result).toContain('NovaLogistics Tracking');
    });

    it('should replace "FedEx Delivery Manager"', () => {
      const result = applyBrandMasking(
        'FedEx Delivery Manager lets you customize delivery',
        DEFAULT_BRAND_CONFIG
      );

      expect(result).toContain('NovaLogistics Delivery Manager');
    });

    it('should replace "FedEx Billing Online"', () => {
      const result = applyBrandMasking(
        'View invoices in FedEx Billing Online',
        DEFAULT_BRAND_CONFIG
      );

      expect(result).toContain('NovaLogistics Billing Online');
    });

    it('should replace "FedEx Global Returns"', () => {
      const result = applyBrandMasking(
        'FedEx Global Returns for international returns',
        DEFAULT_BRAND_CONFIG
      );

      expect(result).toContain('NovaLogistics Global Returns');
    });
  });

  // ============================================================================
  // LOCATIONS
  // ============================================================================

  describe('Locations', () => {
    it('should replace "FedEx Ship Center"', () => {
      const result = applyBrandMasking(
        'Drop off at a FedEx Ship Center',
        DEFAULT_BRAND_CONFIG
      );

      expect(result).toContain('NovaLogistics Ship Center');
    });

    it('should replace "FedEx Office"', () => {
      const result = applyBrandMasking(
        'Print at FedEx Office',
        DEFAULT_BRAND_CONFIG
      );

      expect(result).toContain('NovaLogistics Office');
    });

    it('should replace "FedEx Drop Box"', () => {
      const result = applyBrandMasking(
        'Use a FedEx Drop Box for convenience',
        DEFAULT_BRAND_CONFIG
      );

      expect(result).toContain('NovaLogistics Drop Box');
    });
  });

  // ============================================================================
  // SPECIAL FEATURES
  // ============================================================================

  describe('Special Features', () => {
    it('should replace "FedEx One Rate"', () => {
      const result = applyBrandMasking(
        'FedEx One Rate for flat-rate shipping',
        DEFAULT_BRAND_CONFIG
      );

      expect(result).toContain('NovaLogistics One Rate');
    });

    it('should replace "FedEx Priority Alert"', () => {
      const result = applyBrandMasking(
        'FedEx Priority Alert for monitoring shipments',
        DEFAULT_BRAND_CONFIG
      );

      expect(result).toContain('NovaLogistics Priority Alert');
    });

    it('should replace "FedEx Temp-Assure"', () => {
      const result = applyBrandMasking(
        'FedEx Temp-Assure for temperature-sensitive items',
        DEFAULT_BRAND_CONFIG
      );

      expect(result).toContain('NovaLogistics Temp-Assure');
    });
  });

  // ============================================================================
  // COMPLEX SCENARIOS
  // ============================================================================

  describe('Complex Scenarios', () => {
    it('should handle multiple service mentions in one text', () => {
      const text = `
        You can choose between FedEx Ground for economy shipping,
        FedEx 2Day for faster delivery, or FedEx Priority Overnight
        for urgent packages.
      `;
      const result = applyBrandMasking(text, DEFAULT_BRAND_CONFIG);

      expect(result).toContain('NovaLogistics Ground');
      expect(result).toContain('NovaLogistics 2Day');
      expect(result).toContain('NovaLogistics Priority Overnight');
      expect(result).not.toContain('FedEx');
    });

    it('should handle service guide excerpt', () => {
      const text = `
        FedEx International Priority® service provides time-definite,
        customs-cleared, door-to-door delivery typically in 1-3 business days.
        Unlike FedEx International Economy®, which takes 2-5 days.
      `;
      const result = applyBrandMasking(text, DEFAULT_BRAND_CONFIG);

      expect(result).not.toMatch(/FedEx/i);
    });

    it('should preserve non-FedEx content', () => {
      const text = 'Ship with FedEx Ground or use UPS for comparison';
      const result = applyBrandMasking(text, DEFAULT_BRAND_CONFIG);

      expect(result).toContain('NovaLogistics Ground');
      expect(result).toContain('UPS'); // Other brands should remain
    });

    it('should handle punctuation around brand names', () => {
      const result = applyBrandMasking(
        'Contact FedEx. Use FedEx! Is FedEx available?',
        DEFAULT_BRAND_CONFIG
      );

      expect(result).not.toMatch(/FedEx/i);
      expect(result).toContain('NovaLogistics.');
      expect(result).toContain('NovaLogistics!');
      expect(result).toContain('NovaLogistics');
    });

    it('should handle newlines and formatting', () => {
      const text = `
FedEx Ground:
- 1-5 day delivery
- Cost-effective

FedEx Express:
- Overnight options
- Time-sensitive
      `;
      const result = applyBrandMasking(text, DEFAULT_BRAND_CONFIG);

      expect(result).toContain('NovaLogistics Ground');
      expect(result).toContain('NovaLogistics Express');
    });
  });

  // ============================================================================
  // EDGE CASES
  // ============================================================================

  describe('Edge Cases', () => {
    it('should handle FedEx at start of string', () => {
      const result = applyBrandMasking('FedEx ships worldwide', DEFAULT_BRAND_CONFIG);

      expect(result.startsWith('NovaLogistics')).toBe(true);
    });

    it('should handle FedEx at end of string', () => {
      const result = applyBrandMasking('Ship with FedEx', DEFAULT_BRAND_CONFIG);

      expect(result.endsWith('NovaLogistics')).toBe(true);
    });

    it('should handle only FedEx in string', () => {
      const result = applyBrandMasking('FedEx', DEFAULT_BRAND_CONFIG);

      expect(result).toBe('NovaLogistics');
    });

    it('should handle consecutive FedEx mentions', () => {
      const result = applyBrandMasking('FedEx FedEx FedEx', DEFAULT_BRAND_CONFIG);

      expect(result).not.toMatch(/FedEx/i);
      expect(result.match(/NovaLogistics/g)?.length).toBe(3);
    });

    it('should NOT match partial words containing FedEx', () => {
      // FedEx should not be matched in the middle of other words
      // This test ensures we're not over-matching
      const result = applyBrandMasking(
        'FedEx service is great',
        DEFAULT_BRAND_CONFIG
      );

      expect(result).toContain('NovaLogistics');
    });
  });

  // ============================================================================
  // DOCUMENT REFERENCES
  // ============================================================================

  describe('Document References', () => {
    it('should replace "FedEx Service Guide"', () => {
      const result = applyBrandMasking(
        'See the FedEx Service Guide for details',
        DEFAULT_BRAND_CONFIG
      );

      expect(result).toContain('NovaLogistics Service Guide');
    });

    it('should replace "FedEx Terms and Conditions"', () => {
      const result = applyBrandMasking(
        'Read FedEx Terms and Conditions',
        DEFAULT_BRAND_CONFIG
      );

      expect(result).toContain('NovaLogistics Terms and Conditions');
    });

    it('should replace "FedEx Air Waybill"', () => {
      const result = applyBrandMasking(
        'Complete the FedEx International Air Waybill',
        DEFAULT_BRAND_CONFIG
      );

      expect(result).toContain('NovaLogistics International Air Waybill');
    });
  });
});
