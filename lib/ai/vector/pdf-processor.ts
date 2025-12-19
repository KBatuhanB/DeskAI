/**
 * PDF Document Processor
 * 
 * Intelligent PDF processing with table-aware chunking strategy.
 * Designed to handle complex logistics service guides with:
 * - Structured price tables
 * - Zone/region maps
 * - Legal/policy text
 * - Multi-column layouts
 * 
 * Chunking Strategy:
 * ┌─────────────────────────────────────────────────────────────────────┐
 * │                     PDF CHUNKING STRATEGY                           │
 * ├─────────────────────────────────────────────────────────────────────┤
 * │                                                                     │
 * │  1. STRUCTURE DETECTION                                             │
 * │     ├── Headers/Sections → Create hierarchy                         │
 * │     ├── Tables → Preserve as atomic units                           │
 * │     ├── Lists → Keep bullet points together                         │
 * │     └── Paragraphs → Standard text chunking                         │
 * │                                                                     │
 * │  2. TABLE HANDLING (Critical for pricing/zones)                     │
 * │     ├── Detect table boundaries                                     │
 * │     ├── Extract column headers                                      │
 * │     ├── Convert to structured format                                │
 * │     └── Create row-based chunks with context                        │
 * │                                                                     │
 * │  3. SEMANTIC CHUNKING                                               │
 * │     ├── Respect sentence boundaries                                 │
 * │     ├── Maintain topic coherence                                    │
 * │     ├── Include overlap for context                                 │
 * │     └── Attach metadata for filtering                               │
 * │                                                                     │
 * │  4. METADATA EXTRACTION                                             │
 * │     ├── Page numbers                                                │
 * │     ├── Section/chapter names                                       │
 * │     ├── Content type classification                                 │
 * │     └── Keywords and topics                                         │
 * │                                                                     │
 * └─────────────────────────────────────────────────────────────────────┘
 * 
 * NOTE: This module provides the processing logic. Actual PDF parsing
 * requires a PDF library (pdf-parse, pdfjs-dist, etc.) to be installed.
 * 
 * @module lib/ai/vector/pdf-processor
 */

import {
  DocumentChunk,
  ChunkContentType,
  ChunkMetadata,
  PDFProcessingOptions,
  PDFProcessingResult,
} from './types';
import { estimateTokenCount } from './embeddings';
import crypto from 'crypto';

// Helper function to generate UUID
function generateUUID(): string {
  return crypto.randomUUID();
}

// ============================================================================
// CONFIGURATION
// ============================================================================

/**
 * Default PDF processing options
 */
export const DEFAULT_PDF_OPTIONS: PDFProcessingOptions = {
  targetChunkSize: 512,    // Tokens per chunk (optimal for embeddings)
  chunkOverlap: 50,        // Token overlap between chunks
  preserveTables: true,    // Keep tables as atomic units
  extractHeadings: true,   // Create separate heading chunks
  detectLists: true,       // Detect and handle lists
  minChunkSize: 50,        // Skip chunks smaller than this
  language: 'en',
  baseMetadata: {
    category: 'service-guide',
    language: 'en',
    importanceScore: 5,
  },
};

/**
 * Patterns for detecting content types
 */
const CONTENT_PATTERNS = {
  // Table detection patterns
  table: {
    rowDelimiter: /^\s*\|.*\|.*$/gm,
    headerSeparator: /^\s*[\-\|]+\s*$/,
    columnPattern: /\t|\s{2,}|\|/,
    pricePattern: /\$[\d,]+\.?\d*|\d+\.\d{2}/,
    zonePattern: /zone\s*\d+|area\s*\d+/gi,
  },
  // List detection patterns
  list: {
    bullet: /^[\s]*[•\-\*\+]\s+/m,
    numbered: /^[\s]*\d+[\.\)]\s+/m,
    letter: /^[\s]*[a-zA-Z][\.\)]\s+/m,
  },
  // Heading detection patterns
  heading: {
    allCaps: /^[A-Z][A-Z\s\d\-]+$/,
    numbered: /^\d+(\.\d+)*\s+[A-Z]/,
    titleCase: /^(?:[A-Z][a-z]+\s*)+$/,
  },
  // Legal text patterns
  legal: {
    disclaimer: /disclaimer|terms|conditions|liability|warranty/i,
    copyright: /©|copyright|all rights reserved/i,
    regulatory: /regulation|compliance|requirement/i,
  },
};

// ============================================================================
// TEXT EXTRACTION SIMULATION
// ============================================================================

/**
 * Simulated page content structure
 * In production, this would come from pdf-parse or similar library
 */
export interface ExtractedPage {
  pageNumber: number;
  text: string;
  tables?: ExtractedTable[];
}

export interface ExtractedTable {
  headers: string[];
  rows: string[][];
  pageNumber: number;
  position: { top: number; left: number };
}

// ============================================================================
// MAIN PROCESSING FUNCTIONS
// ============================================================================

/**
 * Process PDF content into embedding-ready chunks
 * 
 * @param pages - Extracted page content (from PDF library)
 * @param documentId - Unique identifier for the document
 * @param documentName - Human-readable document name
 * @param options - Processing options
 * @returns Processing result with chunks and statistics
 * 
 * @example
 * ```typescript
 * // After extracting pages with pdf-parse
 * const result = await processPDFContent(
 *   extractedPages,
 *   'service-guide-2024',
 *   'NovaLogistics Service Guide 2024',
 *   { preserveTables: true }
 * );
 * console.log(`Created ${result.chunks.length} chunks`);
 * ```
 */
export function processPDFContent(
  pages: ExtractedPage[],
  documentId: string,
  documentName: string,
  options: Partial<PDFProcessingOptions> = {}
): PDFProcessingResult {
  const startTime = Date.now();
  const opts = { ...DEFAULT_PDF_OPTIONS, ...options };
  
  const chunks: DocumentChunk[] = [];
  const errors: Array<{ page: number; error: string }> = [];
  let sequenceNumber = 0;

  // Track statistics
  const stats = {
    totalPages: pages.length,
    totalChunks: 0,
    totalTokens: 0,
    tableChunks: 0,
    textChunks: 0,
    listChunks: 0,
    processingTimeMs: 0,
  };

  // Process each page
  for (const page of pages) {
    try {
      const pageChunks = processPage(
        page,
        documentId,
        documentName,
        opts,
        sequenceNumber
      );

      for (const chunk of pageChunks) {
        chunks.push(chunk);
        sequenceNumber++;
        stats.totalTokens += chunk.tokenCount;

        // Track by content type
        switch (chunk.contentType) {
          case 'TABLE':
            stats.tableChunks++;
            break;
          case 'LIST':
            stats.listChunks++;
            break;
          default:
            stats.textChunks++;
        }
      }
    } catch (error) {
      errors.push({
        page: page.pageNumber,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  stats.totalChunks = chunks.length;
  stats.processingTimeMs = Date.now() - startTime;

  return {
    chunks,
    stats,
    errors,
    documentMetadata: {
      title: documentName,
      pageCount: pages.length,
    },
  };
}

/**
 * Process a single page into chunks
 */
function processPage(
  page: ExtractedPage,
  documentId: string,
  documentName: string,
  options: PDFProcessingOptions,
  startSequence: number
): DocumentChunk[] {
  const chunks: DocumentChunk[] = [];
  let sequence = startSequence;

  // Detect current section name from headings
  const sectionName = detectSectionName(page.text);

  // Process tables first (if present and preservation enabled)
  if (options.preserveTables && page.tables && page.tables.length > 0) {
    for (const table of page.tables) {
      const tableChunks = processTable(
        table,
        documentId,
        documentName,
        page.pageNumber,
        sectionName,
        sequence,
        options
      );
      chunks.push(...tableChunks);
      sequence += tableChunks.length;
    }
  }

  // Process remaining text content
  const textContent = removeTableContent(page.text, page.tables);
  const textChunks = processText(
    textContent,
    documentId,
    documentName,
    page.pageNumber,
    sectionName,
    sequence,
    options
  );
  chunks.push(...textChunks);

  return chunks;
}

/**
 * Process a table into chunks
 * Tables are handled specially to preserve structure
 */
function processTable(
  table: ExtractedTable,
  documentId: string,
  documentName: string,
  pageNumber: number,
  sectionName: string,
  startSequence: number,
  options: PDFProcessingOptions
): DocumentChunk[] {
  const chunks: DocumentChunk[] = [];
  let sequence = startSequence;

  // Detect table type
  const hasPricing = table.rows.some(row =>
    row.some(cell => CONTENT_PATTERNS.table.pricePattern.test(cell))
  );
  const hasZones = table.headers.some(h => 
    CONTENT_PATTERNS.table.zonePattern.test(h)
  );

  // Create table header context
  const headerContext = `Table: ${table.headers.join(' | ')}`;

  // Strategy: Create one chunk per logical row group
  // For small tables, keep whole table as one chunk
  // For large tables, split into row groups with header context

  const maxRowsPerChunk = 10; // Adjust based on target chunk size
  const rowGroups = chunkArray(table.rows, maxRowsPerChunk);

  for (let i = 0; i < rowGroups.length; i++) {
    const rowGroup = rowGroups[i];
    
    // Build chunk content with header context
    const content = [
      headerContext,
      '---',
      ...rowGroup.map(row => row.join(' | ')),
    ].join('\n');

    const tokenCount = estimateTokenCount(content);

    if (tokenCount < options.minChunkSize) {
      continue; // Skip tiny chunks
    }

    const chunk: DocumentChunk = {
      id: generateChunkId(),
      documentId,
      documentName,
      pageNumber,
      sectionName,
      content,
      contentType: 'TABLE',
      tokenCount,
      sequenceNumber: sequence++,
      metadata: {
        ...options.baseMetadata,
        category: options.baseMetadata?.category || 'table-data',
        keywords: extractTableKeywords(table),
        hasPricingInfo: hasPricing,
        hasZoneInfo: hasZones,
        hasLegalInfo: false,
        hasTableData: true,
        language: options.language,
        importanceScore: hasPricing || hasZones ? 8 : 6,
        serviceTypes: detectServiceTypes(content),
      },
      createdAt: new Date(),
    };

    chunks.push(chunk);
  }

  return chunks;
}

/**
 * Process text content into semantic chunks
 */
function processText(
  text: string,
  documentId: string,
  documentName: string,
  pageNumber: number,
  sectionName: string,
  startSequence: number,
  options: PDFProcessingOptions
): DocumentChunk[] {
  const chunks: DocumentChunk[] = [];
  let sequence = startSequence;

  // Split into paragraphs
  const paragraphs = text.split(/\n\s*\n/).filter(p => p.trim().length > 0);

  let currentChunk = '';
  let currentTokens = 0;

  for (const paragraph of paragraphs) {
    const paragraphTokens = estimateTokenCount(paragraph);
    const contentType = detectContentType(paragraph);

    // Handle headings separately if enabled
    if (options.extractHeadings && contentType === 'HEADING') {
      // Flush current chunk
      if (currentChunk.trim()) {
        chunks.push(createTextChunk(
          currentChunk,
          documentId,
          documentName,
          pageNumber,
          sectionName,
          sequence++,
          options
        ));
        currentChunk = '';
        currentTokens = 0;
      }

      // Create heading chunk (usually small but important)
      chunks.push(createTextChunk(
        paragraph,
        documentId,
        documentName,
        pageNumber,
        sectionName,
        sequence++,
        options,
        'HEADING'
      ));
      continue;
    }

    // Handle lists as atomic units if enabled
    if (options.detectLists && contentType === 'LIST') {
      // Flush current chunk
      if (currentChunk.trim()) {
        chunks.push(createTextChunk(
          currentChunk,
          documentId,
          documentName,
          pageNumber,
          sectionName,
          sequence++,
          options
        ));
        currentChunk = '';
        currentTokens = 0;
      }

      // Create list chunk
      chunks.push(createTextChunk(
        paragraph,
        documentId,
        documentName,
        pageNumber,
        sectionName,
        sequence++,
        options,
        'LIST'
      ));
      continue;
    }

    // Would adding this paragraph exceed target size?
    if (currentTokens + paragraphTokens > options.targetChunkSize) {
      // Flush current chunk
      if (currentChunk.trim()) {
        chunks.push(createTextChunk(
          currentChunk,
          documentId,
          documentName,
          pageNumber,
          sectionName,
          sequence++,
          options
        ));
      }

      // Start new chunk with overlap
      const overlapText = getOverlapText(currentChunk, options.chunkOverlap);
      currentChunk = overlapText + paragraph;
      currentTokens = estimateTokenCount(currentChunk);
    } else {
      // Add to current chunk
      currentChunk += (currentChunk ? '\n\n' : '') + paragraph;
      currentTokens += paragraphTokens;
    }
  }

  // Flush final chunk
  if (currentChunk.trim() && estimateTokenCount(currentChunk) >= options.minChunkSize) {
    chunks.push(createTextChunk(
      currentChunk,
      documentId,
      documentName,
      pageNumber,
      sectionName,
      sequence++,
      options
    ));
  }

  return chunks;
}

/**
 * Create a text chunk with metadata
 */
function createTextChunk(
  content: string,
  documentId: string,
  documentName: string,
  pageNumber: number,
  sectionName: string,
  sequenceNumber: number,
  options: PDFProcessingOptions,
  contentTypeOverride?: ChunkContentType
): DocumentChunk {
  const contentType = contentTypeOverride || detectContentType(content);
  const tokenCount = estimateTokenCount(content);

  return {
    id: generateChunkId(),
    documentId,
    documentName,
    pageNumber,
    sectionName,
    content,
    contentType,
    tokenCount,
    sequenceNumber,
    metadata: {
      ...options.baseMetadata,
      category: options.baseMetadata?.category || detectCategory(content),
      keywords: extractKeywords(content),
      hasPricingInfo: CONTENT_PATTERNS.table.pricePattern.test(content),
      hasZoneInfo: CONTENT_PATTERNS.table.zonePattern.test(content),
      hasLegalInfo: CONTENT_PATTERNS.legal.disclaimer.test(content) ||
                    CONTENT_PATTERNS.legal.regulatory.test(content),
      hasTableData: false,
      language: options.language,
      importanceScore: calculateImportanceScore(content, contentType),
      serviceTypes: detectServiceTypes(content),
    },
    createdAt: new Date(),
  };
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Detect content type from text patterns
 */
function detectContentType(text: string): ChunkContentType {
  const trimmed = text.trim();

  // Check for heading
  if (trimmed.length < 100) {
    if (CONTENT_PATTERNS.heading.allCaps.test(trimmed) ||
        CONTENT_PATTERNS.heading.numbered.test(trimmed)) {
      return 'HEADING';
    }
  }

  // Check for list
  if (CONTENT_PATTERNS.list.bullet.test(trimmed) ||
      CONTENT_PATTERNS.list.numbered.test(trimmed)) {
    return 'LIST';
  }

  // Check for legal/disclaimer
  if (CONTENT_PATTERNS.legal.disclaimer.test(trimmed) ||
      CONTENT_PATTERNS.legal.regulatory.test(trimmed)) {
    return 'LEGAL';
  }

  // Check for procedure/steps
  if (/step\s*\d|^\d+\.\s+/i.test(trimmed)) {
    return 'PROCEDURE';
  }

  // Default to text
  return 'TEXT';
}

/**
 * Detect section name from text (look for headings)
 */
function detectSectionName(text: string): string {
  const lines = text.split('\n').slice(0, 5); // Check first 5 lines
  
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.length > 0 && trimmed.length < 100) {
      if (CONTENT_PATTERNS.heading.allCaps.test(trimmed) ||
          CONTENT_PATTERNS.heading.numbered.test(trimmed)) {
        return trimmed;
      }
    }
  }

  return 'General';
}

/**
 * Detect content category
 */
function detectCategory(text: string): string {
  const lower = text.toLowerCase();

  if (/price|rate|cost|fee|charge/.test(lower)) return 'pricing';
  if (/zone|area|region|coverage/.test(lower)) return 'zones';
  if (/policy|term|condition|return|refund/.test(lower)) return 'policies';
  if (/service|option|feature/.test(lower)) return 'services';
  if (/prohibit|restrict|dangerous|hazard/.test(lower)) return 'restrictions';
  if (/weight|dimension|size|limit/.test(lower)) return 'specifications';
  
  return 'general';
}

/**
 * Extract keywords from text
 */
function extractKeywords(text: string): string[] {
  const keywords = new Set<string>();
  const lower = text.toLowerCase();

  // Service types
  const servicePatterns = [
    'express', 'ground', 'freight', 'overnight', 'same day',
    'next day', 'economy', 'priority', 'international', 'domestic'
  ];
  for (const pattern of servicePatterns) {
    if (lower.includes(pattern)) keywords.add(pattern);
  }

  // Policy terms
  const policyPatterns = [
    'return', 'refund', 'claim', 'insurance', 'guarantee',
    'liability', 'disclaimer', 'prohibited', 'restricted'
  ];
  for (const pattern of policyPatterns) {
    if (lower.includes(pattern)) keywords.add(pattern);
  }

  // Pricing terms
  const pricingPatterns = [
    'price', 'rate', 'fee', 'surcharge', 'discount', 'cost'
  ];
  for (const pattern of pricingPatterns) {
    if (lower.includes(pattern)) keywords.add(pattern);
  }

  return Array.from(keywords);
}

/**
 * Extract keywords from table
 */
function extractTableKeywords(table: ExtractedTable): string[] {
  const keywords = new Set<string>();

  // Add header keywords
  for (const header of table.headers) {
    const lower = header.toLowerCase();
    if (lower.includes('zone')) keywords.add('zone');
    if (lower.includes('weight')) keywords.add('weight');
    if (lower.includes('price') || lower.includes('rate')) keywords.add('pricing');
    if (lower.includes('service')) keywords.add('service');
  }

  return Array.from(keywords);
}

/**
 * Detect service types mentioned in text
 */
function detectServiceTypes(text: string): string[] {
  const services: string[] = [];
  const lower = text.toLowerCase();

  const serviceMap: Record<string, string> = {
    'express': 'Express',
    'ground': 'Ground',
    'freight': 'Freight',
    'overnight': 'Overnight',
    'same day': 'Same Day',
    'next day': 'Next Day',
    'international': 'International',
    'home delivery': 'Home Delivery',
    'economy': 'Economy',
    'priority': 'Priority',
  };

  for (const [pattern, service] of Object.entries(serviceMap)) {
    if (lower.includes(pattern)) {
      services.push(service);
    }
  }

  return services;
}

/**
 * Calculate importance score based on content
 */
function calculateImportanceScore(text: string, contentType: ChunkContentType): number {
  let score = 5; // Base score

  // Content type adjustments
  if (contentType === 'TABLE') score += 2;
  if (contentType === 'LEGAL') score += 1;
  if (contentType === 'HEADING') score += 1;

  // Content adjustments
  if (CONTENT_PATTERNS.table.pricePattern.test(text)) score += 2;
  if (CONTENT_PATTERNS.table.zonePattern.test(text)) score += 1;
  if (/prohibit|restrict|dangerous/i.test(text)) score += 2;

  return Math.min(10, score);
}

/**
 * Get overlap text from end of chunk
 */
function getOverlapText(text: string, overlapTokens: number): string {
  if (!text || overlapTokens <= 0) return '';

  const sentences = text.split(/[.!?]+\s+/);
  let overlap = '';
  let tokens = 0;

  // Take sentences from end until we hit overlap target
  for (let i = sentences.length - 1; i >= 0 && tokens < overlapTokens; i--) {
    const sentence = sentences[i].trim();
    if (sentence) {
      overlap = sentence + '. ' + overlap;
      tokens += estimateTokenCount(sentence);
    }
  }

  return overlap.trim() ? overlap.trim() + '\n\n' : '';
}

/**
 * Remove table content from text (tables handled separately)
 */
function removeTableContent(text: string, tables?: ExtractedTable[]): string {
  // Simplified: In production, use actual table positions
  // For now, remove lines that look like table rows
  return text.split('\n')
    .filter(line => !CONTENT_PATTERNS.table.rowDelimiter.test(line))
    .join('\n');
}

/**
 * Generate unique chunk ID
 */
function generateChunkId(): string {
  return `chunk_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Split array into chunks
 */
function chunkArray<T>(array: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }
  return chunks;
}

// Export PDF_PROCESSING_CONFIG as alias for DEFAULT_PDF_OPTIONS
export const PDF_PROCESSING_CONFIG = DEFAULT_PDF_OPTIONS;
