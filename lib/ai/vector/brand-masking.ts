/**
 * Brand Masking Module
 * 
 * Implements dynamic brand replacement for white-label service.
 * Replaces source company references (e.g., FedEx) with target brand (NovaLogistics).
 * 
 * CRITICAL: This module ensures customers never see the underlying provider's name.
 * All content retrieved from the knowledge base is processed through this filter
 * before being shown to users or injected into AI prompts.
 * 
 * Based on FedEx Service Guide 2024 - Complete service name mappings
 * 
 * @module lib/ai/vector/brand-masking
 */

import { BrandMaskingConfig, BrandRule } from './types';

// ============================================================================
// FEDEX SERVICE NAME MAPPINGS (from Service Guide 2024)
// ============================================================================

/**
 * Complete FedEx to NovaLogistics service name mappings
 * Extracted from Service Guide 2024 Terms & Conditions (Pages 171-183)
 */
const FEDEX_SERVICE_MAPPINGS: Array<{ pattern: RegExp; replacement: string }> = [
  // === INTERNATIONAL EXPRESS SERVICES ===
  { pattern: /FedEx\s+International\s+First/gi, replacement: 'NovaLogistics International First' },
  { pattern: /FedEx\s+International\s+Next\s+Flight/gi, replacement: 'NovaLogistics International Next Flight' },
  { pattern: /FedEx\s+International\s+Priority\s+Express/gi, replacement: 'NovaLogistics International Priority Express' },
  { pattern: /FedEx\s+International\s+Priority\s+DirectDistribution\s+Freight/gi, replacement: 'NovaLogistics International Priority DirectDistribution Freight' },
  { pattern: /FedEx\s+International\s+Priority\s+DirectDistribution/gi, replacement: 'NovaLogistics International Priority DirectDistribution' },
  { pattern: /FedEx\s+International\s+Priority\s+Freight/gi, replacement: 'NovaLogistics International Priority Freight' },
  { pattern: /FedEx\s+International\s+Priority/gi, replacement: 'NovaLogistics International Priority' },
  { pattern: /FedEx\s+International\s+Economy\s+DirectDistribution/gi, replacement: 'NovaLogistics International Economy DirectDistribution' },
  { pattern: /FedEx\s+International\s+Economy\s+Freight/gi, replacement: 'NovaLogistics International Economy Freight' },
  { pattern: /FedEx\s+International\s+Economy/gi, replacement: 'NovaLogistics International Economy' },
  { pattern: /FedEx\s+International\s+Deferred\s+Freight/gi, replacement: 'NovaLogistics International Deferred Freight' },
  { pattern: /FedEx\s+International\s+Connect\s+Plus/gi, replacement: 'NovaLogistics International Connect Plus' },
  { pattern: /FedEx\s+International\s+Ground\s+Consolidation/gi, replacement: 'NovaLogistics International Ground Consolidation' },
  { pattern: /FedEx\s+International\s+Ground\s+Distribution/gi, replacement: 'NovaLogistics International Ground Distribution' },
  { pattern: /FedEx\s+International\s+Ground/gi, replacement: 'NovaLogistics International Ground' },
  { pattern: /FedEx\s+International\s+Premium/gi, replacement: 'NovaLogistics International Premium' },
  { pattern: /FedEx\s+International\s+Express\s+Freight/gi, replacement: 'NovaLogistics International Express Freight' },
  { pattern: /FedEx\s+International\s+Airport-to-Airport/gi, replacement: 'NovaLogistics International Airport-to-Airport' },
  { pattern: /FedEx\s+International\s+Broker\s+Select/gi, replacement: 'NovaLogistics International Broker Select' },
  { pattern: /FedEx\s+International\s+Controlled\s+Export/gi, replacement: 'NovaLogistics International Controlled Export' },
  { pattern: /FedEx\s+International\s+Direct\s+Economy\s+Ocean/gi, replacement: 'NovaLogistics International Direct Economy Ocean' },
  { pattern: /FedEx\s+International\s+Direct\s+Priority\s+Ocean/gi, replacement: 'NovaLogistics International Direct Priority Ocean' },
  { pattern: /FedEx\s+International\s+Document\s+Preparation/gi, replacement: 'NovaLogistics International Document Preparation' },
  { pattern: /FedEx\s+International/gi, replacement: 'NovaLogistics International' },
  
  // === DOMESTIC EXPRESS SERVICES ===
  { pattern: /FedEx\s+First\s+Overnight\s+Freight/gi, replacement: 'NovaLogistics First Overnight Freight' },
  { pattern: /FedEx\s+First\s+Overnight/gi, replacement: 'NovaLogistics First Overnight' },
  { pattern: /FedEx\s+Priority\s+Overnight/gi, replacement: 'NovaLogistics Priority Overnight' },
  { pattern: /FedEx\s+Standard\s+Overnight/gi, replacement: 'NovaLogistics Standard Overnight' },
  { pattern: /FedEx\s+2Day\s+A\.?M\.?/gi, replacement: 'NovaLogistics 2Day A.M.' },
  { pattern: /FedEx\s+2Day\s+Freight/gi, replacement: 'NovaLogistics 2Day Freight' },
  { pattern: /FedEx\s+2Day/gi, replacement: 'NovaLogistics 2Day' },
  { pattern: /FedEx\s+Express\s+Saver/gi, replacement: 'NovaLogistics Express Saver' },
  { pattern: /FedEx\s+1Day\s+Freight/gi, replacement: 'NovaLogistics 1Day Freight' },
  { pattern: /FedEx\s+3Day\s+Freight/gi, replacement: 'NovaLogistics 3Day Freight' },
  
  // === GROUND SERVICES ===
  { pattern: /FedEx\s+Ground\s+Economy\s+Returns/gi, replacement: 'NovaLogistics Ground Economy Returns' },
  { pattern: /FedEx\s+Ground\s+Economy/gi, replacement: 'NovaLogistics Ground Economy' },
  { pattern: /FedEx\s+Ground\s+Multiweight/gi, replacement: 'NovaLogistics Ground Multiweight' },
  { pattern: /FedEx\s+Ground\s+Collect/gi, replacement: 'NovaLogistics Ground Collect' },
  { pattern: /FedEx\s+Ground\s+Call\s+Tag/gi, replacement: 'NovaLogistics Ground Call Tag' },
  { pattern: /FedEx\s+Ground\s+Package\s+Returns\s+Program/gi, replacement: 'NovaLogistics Ground Package Returns Program' },
  { pattern: /FedEx\s+Ground\s+Alternate\s+Address\s+Pickup/gi, replacement: 'NovaLogistics Ground Alternate Address Pickup' },
  { pattern: /FedEx\s+Ground\s+Automated\s+Pickup/gi, replacement: 'NovaLogistics Ground Automated Pickup' },
  { pattern: /FedEx\s+Ground/gi, replacement: 'NovaLogistics Ground' },
  
  // === HOME DELIVERY ===
  { pattern: /FedEx\s+Date\s+Certain\s+Home\s+Delivery/gi, replacement: 'NovaLogistics Date Certain Home Delivery' },
  { pattern: /FedEx\s+Evening\s+Home\s+Delivery/gi, replacement: 'NovaLogistics Evening Home Delivery' },
  { pattern: /FedEx\s+Appointment\s+Home\s+Delivery/gi, replacement: 'NovaLogistics Appointment Home Delivery' },
  { pattern: /FedEx\s+Home\s+Delivery/gi, replacement: 'NovaLogistics Home Delivery' },
  
  // === FREIGHT SERVICES ===
  { pattern: /FedEx\s+Freight\s+Priority/gi, replacement: 'NovaLogistics Freight Priority' },
  { pattern: /FedEx\s+Freight\s+Economy/gi, replacement: 'NovaLogistics Freight Economy' },
  { pattern: /FedEx\s+Freight\s+Direct/gi, replacement: 'NovaLogistics Freight Direct' },
  { pattern: /FedEx\s+Express\s+Freight/gi, replacement: 'NovaLogistics Express Freight' },
  { pattern: /FedEx\s+Express\s+Multiweight/gi, replacement: 'NovaLogistics Express Multiweight' },
  { pattern: /FedEx\s+SameDay\s+Freight/gi, replacement: 'NovaLogistics SameDay Freight' },
  { pattern: /FedEx\s+Freight/gi, replacement: 'NovaLogistics Freight' },
  
  // === SPECIALTY SERVICES ===
  { pattern: /FedEx\s+SameDay/gi, replacement: 'NovaLogistics SameDay' },
  { pattern: /FedEx\s+Custom\s+Critical/gi, replacement: 'NovaLogistics Custom Critical' },
  { pattern: /FedEx\s+Charters/gi, replacement: 'NovaLogistics Charters' },
  { pattern: /FedEx\s+Logistics/gi, replacement: 'NovaLogistics Logistics' },
  { pattern: /FedEx\s+Supply\s+Chain/gi, replacement: 'NovaLogistics Supply Chain' },
  { pattern: /FedEx\s+Office/gi, replacement: 'NovaLogistics Office' },
  
  // === RETURNS & TOOLS ===
  { pattern: /FedEx\s+Global\s+Returns/gi, replacement: 'NovaLogistics Global Returns' },
  { pattern: /FedEx\s+Global\s+Trade\s+Manager/gi, replacement: 'NovaLogistics Global Trade Manager' },
  { pattern: /FedEx\s+Returns/gi, replacement: 'NovaLogistics Returns' },
  { pattern: /FedEx\s+Delivery\s+Manager/gi, replacement: 'NovaLogistics Delivery Manager' },
  { pattern: /FedEx\s+Delivery\s+Signature\s+Options/gi, replacement: 'NovaLogistics Delivery Signature Options' },
  { pattern: /FedEx\s+Ship\s+Manager\s+Lite/gi, replacement: 'NovaLogistics Ship Manager Lite' },
  { pattern: /FedEx\s+Ship\s+Manager/gi, replacement: 'NovaLogistics Ship Manager' },
  { pattern: /FedEx\s+Billing\s+Online/gi, replacement: 'NovaLogistics Billing Online' },
  { pattern: /FedEx\s+Tracking/gi, replacement: 'NovaLogistics Tracking' },
  { pattern: /FedEx\s+Mobile/gi, replacement: 'NovaLogistics Mobile' },
  { pattern: /FedEx\s+Insight/gi, replacement: 'NovaLogistics Insight' },
  { pattern: /FedEx\s+Claims\s+Online/gi, replacement: 'NovaLogistics Claims Online' },
  { pattern: /FedEx\s+Export\s+AgentFile/gi, replacement: 'NovaLogistics Export AgentFile' },
  
  // === PACKAGING ===
  { pattern: /FedEx\s+10kg\s+Box/gi, replacement: 'NovaLogistics 10kg Box' },
  { pattern: /FedEx\s+25kg\s+Box/gi, replacement: 'NovaLogistics 25kg Box' },
  { pattern: /FedEx\s+Envelope/gi, replacement: 'NovaLogistics Envelope' },
  { pattern: /FedEx\s+Pak/gi, replacement: 'NovaLogistics Pak' },
  { pattern: /FedEx\s+Clinical\s+Pak/gi, replacement: 'NovaLogistics Clinical Pak' },
  { pattern: /FedEx\s+Medium\s+Clinical\s+Box/gi, replacement: 'NovaLogistics Medium Clinical Box' },
  { pattern: /FedEx\s+Large\s+Clinical\s+Box/gi, replacement: 'NovaLogistics Large Clinical Box' },
  { pattern: /FedEx\s+UN\s+3373\s+Pak/gi, replacement: 'NovaLogistics UN 3373 Pak' },
  { pattern: /FedEx\s+Small\s+Box/gi, replacement: 'NovaLogistics Small Box' },
  { pattern: /FedEx\s+Medium\s+Box/gi, replacement: 'NovaLogistics Medium Box' },
  { pattern: /FedEx\s+Large\s+Box/gi, replacement: 'NovaLogistics Large Box' },
  { pattern: /FedEx\s+Extra\s+Large\s+Box/gi, replacement: 'NovaLogistics Extra Large Box' },
  { pattern: /FedEx\s+Tube/gi, replacement: 'NovaLogistics Tube' },
  { pattern: /FedEx\s+Temp-Assure/gi, replacement: 'NovaLogistics Temp-Assure' },
  
  // === ALERTS & FEATURES ===
  { pattern: /FedEx\s+Priority\s+Alert\s+Plus/gi, replacement: 'NovaLogistics Priority Alert Plus' },
  { pattern: /FedEx\s+Priority\s+Alert/gi, replacement: 'NovaLogistics Priority Alert' },
  { pattern: /FedEx\s+One\s+Rate/gi, replacement: 'NovaLogistics One Rate' },
  { pattern: /FedEx\s+Extra\s+Hours/gi, replacement: 'NovaLogistics Extra Hours' },
  { pattern: /FedEx\s+Retail\s+Rates/gi, replacement: 'NovaLogistics Retail Rates' },
  { pattern: /FedEx\s+Standard\s+List\s+Rates/gi, replacement: 'NovaLogistics Standard List Rates' },
  
  // === LOCATIONS ===
  { pattern: /FedEx\s+Ship\s+Center/gi, replacement: 'NovaLogistics Ship Center' },
  { pattern: /FedEx\s+Authorized\s+ShipCenter/gi, replacement: 'NovaLogistics Authorized ShipCenter' },
  { pattern: /FedEx\s+ShipSite/gi, replacement: 'NovaLogistics ShipSite' },
  { pattern: /FedEx\s+Drop\s+Box/gi, replacement: 'NovaLogistics Drop Box' },
  { pattern: /FedEx\s+Animal\s+Desk/gi, replacement: 'NovaLogistics Animal Desk' },
  
  // === DOCUMENTS ===
  { pattern: /FedEx\s+International\s+Air\s+Waybill/gi, replacement: 'NovaLogistics International Air Waybill' },
  { pattern: /FedEx\s+Expanded\s+Service\s+International\s+Air\s+Waybill/gi, replacement: 'NovaLogistics Expanded Service International Air Waybill' },
  { pattern: /FedEx\s+Service\s+Guide/gi, replacement: 'NovaLogistics Service Guide' },
  { pattern: /FedEx\s+Terms\s+and\s+Conditions/gi, replacement: 'NovaLogistics Terms and Conditions' },
  
  // === SPECIAL PROGRAMS ===
  { pattern: /FedEx\s+Packaging\s+Design\s+and\s+Development/gi, replacement: 'NovaLogistics Packaging Design and Development' },
  { pattern: /FedEx\s+Regulatory\s+Consulting/gi, replacement: 'NovaLogistics Regulatory Consulting' },
  { pattern: /FedEx\s+Packaging\s+Services/gi, replacement: 'NovaLogistics Packaging Services' },
  { pattern: /FedEx\s+Money-Back\s+Guarantee/gi, replacement: 'NovaLogistics Money-Back Guarantee' },
  
  // === GENERIC PATTERNS (ORDER MATTERS - APPLY LAST) ===
  { pattern: /FedEx\s+Express/gi, replacement: 'NovaLogistics Express' },
  { pattern: /FedEx\s+Customer\s+Service/gi, replacement: 'NovaLogistics Customer Service' },
  { pattern: /FedEx\s+International\s+Customer\s+Service/gi, replacement: 'NovaLogistics International Customer Service' },
];

/**
 * Phone number replacements - from Service Guide contact page
 */
const PHONE_REPLACEMENTS: Array<{ pattern: RegExp; replacement: string }> = [
  { pattern: /1\.?800\.?463\.?3339/g, replacement: '1.800.NOVALOG' },
  { pattern: /1\.?800\.?GoFedEx/gi, replacement: '1.800.NOVALOG' },
  { pattern: /1\.?800\.?399\.?5999/g, replacement: '1.800.NOVALOG' }, // SameDay
  { pattern: /1\.?800\.?332\.?0807/g, replacement: '1.800.NOVALOG' }, // Freight
  { pattern: /1\.?866\.?393\.?4585/g, replacement: '1.800.NOVALOG' }, // Freight
  { pattern: /1\.?800\.?762\.?3787/g, replacement: '1.800.NOVALOG' }, // Custom Critical
  { pattern: /1\.?800\.?249\.?2953/g, replacement: '1.800.NOVALOG' }, // Logistics
  { pattern: /1\.?800\.?238\.?0181/g, replacement: '1.800.NOVALOG' }, // Charters
  { pattern: /1\.?800\.?851\.?3336/g, replacement: '1.800.NOVALOG' }, // Regulatory
  { pattern: /1\.?800\.?633\.?7019/g, replacement: '1.800.NOVALOG' }, // Packaging
  { pattern: /1\.?800\.?238\.?4461/g, replacement: '1.800.NOVALOG' }, // TDD
  { pattern: /1\.?773\.?601\.?5880/g, replacement: '1.800.NOVALOG' }, // Animal Desk
  { pattern: /1\.?877\.?398\.?5851/g, replacement: '1.800.NOVALOG' }, // Express Freight
];

// ============================================================================
// BRAND MASKING CONFIGURATION
// ============================================================================

/**
 * Default brand masking configuration
 * Maps FedEx (source) to NovaLogistics (target)
 * Based on complete Service Guide 2024 analysis
 */
export const DEFAULT_BRAND_CONFIG: BrandMaskingConfig = {
  enabled: true,
  sourceCompany: 'FedEx',
  targetCompany: 'NovaLogistics',
  preserveUrls: false,
  preserveContactInfo: false,
  rules: [
    // All FedEx service mappings (most specific patterns first)
    ...FEDEX_SERVICE_MAPPINGS.map(({ pattern, replacement }) => ({
      original: pattern,
      replacement,
    })),
    
    // Phone number replacements
    ...PHONE_REPLACEMENTS.map(({ pattern, replacement }) => ({
      original: pattern,
      replacement,
    })),
    
    // Website/URL replacements
    {
      original: /fedex\.com\/en-us\/shipping/gi,
      replacement: 'novalogistics.com/shipping',
    },
    {
      original: /fedex\.com\/locate/gi,
      replacement: 'novalogistics.com/locations',
    },
    {
      original: /fedex\.com/gi,
      replacement: 'novalogistics.com',
    },
    
    // Email domain replacements
    {
      original: /@fedex\.com/gi,
      replacement: '@novalogistics.com',
    },
    
    // Trademark symbols
    {
      original: /FedEx®/gi,
      replacement: 'NovaLogistics®',
    },
    {
      original: /FedEx™/gi,
      replacement: 'NovaLogistics™',
    },
    
    // Company abbreviations
    {
      original: /\bFDX\b/g,
      replacement: 'NVL',
    },
    
    // Federal Express (full name)
    {
      original: /Federal\s+Express/gi,
      replacement: 'NovaLogistics',
    },
    
    // Generic FedEx (MUST BE LAST - catches remaining instances)
    {
      original: /\bFedEx\b/gi,
      replacement: 'NovaLogistics',
    },
  ],
};

// ============================================================================
// BRAND MASKING FUNCTIONS
// ============================================================================

/**
 * Apply brand masking to a single text string
 * 
 * @param text - The text to process
 * @param config - Brand masking configuration
 * @returns Brand-masked text
 * 
 * @example
 * ```typescript
 * const masked = applyBrandMasking(
 *   "Contact FedEx Customer Service at fedex.com",
 *   DEFAULT_BRAND_CONFIG
 * );
 * // Returns: "Contact NovaLogistics Customer Service at novalogistics.com"
 * ```
 */
export function applyBrandMasking(
  text: string,
  config: BrandMaskingConfig = DEFAULT_BRAND_CONFIG
): string {
  if (!config.enabled || !text) {
    return text;
  }

  let result = text;

  // Apply each rule in order
  for (const rule of config.rules) {
    // First apply context-specific rules (more specific patterns)
    if (rule.contextRules) {
      for (const contextRule of rule.contextRules) {
        result = result.replace(contextRule.context, contextRule.replacement);
      }
    }

    // Then apply the general rule
    result = result.replace(rule.original, rule.replacement);
  }

  return result;
}

/**
 * Apply brand masking to an array of text strings
 * 
 * @param texts - Array of texts to process
 * @param config - Brand masking configuration
 * @returns Array of brand-masked texts
 */
export function applyBrandMaskingBatch(
  texts: string[],
  config: BrandMaskingConfig = DEFAULT_BRAND_CONFIG
): string[] {
  return texts.map(text => applyBrandMasking(text, config));
}

/**
 * Apply brand masking to an object's string properties (recursive)
 * 
 * @param obj - Object with string properties to mask
 * @param config - Brand masking configuration
 * @returns Object with masked string properties
 */
export function applyBrandMaskingToObject<T extends Record<string, unknown>>(
  obj: T,
  config: BrandMaskingConfig = DEFAULT_BRAND_CONFIG
): T {
  const result = { ...obj } as Record<string, unknown>;

  for (const key of Object.keys(result)) {
    const value = result[key];

    if (typeof value === 'string') {
      result[key] = applyBrandMasking(value, config);
    } else if (Array.isArray(value)) {
      result[key] = value.map(item =>
        typeof item === 'string'
          ? applyBrandMasking(item, config)
          : typeof item === 'object' && item !== null
          ? applyBrandMaskingToObject(item as Record<string, unknown>, config)
          : item
      );
    } else if (typeof value === 'object' && value !== null) {
      result[key] = applyBrandMaskingToObject(value as Record<string, unknown>, config);
    }
  }

  return result as T;
}

/**
 * Check if text contains source brand references
 * 
 * @param text - Text to check
 * @param config - Brand masking configuration
 * @returns True if source brand is found
 */
export function containsSourceBrand(
  text: string,
  config: BrandMaskingConfig = DEFAULT_BRAND_CONFIG
): boolean {
  for (const rule of config.rules) {
    if (rule.original.test(text)) {
      return true;
    }
    // Reset regex lastIndex for global patterns
    rule.original.lastIndex = 0;
  }
  return false;
}

/**
 * Count source brand occurrences in text
 * 
 * @param text - Text to analyze
 * @param config - Brand masking configuration
 * @returns Count of source brand mentions
 */
export function countSourceBrandMentions(
  text: string,
  config: BrandMaskingConfig = DEFAULT_BRAND_CONFIG
): number {
  let count = 0;

  for (const rule of config.rules) {
    const matches = text.match(rule.original);
    if (matches) {
      count += matches.length;
    }
  }

  return count;
}

/**
 * Create a custom brand masking configuration
 * 
 * @param sourceCompany - Original company name
 * @param targetCompany - Target/white-label company name
 * @param additionalRules - Additional replacement rules
 * @returns Custom brand masking configuration
 * 
 * @example
 * ```typescript
 * const customConfig = createBrandConfig('UPS', 'FastShip', [
 *   { original: /ups\.com/gi, replacement: 'fastship.com' }
 * ]);
 * ```
 */
export function createBrandConfig(
  sourceCompany: string,
  targetCompany: string,
  additionalRules: BrandRule[] = []
): BrandMaskingConfig {
  // Create base rules from company names
  const baseRules: BrandRule[] = [
    {
      original: new RegExp(`\\b${escapeRegExp(sourceCompany)}\\b`, 'gi'),
      replacement: targetCompany,
    },
    {
      original: new RegExp(`${escapeRegExp(sourceCompany.toLowerCase())}\\.com`, 'gi'),
      replacement: `${targetCompany.toLowerCase().replace(/\s+/g, '')}.com`,
    },
    {
      original: new RegExp(`@${escapeRegExp(sourceCompany.toLowerCase())}\\.com`, 'gi'),
      replacement: `@${targetCompany.toLowerCase().replace(/\s+/g, '')}.com`,
    },
  ];

  return {
    enabled: true,
    sourceCompany,
    targetCompany,
    preserveUrls: false,
    preserveContactInfo: false,
    rules: [...baseRules, ...additionalRules],
  };
}

/**
 * Escape special regex characters in a string
 */
function escapeRegExp(string: string): string {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// ============================================================================
// VALIDATION AND TESTING
// ============================================================================

/**
 * Validate brand masking configuration
 * 
 * @param config - Configuration to validate
 * @returns Validation result with any issues found
 */
export function validateBrandConfig(config: BrandMaskingConfig): {
  valid: boolean;
  issues: string[];
} {
  const issues: string[] = [];

  if (!config.sourceCompany) {
    issues.push('Source company name is required');
  }

  if (!config.targetCompany) {
    issues.push('Target company name is required');
  }

  if (!config.rules || config.rules.length === 0) {
    issues.push('At least one brand rule is required');
  }

  for (let i = 0; i < config.rules.length; i++) {
    const rule = config.rules[i];
    if (!rule.original) {
      issues.push(`Rule ${i + 1}: Original pattern is required`);
    }
    if (!rule.replacement) {
      issues.push(`Rule ${i + 1}: Replacement text is required`);
    }
  }

  return {
    valid: issues.length === 0,
    issues,
  };
}

/**
 * Test brand masking with sample texts
 * 
 * @param config - Configuration to test
 * @returns Test results
 */
export function testBrandMasking(config: BrandMaskingConfig): {
  passed: boolean;
  testCases: Array<{
    input: string;
    output: string;
    containsSource: boolean;
  }>;
} {
  const testInputs = [
    `Contact ${config.sourceCompany} Customer Service for help.`,
    `Visit ${config.sourceCompany.toLowerCase()}.com for more information.`,
    `${config.sourceCompany} Express delivers within 1-2 days.`,
    `Send email to support@${config.sourceCompany.toLowerCase()}.com`,
    `The ${config.sourceCompany}® guarantee applies.`,
  ];

  const testCases = testInputs.map(input => {
    const output = applyBrandMasking(input, config);
    return {
      input,
      output,
      containsSource: containsSourceBrand(output, config),
    };
  });

  const passed = testCases.every(tc => !tc.containsSource);

  return { passed, testCases };
}

// ============================================================================
// VALIDATE BRAND MASKING (alias for external use)
// ============================================================================

/**
 * Validate that brand masking was applied correctly to text
 * Returns true if no source brand mentions remain
 */
export function validateBrandMasking(text: string, config: BrandMaskingConfig = DEFAULT_BRAND_CONFIG): boolean {
  return !containsSourceBrand(text, config);
}
