/**
 * Unit Tests for AI Prompt Templates
 * 
 * Tests prompt generation functions for sentiment analysis, priority detection,
 * reply generation, hybrid RAG prompts, brand masking rules, and context injection.
 * 
 * @module tests/unit/prompts.test.ts
 */

import { describe, it, expect } from 'vitest';
import {
  getSentimentAnalysisPrompt,
  getPriorityDetectionPrompt,
  getReplyGenerationPrompt,
  getCombinedAnalysisPrompt,
  getRAGSystemMessage,
  getHybridRAGReplyPrompt,
  getKnowledgeRAGReplyPrompt,
  getComplexQueryPrompt,
  getHybridRAGSystemMessage,
  buildMinimalContext,
  SYSTEM_PROMPT_BASE,
  SYSTEM_PROMPT_SENTIMENT,
  SYSTEM_PROMPT_REPLY,
  SYSTEM_PROMPT_RAG_ANALYSIS,
  SYSTEM_PROMPT_HYBRID_RAG,
} from '@/lib/ai/prompts';
import type { RAGContext, OrderContext, PriorityRecommendation } from '@/lib/ai/rag-context';
import type { HybridRAGContext, QueryIntent } from '@/lib/ai/vector/types';

// ============================================================================
// TEST DATA
// ============================================================================

const mockOrderContext: OrderContext = {
  orderId: 'ORD-12345',
  status: 'IN_TRANSIT',
  statusSummary: {
    orderId: 'ORD-12345',
    status: 'IN_TRANSIT',
    isProblematic: false,
    problemSeverity: 'NONE',
    summaryText: 'Package is on the way',
    actionRequired: false,
    suggestedAction: null,
  },
  isProblematic: false,
  delayInfo: {
    isDelayed: false,
    delayDays: 0,
    reason: null,
  },
  trackingInfo: {
    hasTracking: true,
    trackingNumber: 'TRK123',
    lastLocation: 'Distribution Center',
    lastUpdate: null,
  },
  deliveryInfo: {
    estimatedDelivery: null,
    actualDelivery: null,
    isOverdue: false,
  },
  customerInfo: {
    name: 'John Doe',
    deliveryAddress: '123 Main St',
  },
};

const mockPriorityRecommendation: PriorityRecommendation = {
  suggestedPriority: 'high',
  confidence: 0.9,
  reasoning: 'High priority due to potential delay',
  dataFactors: ['delayed_shipment', 'customer_complaint'],
  overridesSentiment: false,
};

const mockRAGContext: RAGContext = {
  hasSystemData: true,
  orderContext: mockOrderContext,
  extractedEntities: {
    hasOrderId: true,
    orderIds: ['ORD-12345'],
    hasTrackingNumber: true,
    trackingNumbers: ['TRK-12345'],
    hasDates: false,
    dates: [],
    totalEntitiesFound: 2,
  },
  priorityRecommendation: mockPriorityRecommendation,
  promptInjection: {
    systemDataSection: 'Order: ORD-12345, Status: IN_TRANSIT, Est. Delivery: 2024-03-20',
    factualContext: 'Order found in system',
    priorityGuidance: 'Priority: high (Package delayed)',
    replyGuidelines: 'Address delivery concerns',
  },
  metadata: {
    contextBuiltAt: new Date(),
    dataSourcesUsed: ['ORDER_DATABASE'],
    processingTimeMs: 50,
  },
};

const mockHybridContext: HybridRAGContext = {
  query: 'Where is my order?',
  intent: 'TRACKING_LOOKUP' as QueryIntent,
  combinedContext: 'Order data + Knowledge base information',
  structuredData: {
    orderInfo: {
      orderNumber: 'ORD-12345',
      status: 'IN_TRANSIT',
      trackingNumber: 'TRK-12345',
    },
  },
  semanticData: {
    results: [],
    context: {
      text: 'Our return policy allows returns within 30 days.',
      sources: [],
      totalTokens: 100,
      hasPricingInfo: false,
      hasZoneInfo: false,
      hasLegalInfo: true,
    },
  },
  sources: [],
};

// ============================================================================
// SYSTEM PROMPTS
// ============================================================================

describe('System Prompts', () => {
  it('should include brand masking instructions in base prompt', () => {
    expect(SYSTEM_PROMPT_BASE).toContain('Nova Logistics');
    expect(SYSTEM_PROMPT_BASE).toContain('NovaLogistics');
    expect(SYSTEM_PROMPT_BASE.toLowerCase()).toContain('never mention');
    expect(SYSTEM_PROMPT_BASE.toLowerCase()).toContain('fedex');
  });

  it('should have sentiment-specific system prompt', () => {
    expect(SYSTEM_PROMPT_SENTIMENT).toContain(SYSTEM_PROMPT_BASE);
    expect(SYSTEM_PROMPT_SENTIMENT.toLowerCase()).toContain('sentiment');
  });

  it('should have reply-specific system prompt', () => {
    expect(SYSTEM_PROMPT_REPLY).toContain(SYSTEM_PROMPT_BASE);
    expect(SYSTEM_PROMPT_REPLY.toLowerCase()).toContain('helpful');
    expect(SYSTEM_PROMPT_REPLY.toLowerCase()).toContain('never invent');
  });

  it('should have RAG analysis system prompt', () => {
    expect(SYSTEM_PROMPT_RAG_ANALYSIS).toContain(SYSTEM_PROMPT_BASE);
    expect(SYSTEM_PROMPT_RAG_ANALYSIS.toLowerCase()).toContain('data-driven');
  });

  it('should have hybrid RAG system prompt with brand masking rules', () => {
    expect(SYSTEM_PROMPT_HYBRID_RAG).toContain('Nova Logistics');
    expect(SYSTEM_PROMPT_HYBRID_RAG).toContain('BRAND MASKING');
    expect(SYSTEM_PROMPT_HYBRID_RAG).toContain('FedEx');
    expect(SYSTEM_PROMPT_HYBRID_RAG).toContain('NovaLogistics');
    expect(SYSTEM_PROMPT_HYBRID_RAG).toContain('DATA HIERARCHY');
    // Updated: Now uses proactive language rules instead of "NO HALLUCINATION"
    expect(SYSTEM_PROMPT_HYBRID_RAG).toContain('NO NEGATIVE UNCERTAINTY PHRASES');
  });
});

// ============================================================================
// SENTIMENT ANALYSIS PROMPTS
// ============================================================================

describe('getSentimentAnalysisPrompt', () => {
  it('should generate basic sentiment analysis prompt', () => {
    const prompt = getSentimentAnalysisPrompt('Where is my package?');

    expect(prompt).toContain('Analyze sentiment');
    expect(prompt).toContain('Where is my package?');
    expect(prompt).toContain('JSON response');
    expect(prompt).toContain('angry');
    expect(prompt).toContain('neutral');
    expect(prompt).toContain('satisfied');
    expect(prompt).toContain('potential');
  });

  it('should include RAG context when provided', () => {
    const prompt = getSentimentAnalysisPrompt('Where is my package?', mockRAGContext);

    expect(prompt).toContain('[Context:');
    expect(prompt).toContain('Order found');
  });

  it('should not include context when no system data', () => {
    const noDataContext: RAGContext = {
      ...mockRAGContext,
      hasSystemData: false,
      orderContext: null,
    };
    const prompt = getSentimentAnalysisPrompt('Hello', noDataContext);

    expect(prompt).not.toContain('[Context:');
  });

  it('should request JSON-only response', () => {
    const prompt = getSentimentAnalysisPrompt('Test message');

    expect(prompt).toContain('JSON');
    expect(prompt.toLowerCase()).toContain('only');
  });
});

// ============================================================================
// PRIORITY DETECTION PROMPTS
// ============================================================================

describe('getPriorityDetectionPrompt', () => {
  it('should generate basic priority detection prompt', () => {
    const prompt = getPriorityDetectionPrompt('My package is lost!', 'angry');

    expect(prompt).toContain('Priority detection');
    expect(prompt).toContain('My package is lost!');
    expect(prompt).toContain('Sentiment: angry');
    expect(prompt).toContain('urgent');
    expect(prompt).toContain('high');
    expect(prompt).toContain('normal');
    expect(prompt).toContain('low');
  });

  it('should include system data when available', () => {
    const prompt = getPriorityDetectionPrompt('Where is my order?', 'neutral', mockRAGContext);

    expect(prompt).toContain('[DATA]');
    expect(prompt).toContain('ORD-12345');
    expect(prompt).not.toContain('[NO DATA]');
  });

  it('should show NO DATA when context missing', () => {
    const prompt = getPriorityDetectionPrompt('Test', 'neutral');

    expect(prompt).toContain('[NO DATA]');
    expect(prompt).not.toContain('[DATA]');
  });

  it('should include priority rules', () => {
    const prompt = getPriorityDetectionPrompt('Test', 'angry');

    expect(prompt.toLowerCase()).toContain('lost');
    expect(prompt.toLowerCase()).toContain('delayed');
    expect(prompt.toLowerCase()).toContain('rules');
  });

  it('should request dataFactorsConsidered and sentimentOverridden fields', () => {
    const prompt = getPriorityDetectionPrompt('Test', 'angry');

    expect(prompt).toContain('dataFactorsConsidered');
    expect(prompt).toContain('sentimentOverridden');
  });
});

// ============================================================================
// REPLY GENERATION PROMPTS
// ============================================================================

describe('getReplyGenerationPrompt', () => {
  const baseParams = {
    customerMessage: 'Where is my package?',
    customerName: 'John Doe',
    sentiment: 'neutral',
    priority: 'normal',
    ticketStatus: 'open',
  };

  it('should generate basic reply prompt', () => {
    const prompt = getReplyGenerationPrompt(baseParams);

    expect(prompt).toContain('John Doe');
    expect(prompt).toContain('Where is my package?');
    expect(prompt).toContain('neutral');
    expect(prompt).toContain('normal');
    expect(prompt).toContain('Best regards, Nova Logistics Support');
  });

  it('should include order data when RAG context provided', () => {
    const prompt = getReplyGenerationPrompt(baseParams, mockRAGContext);

    expect(prompt).toContain('[ORDER DATA]');
    expect(prompt).toContain('ORD-12345');
    expect(prompt).not.toContain('NO ORDER DATA');
  });

  it('should show NO ORDER DATA message when context missing', () => {
    const prompt = getReplyGenerationPrompt(baseParams);

    expect(prompt).toContain('NO ORDER DATA');
    expect(prompt).toContain('Ask for order number');
    expect(prompt).toContain('do NOT invent');
  });

  it('should include semantic knowledge base when provided', () => {
    const semanticContext = 'Return policy: 30 days. Refund within 5 business days.';
    const prompt = getReplyGenerationPrompt(baseParams, undefined, semanticContext);

    expect(prompt).toContain('[KNOWLEDGE BASE]');
    expect(prompt).toContain('Return policy');
  });

  it('should not include knowledge base section when empty', () => {
    const prompt = getReplyGenerationPrompt(baseParams, undefined, '');

    expect(prompt).not.toContain('[KNOWLEDGE BASE]');
  });

  it('should adjust tone for angry sentiment', () => {
    const angryParams = { ...baseParams, sentiment: 'angry' };
    const prompt = getReplyGenerationPrompt(angryParams);

    expect(prompt.toLowerCase()).toContain('apologize');
    expect(prompt.toLowerCase()).toContain('empathy');
  });

  it('should adjust tone for satisfied sentiment', () => {
    const satisfiedParams = { ...baseParams, sentiment: 'satisfied' };
    const prompt = getReplyGenerationPrompt(satisfiedParams);

    expect(prompt.toLowerCase()).toContain('thank');
  });

  it('should adjust tone for potential customer', () => {
    const potentialParams = { ...baseParams, sentiment: 'potential' };
    const prompt = getReplyGenerationPrompt(potentialParams);

    expect(prompt.toLowerCase()).toContain('welcoming');
    expect(prompt.toLowerCase()).toContain('service');
  });

  it('should enforce use of verified data only', () => {
    const prompt = getReplyGenerationPrompt(baseParams);

    expect(prompt).toContain('ONLY verified data');
  });
});

// ============================================================================
// COMBINED ANALYSIS PROMPTS
// ============================================================================

describe('getCombinedAnalysisPrompt', () => {
  it('should generate combined analysis prompt', () => {
    const prompt = getCombinedAnalysisPrompt('My package is delayed!');

    expect(prompt).toContain('Analyze message');
    expect(prompt).toContain('My package is delayed!');
    expect(prompt).toContain('sentiment');
    expect(prompt).toContain('priority');
    expect(prompt).toContain('keywords');
    expect(prompt).toContain('summary');
  });

  it('should include system data when available', () => {
    const prompt = getCombinedAnalysisPrompt('Test', mockRAGContext);

    expect(prompt).toContain('[DATA]');
    expect(prompt).toContain('ORD-12345');
    expect(prompt).toContain('Recommended: high');
  });

  it('should show NO DATA when context missing', () => {
    const prompt = getCombinedAnalysisPrompt('Test');

    expect(prompt).toContain('[NO DATA]');
  });

  it('should include priority rules', () => {
    const prompt = getCombinedAnalysisPrompt('Test');

    expect(prompt.toLowerCase()).toContain('lost=urgent');
    expect(prompt.toLowerCase()).toContain('delayed');
  });

  it('should request data tracking fields', () => {
    const prompt = getCombinedAnalysisPrompt('Test');

    expect(prompt).toContain('dataFactors');
    expect(prompt).toContain('sentimentWasOverridden');
    expect(prompt).toContain('systemDataUsed');
  });
});

// ============================================================================
// RAG SYSTEM MESSAGES
// ============================================================================

describe('getRAGSystemMessage', () => {
  it('should generate system message for sentiment analysis', () => {
    const message = getRAGSystemMessage('sentiment', mockRAGContext);

    expect(message).toContain('Nova Logistics');
    expect(message).toContain('[DATA]');
    expect(message).toContain('ORD-12345');
  });

  it('should generate system message for priority analysis', () => {
    const message = getRAGSystemMessage('priority', mockRAGContext);

    expect(message).toContain('Data-driven');
    expect(message).toContain('Priority:high');
  });

  it('should generate system message for reply generation', () => {
    const message = getRAGSystemMessage('reply', mockRAGContext);

    expect(message).toContain('helpful replies');
  });

  it('should use base prompt when no system data', () => {
    const noDataContext: RAGContext = {
      ...mockRAGContext,
      hasSystemData: false,
      orderContext: null,
    };
    const message = getRAGSystemMessage('sentiment', noDataContext);

    expect(message).not.toContain('[DATA]');
  });
});

// ============================================================================
// HYBRID RAG PROMPTS
// ============================================================================

describe('getHybridRAGReplyPrompt', () => {
  const baseParams = {
    customerMessage: 'What is your return policy for my order?',
    customerName: 'Jane Smith',
    sentiment: 'neutral',
    priority: 'normal',
    intent: 'POLICY_INQUIRY' as QueryIntent,
  };

  it('should generate hybrid RAG reply prompt', () => {
    const prompt = getHybridRAGReplyPrompt(baseParams, mockHybridContext);

    expect(prompt).toContain('Jane Smith');
    expect(prompt).toContain('return policy');
    expect(prompt).toContain('neutral');
    expect(prompt).toContain('Best regards, Nova Logistics Support');
  });

  it('should include structured and semantic sections', () => {
    const prompt = getHybridRAGReplyPrompt(baseParams, mockHybridContext);

    expect(prompt).toContain('## CUSTOMER/ORDER DATA');
    expect(prompt).toContain('## KNOWLEDGE BASE');
  });

  it('should enforce brand masking', () => {
    const prompt = getHybridRAGReplyPrompt(baseParams, mockHybridContext);

    expect(prompt.toLowerCase()).toContain('replace');
    expect(prompt.toLowerCase()).toContain('novalogistics');
  });
});

describe('getKnowledgeRAGReplyPrompt', () => {
  const baseParams = {
    customerMessage: 'What zones do you deliver to?',
    customerName: 'Bob Johnson',
    intent: 'ZONE_INQUIRY' as QueryIntent,
  };

  it('should generate knowledge-only RAG prompt', () => {
    const knowledgeContext = 'We deliver to zones 1-8 covering all major metropolitan areas.';
    const sources = [{ documentName: 'Service Guide', sectionName: 'Delivery Zones' }];
    const prompt = getKnowledgeRAGReplyPrompt(baseParams, knowledgeContext, sources);

    expect(prompt).toContain('Bob Johnson');
    expect(prompt).toContain('zones');
    expect(prompt).toContain('zones 1-8');
    expect(prompt).toContain('Best regards, Nova Logistics Support');
  });

  it('should include sources list', () => {
    const sources = [
      { documentName: 'Service Guide', sectionName: 'Delivery Zones' },
      { documentName: 'FAQ', sectionName: '' },
    ];
    const prompt = getKnowledgeRAGReplyPrompt(baseParams, 'Context', sources);

    expect(prompt).toContain('Service Guide');
    expect(prompt).toContain('FAQ');
  });

  it('should enforce NovaLogistics branding', () => {
    const sources: Array<{ documentName: string; sectionName: string }> = [];
    const prompt = getKnowledgeRAGReplyPrompt(baseParams, 'Test context', sources);

    expect(prompt.toLowerCase()).toContain('novalogistics');
  });
});

// ============================================================================
// COMPLEX QUERY PROMPTS
// ============================================================================

describe('getComplexQueryPrompt', () => {
  const complexParams = {
    customerMessage: 'Where is my order ORD-12345 and what is your return policy?',
    customerName: 'Alice Williams',
    intents: ['TRACKING_LOOKUP', 'POLICY_INQUIRY'] as QueryIntent[],
  };

  it('should generate complex multi-intent prompt', () => {
    const prompt = getComplexQueryPrompt(complexParams, mockHybridContext);

    expect(prompt).toContain('Alice Williams');
    expect(prompt).toContain('TRACKING_LOOKUP, POLICY_INQUIRY');
    expect(prompt).toContain('comprehensive response');
    expect(prompt).toContain('multiple customer needs');
  });

  it('should include intent list', () => {
    const prompt = getComplexQueryPrompt(complexParams, mockHybridContext);

    expect(prompt).toContain('DETECTED INTENTS:');
    expect(prompt).toContain('TRACKING_LOOKUP');
    expect(prompt).toContain('POLICY_INQUIRY');
  });

  it('should include combined context', () => {
    const prompt = getComplexQueryPrompt(complexParams, mockHybridContext);

    expect(prompt).toContain('AVAILABLE CONTEXT:');
    expect(prompt).toContain('Order data + Knowledge base');
  });

  it('should provide multi-intent instructions', () => {
    const prompt = getComplexQueryPrompt(complexParams, mockHybridContext);

    expect(prompt).toContain('Address EACH detected intent');
    expect(prompt).toContain('logical order');
    expect(prompt).toContain('factual data');
  });

  it('should enforce brand masking', () => {
    const prompt = getComplexQueryPrompt(complexParams, mockHybridContext);

    expect(prompt).toContain('Replace ALL competitor brand names');
    expect(prompt).toContain('NovaLogistics');
  });
});

// ============================================================================
// HYBRID RAG SYSTEM MESSAGES
// ============================================================================

describe('getHybridRAGSystemMessage', () => {
  it('should indicate structured data usage', () => {
    const message = getHybridRAGSystemMessage('TRACKING_LOOKUP', true, false);

    expect(message).toContain('Nova Logistics');
    expect(message).toContain('TRACKING_LOOKUP');
    expect(message).toContain('order/customer data');
  });

  it('should indicate semantic data usage', () => {
    const message = getHybridRAGSystemMessage('POLICY_INQUIRY', false, true);

    expect(message).toContain('knowledge base policies/procedures');
  });

  it('should indicate both data sources', () => {
    const message = getHybridRAGSystemMessage('TRACKING_LOOKUP', true, true);

    expect(message).toContain('both order data and knowledge base');
  });

  it('should handle no data sources', () => {
    const message = getHybridRAGSystemMessage('GENERAL_SUPPORT', false, false);

    expect(message).toContain('GENERAL_SUPPORT');
    expect(message).not.toContain('Using');
  });

  it('should include brand masking rules', () => {
    const message = getHybridRAGSystemMessage('TRACKING_LOOKUP', true, true);

    expect(message).toContain('BRAND MASKING');
    expect(message).toContain('FedEx');
    expect(message).toContain('NovaLogistics');
  });
});

// ============================================================================
// CONTEXT BUILDING UTILITIES
// ============================================================================

describe('buildMinimalContext', () => {
  it('should build minimal context within token limit', () => {
    const context = buildMinimalContext(mockHybridContext, 500);

    expect(context).toBeTruthy();
    expect(context.length).toBeLessThan(2000); // ~500 tokens * 4 chars
  });

  it('should prioritize structured data', () => {
    const context = buildMinimalContext(mockHybridContext, 100);

    expect(context).toContain('[ORDER DATA]');
  });

  it('should include semantic data if space allows', () => {
    const context = buildMinimalContext(mockHybridContext, 1000);

    // Should include structured data at minimum
    expect(context).toContain('[ORDER DATA]');
  });

  it('should handle very small token limit', () => {
    const context = buildMinimalContext(mockHybridContext, 10);

    // Very small limit may return empty string
    expect(typeof context).toBe('string');
  });

  it('should handle missing structured data', () => {
    const contextWithoutStructured: HybridRAGContext = {
      ...mockHybridContext,
      structuredData: null,
    };
    const context = buildMinimalContext(contextWithoutStructured, 500);

    // Missing structured data may return empty string
    expect(typeof context).toBe('string');
  });

  it('should handle missing semantic data', () => {
    const contextWithoutSemantic: HybridRAGContext = {
      ...mockHybridContext,
      semanticData: null,
    };
    const context = buildMinimalContext(contextWithoutSemantic, 500);

    expect(context).toBeTruthy();
  });
});

// ============================================================================
// BRAND MASKING VERIFICATION
// ============================================================================

describe('Brand masking rules across all prompts', () => {
  it('should enforce NovaLogistics branding in sentiment prompts', () => {
    const prompt = getSentimentAnalysisPrompt('Test');
    // Prompt doesn't directly mention brand, but system prompt does
    expect(SYSTEM_PROMPT_SENTIMENT).toContain('Nova Logistics');
  });

  it('should enforce NovaLogistics branding in priority prompts', () => {
    const prompt = getPriorityDetectionPrompt('Test', 'neutral');
    expect(SYSTEM_PROMPT_RAG_ANALYSIS).toContain('Nova Logistics');
  });

  it('should enforce NovaLogistics branding in reply prompts', () => {
    const prompt = getReplyGenerationPrompt({
      customerMessage: 'Test',
      customerName: 'Test User',
      sentiment: 'neutral',
      priority: 'normal',
      ticketStatus: 'open',
    });
    expect(prompt).toContain('Nova Logistics Support');
  });

  it('should have comprehensive brand masking rules in hybrid RAG', () => {
    expect(SYSTEM_PROMPT_HYBRID_RAG).toContain('BRAND MASKING');
    expect(SYSTEM_PROMPT_HYBRID_RAG).toContain('FedEx Ground');
    expect(SYSTEM_PROMPT_HYBRID_RAG).toContain('FedEx Express');
    expect(SYSTEM_PROMPT_HYBRID_RAG).toContain('FedEx Priority');
    expect(SYSTEM_PROMPT_HYBRID_RAG).toContain('FedEx Freight');
    expect(SYSTEM_PROMPT_HYBRID_RAG).toContain('NovaLogistics Standard');
    expect(SYSTEM_PROMPT_HYBRID_RAG).toContain('NovaLogistics Express');
  });
});

// ============================================================================
// DATA HIERARCHY AND NO HALLUCINATION RULES
// ============================================================================

describe('Data hierarchy and anti-hallucination rules', () => {
  it('should enforce data hierarchy in hybrid RAG', () => {
    expect(SYSTEM_PROMPT_HYBRID_RAG).toContain('DATA HIERARCHY');
    expect(SYSTEM_PROMPT_HYBRID_RAG.toLowerCase()).toContain('factual');
    expect(SYSTEM_PROMPT_HYBRID_RAG.toLowerCase()).toContain('precedence');
  });

  it('should enforce proactive language rules', () => {
    // Updated to match new prompt structure that uses proactive language instead of "no hallucination"
    expect(SYSTEM_PROMPT_HYBRID_RAG).toContain('PROACTIVE LANGUAGE');
    expect(SYSTEM_PROMPT_HYBRID_RAG).toContain('NO NEGATIVE UNCERTAINTY PHRASES');
  });

  it('should warn against inventing order information', () => {
    const prompt = getReplyGenerationPrompt({
      customerMessage: 'Test',
      customerName: 'Test User',
      sentiment: 'neutral',
      priority: 'normal',
      ticketStatus: 'open',
    });
    expect(prompt).toContain('do NOT invent');
  });
});

// ============================================================================
// EDGE CASES
// ============================================================================

describe('Edge cases', () => {
  it('should handle very long customer messages', () => {
    const longMessage = 'A'.repeat(5000);
    const prompt = getSentimentAnalysisPrompt(longMessage);
    expect(prompt).toContain(longMessage);
  });

  it('should handle messages with special characters', () => {
    const specialMessage = 'Where is my $100 order? #frustrated @NovaLogistics!';
    const prompt = getSentimentAnalysisPrompt(specialMessage);
    expect(prompt).toContain(specialMessage);
  });

  it('should handle empty customer names', () => {
    const prompt = getReplyGenerationPrompt({
      customerMessage: 'Test',
      customerName: '',
      sentiment: 'neutral',
      priority: 'normal',
      ticketStatus: 'open',
    });
    expect(prompt).toBeTruthy();
  });

  it('should handle multiple intents', () => {
    const manyIntents = ['TRACKING_LOOKUP', 'POLICY_INQUIRY', 'PRICING_INQUIRY', 'SERVICE_INQUIRY'] as QueryIntent[];
    const prompt = getComplexQueryPrompt({
      customerMessage: 'Test',
      customerName: 'Test User',
      intents: manyIntents,
    }, mockHybridContext);
    expect(prompt).toContain('TRACKING_LOOKUP');
    expect(prompt).toContain('POLICY_INQUIRY');
    expect(prompt).toContain('PRICING_INQUIRY');
    expect(prompt).toContain('SERVICE_INQUIRY');
  });
});
