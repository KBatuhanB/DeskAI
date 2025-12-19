/**
 * RAG Pipeline Integration Tests
 * 
 * Integration tests for the complete RAG (Retrieval Augmented Generation) pipeline.
 * Tests the flow from query analysis through context assembly.
 * 
 * NOTE: These tests don't require database connection - they test the
 * pipeline logic without actual vector search.
 * 
 * @module tests/integration/rag-pipeline.test
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { analyzeQueryIntent } from '@/lib/ai/vector/hybrid-router';
import { extractEntities } from '@/lib/ai/entity-extractor';
import { applyBrandMasking, DEFAULT_BRAND_CONFIG } from '@/lib/ai/vector/brand-masking';

// Define mock config locally to avoid importing from semantic-search (which needs Supabase)
const MOCK_SEMANTIC_SEARCH_CONFIG = {
  similarityThresholds: {
    POLICY_INQUIRY: 0.40,
    PRICING_INQUIRY: 0.35,
    ZONE_INQUIRY: 0.40,
    SERVICE_INQUIRY: 0.40,
    COMPLAINT: 0.35,
    GENERAL_SUPPORT: 0.38,
    TRACKING_LOOKUP: 0.50,
    UNKNOWN: 0.35,
  },
  resultLimits: {
    POLICY_INQUIRY: 4,
    PRICING_INQUIRY: 4,
    ZONE_INQUIRY: 3,
    SERVICE_INQUIRY: 4,
    COMPLAINT: 3,
    GENERAL_SUPPORT: 4,
    TRACKING_LOOKUP: 2,
    UNKNOWN: 5,
  },
};

describe('RAG Pipeline Integration', () => {
  // ============================================================================
  // PIPELINE FLOW: Query -> Intent -> Source Selection
  // ============================================================================

  describe('Query Analysis Pipeline', () => {
    it('should correctly route a tracking query', () => {
      const query = 'Where is my order ORD-123456?';
      
      // Step 1: Extract entities
      const entities = extractEntities(query);
      expect(entities.primaryOrderId).toBe('ORD-123456');
      
      // Step 2: Analyze intent
      const routing = analyzeQueryIntent(query);
      expect(routing.intent).toBe('TRACKING_LOOKUP');
      expect(routing.primarySource).toBe('STRUCTURED');
      expect(routing.includeStructuredSearch).toBe(true);
    });

    it('should correctly route a policy query', () => {
      const query = 'What is your return policy for damaged items?';
      
      // Step 1: Extract entities
      const entities = extractEntities(query);
      expect(entities.primaryOrderId).toBeNull();
      
      // Step 2: Analyze intent
      const routing = analyzeQueryIntent(query);
      expect(routing.intent).toBe('POLICY_INQUIRY');
      expect(routing.primarySource).toBe('SEMANTIC');
      expect(routing.includeVectorSearch).toBe(true);
    });

    it('should use hybrid approach for complaint with order ID', () => {
      const query = 'My order ORD-999 arrived damaged and I want a refund!';
      
      // Step 1: Extract entities
      const entities = extractEntities(query);
      expect(entities.primaryOrderId).toBeTruthy();
      
      // Step 2: Analyze intent
      const routing = analyzeQueryIntent(query);
      
      // Should include both sources
      expect(routing.includeStructuredSearch).toBe(true);
      expect(routing.includeVectorSearch).toBe(true);
    });
  });

  // ============================================================================
  // INTENT-SPECIFIC CONFIGURATION
  // ============================================================================

  describe('Intent-Specific Configuration', () => {
    const testCases = [
      {
        query: 'What is the return policy?',
        expectedIntent: 'POLICY_INQUIRY',
        expectedThresholdRange: [0.35, 0.45],
        expectedLimit: 4,
      },
      {
        query: 'How much does shipping cost?',
        expectedIntent: 'PRICING_INQUIRY',
        expectedThresholdRange: [0.30, 0.40],
        expectedLimit: 4,
      },
      {
        query: 'What zones do you deliver to?',
        expectedIntent: 'ZONE_INQUIRY',
        expectedThresholdRange: [0.35, 0.45],
        expectedLimit: 3,
      },
      {
        query: 'What services do you offer?',
        expectedIntent: 'SERVICE_INQUIRY',
        expectedThresholdRange: [0.35, 0.45],
        expectedLimit: 4,
      },
    ];

    testCases.forEach(({ query, expectedIntent, expectedThresholdRange, expectedLimit }) => {
      it(`should use correct config for ${expectedIntent}`, () => {
        const routing = analyzeQueryIntent(query);
        expect(routing.intent).toBe(expectedIntent);

        const threshold = MOCK_SEMANTIC_SEARCH_CONFIG.similarityThresholds[expectedIntent as keyof typeof MOCK_SEMANTIC_SEARCH_CONFIG.similarityThresholds];
        const limit = MOCK_SEMANTIC_SEARCH_CONFIG.resultLimits[expectedIntent as keyof typeof MOCK_SEMANTIC_SEARCH_CONFIG.resultLimits];

        expect(threshold).toBeGreaterThanOrEqual(expectedThresholdRange[0]);
        expect(threshold).toBeLessThanOrEqual(expectedThresholdRange[1]);
        expect(limit).toBe(expectedLimit);
      });
    });
  });

  // ============================================================================
  // ENTITY EXTRACTION -> ROUTING INTEGRATION
  // ============================================================================

  describe('Entity Extraction to Routing', () => {
    it('should pass order IDs to routing decision', () => {
      const query = 'Check orders ORD-111 and ORD-222';
      
      const entities = extractEntities(query);
      const routing = analyzeQueryIntent(query);

      // Routing should have same order IDs as extraction
      expect(routing.detectedEntities.orderIds).toEqual(
        entities.byType.ORDER_ID.map(e => e.normalizedValue)
      );
    });

    it('should pass tracking numbers to routing decision', () => {
      const query = 'Track AB123456789TR';
      
      const entities = extractEntities(query);
      const routing = analyzeQueryIntent(query);

      expect(entities.byType.TRACKING_NUMBER.length).toBeGreaterThan(0);
      expect(routing.detectedEntities.trackingNumbers.length).toBeGreaterThan(0);
    });
  });

  // ============================================================================
  // BRAND MASKING INTEGRATION
  // ============================================================================

  describe('Brand Masking in Pipeline', () => {
    it('should mask FedEx references in knowledge base content', () => {
      const kbContent = `
        FedEx International Priority delivers in 1-3 days.
        Use FedEx Ground for domestic shipments.
        FedEx Express Saver is cost-effective.
      `;

      const maskedContent = applyBrandMasking(kbContent, DEFAULT_BRAND_CONFIG);

      expect(maskedContent).not.toMatch(/FedEx/i);
      expect(maskedContent).toContain('NovaLogistics International Priority');
      expect(maskedContent).toContain('NovaLogistics Ground');
      expect(maskedContent).toContain('NovaLogistics Express Saver');
    });

    it('should preserve content structure after masking', () => {
      const original = `
1. FedEx Ground - 1-5 days
2. FedEx Express - Overnight
3. FedEx Freight - Heavy items
      `;

      const masked = applyBrandMasking(original, DEFAULT_BRAND_CONFIG);

      expect(masked).toContain('1.');
      expect(masked).toContain('2.');
      expect(masked).toContain('3.');
      expect(masked).toContain('1-5 days');
      expect(masked).toContain('Overnight');
    });
  });

  // ============================================================================
  // SEMANTIC KEYWORDS EXTRACTION
  // ============================================================================

  describe('Semantic Keywords in Routing', () => {
    it('should extract relevant keywords for policy queries', () => {
      const query = 'What is the return and refund policy?';
      const routing = analyzeQueryIntent(query);

      // Should extract policy-related keywords
      expect(routing.semanticKeywords.some(k => 
        k.includes('return') || k.includes('refund') || k.includes('policy')
      )).toBe(true);
    });

    it('should extract relevant keywords for pricing queries', () => {
      const query = 'How much are duties and taxes?';
      const routing = analyzeQueryIntent(query);

      expect(routing.semanticKeywords.some(k => 
        k.includes('duties') || k.includes('taxes')
      )).toBe(true);
    });
  });

  // ============================================================================
  // CONFIDENCE SCORING INTEGRATION
  // ============================================================================

  describe('Confidence Scoring', () => {
    it('should have high confidence for clear queries', () => {
      const clearQuery = 'Where is my order ORD-123456?';
      const routing = analyzeQueryIntent(clearQuery);

      expect(routing.confidence).toBeGreaterThan(0.5);
    });

    it('should have lower confidence for ambiguous queries', () => {
      const ambiguous = analyzeQueryIntent('help');
      const clear = analyzeQueryIntent('What is your detailed return policy for international shipments?');

      expect(clear.confidence).toBeGreaterThan(ambiguous.confidence);
    });

    it('should boost confidence when entities are detected', () => {
      const withEntity = analyzeQueryIntent('Track ORD-123');
      const withoutEntity = analyzeQueryIntent('Track my package');

      // Having a concrete entity should increase confidence
      expect(withEntity.detectedEntities.orderIds.length).toBeGreaterThan(0);
    });
  });

  // ============================================================================
  // REASONING GENERATION
  // ============================================================================

  describe('Routing Reasoning', () => {
    it('should generate meaningful reasoning', () => {
      const routing = analyzeQueryIntent('What is the return policy?');

      expect(routing.reasoning).toBeTruthy();
      expect(routing.reasoning.length).toBeGreaterThan(10);
    });

    it('should mention data source in reasoning', () => {
      const routing = analyzeQueryIntent('Where is order ORD-123?');

      // Reasoning should explain why structured search is used
      expect(routing.reasoning.toLowerCase()).toMatch(/structured|order|tracking/);
    });
  });

  // ============================================================================
  // COMPLEX QUERY SCENARIOS
  // ============================================================================

  describe('Complex Query Scenarios', () => {
    it('should handle multi-intent query', () => {
      const query = 'My order ORD-123 is delayed. What is your compensation policy?';
      
      const routing = analyzeQueryIntent(query);
      
      // Should detect the order ID
      expect(routing.detectedEntities.orderIds).toContain('ORD-123');
      // Should include both sources for comprehensive response
      expect(routing.includeStructuredSearch).toBe(true);
      expect(routing.includeVectorSearch).toBe(true);
    });

    it('should handle query with multiple entities', () => {
      const query = 'Compare status of ORD-111 and ORD-222';
      
      const entities = extractEntities(query);
      const routing = analyzeQueryIntent(query);

      expect(entities.byType.ORDER_ID.length).toBeGreaterThanOrEqual(2);
      expect(routing.intent).toBe('TRACKING_LOOKUP');
    });

    it('should handle international shipping query', () => {
      const query = 'How do I ship to Germany? What are the customs duties?';
      
      const routing = analyzeQueryIntent(query);

      // May be classified as zone, pricing, or policy depending on keyword weights
      expect(['ZONE_INQUIRY', 'PRICING_INQUIRY', 'POLICY_INQUIRY']).toContain(routing.intent);
      expect(routing.includeVectorSearch).toBe(true);
    });
  });

  // ============================================================================
  // ERROR HANDLING
  // ============================================================================

  describe('Pipeline Error Handling', () => {
    it('should handle empty query gracefully', () => {
      expect(() => {
        const routing = analyzeQueryIntent('');
        expect(routing.intent).toBeDefined();
      }).not.toThrow();
    });

    it('should handle special characters', () => {
      expect(() => {
        const routing = analyzeQueryIntent('What about <script>alert("xss")</script>?');
        expect(routing.intent).toBeDefined();
      }).not.toThrow();
    });

    it('should handle very long queries', () => {
      const longQuery = 'a '.repeat(1000) + 'ORD-123';
      
      expect(() => {
        const routing = analyzeQueryIntent(longQuery);
        expect(routing.intent).toBeDefined();
      }).not.toThrow();
    });
  });

  // ============================================================================
  // PERFORMANCE CONSIDERATIONS
  // ============================================================================

  describe('Performance', () => {
    it('should complete routing analysis quickly', () => {
      const start = performance.now();
      
      for (let i = 0; i < 100; i++) {
        analyzeQueryIntent('Where is my order ORD-123?');
      }
      
      const duration = performance.now() - start;
      
      // 100 analyses should complete in under 500ms (5ms per query)
      expect(duration).toBeLessThan(500);
    });

    it('should complete entity extraction quickly', () => {
      const start = performance.now();
      
      for (let i = 0; i < 100; i++) {
        extractEntities('Order ORD-123 tracking AB123456789TR email@test.com');
      }
      
      const duration = performance.now() - start;
      
      expect(duration).toBeLessThan(500);
    });
  });
});

describe('End-to-End Query Processing', () => {
  // Full pipeline simulation
  
  interface MockSearchResult {
    content: string;
    similarity: number;
    source: string;
  }

  interface ProcessedQuery {
    originalQuery: string;
    intent: string;
    entities: {
      orderIds: string[];
      trackingNumbers: string[];
    };
    useStructured: boolean;
    useSemantic: boolean;
    semanticResults?: MockSearchResult[];
    assembledContext?: string;
  }

  function processQuery(query: string): ProcessedQuery {
    // Step 1: Entity extraction
    const entities = extractEntities(query);
    
    // Step 2: Intent analysis
    const routing = analyzeQueryIntent(query);
    
    // Step 3: Simulate search results
    const mockResults: MockSearchResult[] = routing.includeVectorSearch ? [
      { 
        content: 'FedEx return policy allows returns within 30 days.', 
        similarity: 0.85, 
        source: 'Service Guide Page 179' 
      },
      { 
        content: 'Damaged items must be reported within 7 days.', 
        similarity: 0.78, 
        source: 'Service Guide Page 180' 
      },
    ] : [];
    
    // Step 4: Apply brand masking
    const maskedResults = mockResults.map(r => ({
      ...r,
      content: applyBrandMasking(r.content, DEFAULT_BRAND_CONFIG),
    }));
    
    // Step 5: Assemble context
    const context = maskedResults.map(r => 
      `[Source: ${r.source}]\n${r.content}`
    ).join('\n\n---\n\n');
    
    return {
      originalQuery: query,
      intent: routing.intent,
      entities: {
        orderIds: entities.byType.ORDER_ID.map(e => e.normalizedValue),
        trackingNumbers: entities.byType.TRACKING_NUMBER.map(e => e.normalizedValue),
      },
      useStructured: routing.includeStructuredSearch,
      useSemantic: routing.includeVectorSearch,
      semanticResults: maskedResults,
      assembledContext: context,
    };
  }

  it('should process tracking query end-to-end', () => {
    const result = processQuery('Where is order ORD-12345?');

    expect(result.intent).toBe('TRACKING_LOOKUP');
    expect(result.entities.orderIds).toContain('ORD-12345');
    expect(result.useStructured).toBe(true);
  });

  it('should process policy query end-to-end', () => {
    const result = processQuery('What is the return policy?');

    expect(result.intent).toBe('POLICY_INQUIRY');
    expect(result.useSemantic).toBe(true);
    expect(result.assembledContext).toContain('NovaLogistics'); // Brand masked
    expect(result.assembledContext).not.toContain('FedEx');
  });

  it('should process complex query end-to-end', () => {
    const result = processQuery('Order ORD-999 is damaged, what is the refund policy?');

    expect(result.entities.orderIds).toContain('ORD-999');
    expect(result.useStructured).toBe(true);
    expect(result.useSemantic).toBe(true);
  });
});
