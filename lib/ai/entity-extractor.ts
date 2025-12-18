/**
 * Entity Extractor Module
 * 
 * Implements Named Entity Recognition (NER) for business entities.
 * Extracts Order IDs, tracking numbers, dates, and other identifiers
 * from customer messages using regex patterns and NLP heuristics.
 * 
 * This is the first step in the RAG pipeline - identifying what data
 * we need to retrieve before generating a response.
 * 
 * @module lib/ai/entity-extractor
 */

import { z } from 'zod';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

/**
 * Supported entity types for extraction
 */
export type EntityType = 
  | 'ORDER_ID'
  | 'TRACKING_NUMBER'
  | 'DATE'
  | 'PHONE_NUMBER'
  | 'EMAIL'
  | 'CURRENCY_AMOUNT';

/**
 * Confidence levels for extracted entities
 */
export type ConfidenceLevel = 'HIGH' | 'MEDIUM' | 'LOW';

/**
 * Represents a single extracted entity with metadata
 */
export interface ExtractedEntity {
  /** The type of entity detected */
  type: EntityType;
  /** The raw extracted value */
  value: string;
  /** Normalized/cleaned value for database lookup */
  normalizedValue: string;
  /** Confidence score (0-1) */
  confidence: number;
  /** Confidence level category */
  confidenceLevel: ConfidenceLevel;
  /** Position in original text */
  position: {
    start: number;
    end: number;
  };
  /** Original matched pattern */
  pattern: string;
}

/**
 * Result of entity extraction process
 */
export interface ExtractionResult {
  /** All entities found in the text */
  entities: ExtractedEntity[];
  /** Entities grouped by type for easy access */
  byType: Record<EntityType, ExtractedEntity[]>;
  /** Whether any high-confidence entities were found */
  hasHighConfidenceEntities: boolean;
  /** Primary order ID (if found) - most relevant for lookup */
  primaryOrderId: string | null;
  /** Processing metadata */
  metadata: {
    inputLength: number;
    processingTimeMs: number;
    patternsMatched: number;
  };
}

// ============================================================================
// EXTRACTION PATTERNS
// ============================================================================

/**
 * Regex patterns for entity extraction
 * Each pattern includes a confidence weight based on specificity
 */
const EXTRACTION_PATTERNS: Array<{
  type: EntityType;
  pattern: RegExp;
  confidenceWeight: number;
  normalizer: (match: string) => string;
  description: string;
}> = [
  // Order ID Patterns (High Priority)
  {
    type: 'ORDER_ID',
    pattern: /#?ORD[-_]?\d{3,10}/gi,
    confidenceWeight: 0.95,
    normalizer: (match) => {
      // Normalize: remove # and _, ensure hyphen between ORD and numbers
      const cleaned = match.replace(/[#]/g, '').toUpperCase();
      // If format is like ORD11011, add hyphen -> ORD-11011
      if (/^ORD\d/.test(cleaned)) {
        return cleaned.replace(/^ORD/, 'ORD-');
      }
      // If already has separator, normalize to hyphen
      return cleaned.replace(/[_]/, '-');
    },
    description: 'Standard order format: ORD-123, #ORD456, ORD11011'
  },
  //{
  //  type: 'ORDER_ID',
  //  pattern: /sipariş\s*(?:no|numarası?|#)?\s*[:.]?\s*(\d{4,12})/gi,
  //  confidenceWeight: 0.90,
  //  normalizer: (match) => {
  //    const num = match.match(/\d{4,12}/);
  //    return num ? `ORD-${num[0]}` : match;
  //  },
  //  description: 'Turkish order reference: sipariş no: 12345'
  //},
  {
    type: 'ORDER_ID',
    pattern: /order\s*(?:id|#|number|no)?[:.\s]*(\d{4,12})/gi,
    confidenceWeight: 0.88,
    normalizer: (match) => {
      const num = match.match(/\d{4,12}/);
      return num ? `ORD-${num[0]}` : match;
    },
    description: 'English order reference: order #12345'
  },
  {
    type: 'ORDER_ID',
    pattern: /\b[A-Z]{2,3}[-_]?\d{6,12}\b/g,
    confidenceWeight: 0.75,
    normalizer: (match) => match.replace(/[-_]/g, '-').toUpperCase(),
    description: 'Generic alphanumeric order: NV-123456'
  },
  
  // Tracking Number Patterns
  {
    type: 'TRACKING_NUMBER',
    pattern: /\b[A-Z]{2}\d{9}[A-Z]{2}\b/g, // International format
    confidenceWeight: 0.92,
    normalizer: (match) => match.toUpperCase(),
    description: 'International tracking: AB123456789TR'
  },
  //{
  //  type: 'TRACKING_NUMBER',
  //  pattern: /takip\s*(?:no|numarası?|kodu?)?\s*[:.]?\s*([A-Z0-9]{8,20})/gi,
  //  confidenceWeight: 0.88,
  //  normalizer: (match) => {
  //    const code = match.match(/[A-Z0-9]{8,20}/i);
  //    return code ? code[0].toUpperCase() : match;
  //  },
  //  description: 'Turkish tracking reference'
  //},
  {
    type: 'TRACKING_NUMBER',
    pattern: /tracking\s*(?:#|number|code)?[:.\s]*([A-Z0-9]{8,20})/gi,
    confidenceWeight: 0.85,
    normalizer: (match) => {
      const code = match.match(/[A-Z0-9]{8,20}/i);
      return code ? code[0].toUpperCase() : match;
    },
    description: 'English tracking reference'
  },

  // Date Patterns
  {
    type: 'DATE',
    pattern: /\b\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}\b/g,
    confidenceWeight: 0.80,
    normalizer: (match) => {
      // Normalize to ISO format if possible
      const parts = match.split(/[\/\-.]/);
      if (parts.length === 3) {
        const [d, m, y] = parts;
        const year = y.length === 2 ? `20${y}` : y;
        return `${year}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
      }
      return match;
    },
    description: 'Date format: DD/MM/YYYY or DD-MM-YY'
  },
  //{
  //  type: 'DATE',
  //  pattern: /\b\d{1,2}\s+(?:ocak|şubat|mart|nisan|mayıs|haziran|temmuz|ağustos|eylül|ekim|kasım|aralık)\s*\d{2,4}?\b/gi,
  //  confidenceWeight: 0.85,
  //  normalizer: (match) => match.toLowerCase(),
  //  description: 'Turkish month names: 5 Aralık 2024'
  //},

  // Phone Number Patterns
  //{
  //  type: 'PHONE_NUMBER',
  //  pattern: /(?:\+90|0)?[\s.-]?5\d{2}[\s.-]?\d{3}[\s.-]?\d{2}[\s.-]?\d{2}/g,
  //  confidenceWeight: 0.90,
  //  normalizer: (match) => match.replace(/[\s.-]/g, '').replace(/^0/, '+90'),
  //  description: 'Turkish mobile: 0532 123 45 67'
  //},

  // Email Patterns
  {
    type: 'EMAIL',
    pattern: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g,
    confidenceWeight: 0.95,
    normalizer: (match) => match.toLowerCase(),
    description: 'Email address'
  },

  // Currency Amount Patterns
  //{
  //  type: 'CURRENCY_AMOUNT',
  //  pattern: /(?:₺|TL|TRY)\s*[\d.,]+|\d+[.,]?\d*\s*(?:₺|TL|TRY|lira)/gi,
  //  confidenceWeight: 0.85,
  //  normalizer: (match) => {
  //    const amount = match.replace(/[^\d.,]/g, '').replace(',', '.');
  //    return `${parseFloat(amount).toFixed(2)} TRY`;
  //  },
  //  description: 'Turkish Lira amounts'
  //},
];

// ============================================================================
// CORE EXTRACTION FUNCTIONS
// ============================================================================

/**
 * Calculate confidence level from numeric score
 */
function getConfidenceLevel(score: number): ConfidenceLevel {
  if (score >= 0.85) return 'HIGH';
  if (score >= 0.65) return 'MEDIUM';
  return 'LOW';
}

/**
 * Extract all entities from a given text
 * 
 * @param text - The input text to analyze
 * @returns ExtractionResult with all found entities and metadata
 * 
 * @example
 * const result = extractEntities("Sipariş no: ORD-12345 nerede?");
 * console.log(result.primaryOrderId); // "ORD-12345"
 */
export function extractEntities(text: string): ExtractionResult {
  const startTime = performance.now();
  const entities: ExtractedEntity[] = [];
  const seenValues = new Set<string>(); // Prevent duplicates
  let patternsMatched = 0;

  // Apply each pattern
  for (const patternConfig of EXTRACTION_PATTERNS) {
    const { type, pattern, confidenceWeight, normalizer } = patternConfig;
    
    // Reset regex state
    pattern.lastIndex = 0;
    
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(text)) !== null) {
      const rawValue = match[0];
      const normalizedValue = normalizer(rawValue);
      
      // Skip duplicates based on normalized value
      const dedupKey = `${type}:${normalizedValue}`;
      if (seenValues.has(dedupKey)) continue;
      seenValues.add(dedupKey);
      
      patternsMatched++;
      
      // Calculate position-adjusted confidence
      // Entities at the beginning of text are often more relevant
      const positionBonus = match.index < 50 ? 0.05 : 0;
      const finalConfidence = Math.min(confidenceWeight + positionBonus, 1.0);
      
      entities.push({
        type,
        value: rawValue,
        normalizedValue,
        confidence: finalConfidence,
        confidenceLevel: getConfidenceLevel(finalConfidence),
        position: {
          start: match.index,
          end: match.index + rawValue.length,
        },
        pattern: patternConfig.description,
      });
    }
  }

  // Sort by confidence (descending)
  entities.sort((a, b) => b.confidence - a.confidence);

  // Group by type
  const byType: Record<EntityType, ExtractedEntity[]> = {
    ORDER_ID: [],
    TRACKING_NUMBER: [],
    DATE: [],
    PHONE_NUMBER: [],
    EMAIL: [],
    CURRENCY_AMOUNT: [],
  };

  for (const entity of entities) {
    byType[entity.type].push(entity);
  }

  // Determine primary order ID (highest confidence ORDER_ID)
  const primaryOrderId = byType.ORDER_ID.length > 0 
    ? byType.ORDER_ID[0].normalizedValue 
    : null;

  const processingTimeMs = performance.now() - startTime;

  return {
    entities,
    byType,
    hasHighConfidenceEntities: entities.some(e => e.confidenceLevel === 'HIGH'),
    primaryOrderId,
    metadata: {
      inputLength: text.length,
      processingTimeMs,
      patternsMatched,
    },
  };
}

/**
 * Quick extraction for Order IDs only (optimized for common case)
 * 
 * @param text - The input text to analyze
 * @returns Array of extracted order IDs (normalized)
 */
export function extractOrderIds(text: string): string[] {
  const result = extractEntities(text);
  return result.byType.ORDER_ID.map(e => e.normalizedValue);
}

/**
 * Check if text likely contains an order reference
 * Useful for quick pre-filtering before full extraction
 * 
 * @param text - The input text to check
 * @returns Boolean indicating likelihood of order reference
 */
export function hasOrderReference(text: string): boolean {
  const orderKeywords = [
    /sipariş/i,
    /order/i,
    /takip/i,
    /tracking/i,
    /kargo/i,
    /paket/i,
    /teslimat/i,
    /ORD[-_]?\d/i,
    /#\d{4,}/,
  ];

  return orderKeywords.some(pattern => pattern.test(text));
}

// ============================================================================
// VALIDATION SCHEMAS
// ============================================================================

/**
 * Zod schema for entity validation
 */
export const ExtractedEntitySchema = z.object({
  type: z.enum(['ORDER_ID', 'TRACKING_NUMBER', 'DATE', 'PHONE_NUMBER', 'EMAIL', 'CURRENCY_AMOUNT']),
  value: z.string(),
  normalizedValue: z.string(),
  confidence: z.number().min(0).max(1),
  confidenceLevel: z.enum(['HIGH', 'MEDIUM', 'LOW']),
  position: z.object({
    start: z.number(),
    end: z.number(),
  }),
  pattern: z.string(),
});

export const ExtractionResultSchema = z.object({
  entities: z.array(ExtractedEntitySchema),
  hasHighConfidenceEntities: z.boolean(),
  primaryOrderId: z.string().nullable(),
  metadata: z.object({
    inputLength: z.number(),
    processingTimeMs: z.number(),
    patternsMatched: z.number(),
  }),
});

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Format extraction result for logging
 */
export function formatExtractionSummary(result: ExtractionResult): string {
  const lines = [
    `📊 Entity Extraction Summary`,
    `├─ Total Entities: ${result.entities.length}`,
    `├─ High Confidence: ${result.entities.filter(e => e.confidenceLevel === 'HIGH').length}`,
    `├─ Primary Order ID: ${result.primaryOrderId || 'None'}`,
    `├─ Processing Time: ${result.metadata.processingTimeMs.toFixed(2)}ms`,
    `└─ Patterns Matched: ${result.metadata.patternsMatched}`,
  ];

  if (result.entities.length > 0) {
    lines.push('', 'Entities Found:');
    for (const entity of result.entities.slice(0, 5)) {
      lines.push(`  • [${entity.type}] "${entity.normalizedValue}" (${(entity.confidence * 100).toFixed(0)}%)`);
    }
    if (result.entities.length > 5) {
      lines.push(`  ... and ${result.entities.length - 5} more`);
    }
  }

  return lines.join('\n');
}
