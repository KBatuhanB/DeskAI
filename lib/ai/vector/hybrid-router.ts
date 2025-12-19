/**
 * Hybrid Query Router
 * 
 * Intelligent routing system that decides whether to use:
 * - Structured data (SQL/Regex) for order tracking lookups
 * - Semantic search (Vector) for knowledge base queries
 * - Hybrid approach combining both sources
 * 
 * This is the "brain" of the hybrid RAG system - it analyzes user queries
 * and determines the optimal data retrieval strategy.
 * 
 * Decision Flow:
 * ┌─────────────────────────────────────────────────────────────────────┐
 * │                     HYBRID ROUTER DECISION FLOW                     │
 * ├─────────────────────────────────────────────────────────────────────┤
 * │                                                                     │
 * │  User Query                                                         │
 * │      │                                                              │
 * │      ▼                                                              │
 * │  ┌─────────────────┐                                                │
 * │  │ Entity Detection │ ── Order ID found? ──┐                        │
 * │  └─────────────────┘                       │                        │
 * │      │                                     ▼                        │
 * │      │                         ┌─────────────────────┐              │
 * │      │                         │ STRUCTURED SEARCH   │              │
 * │      │                         │ (SQL/Order Lookup)  │              │
 * │      │                         └─────────────────────┘              │
 * │      ▼                                     │                        │
 * │  ┌─────────────────┐                       │                        │
 * │  │ Intent Analysis │                       │                        │
 * │  └─────────────────┘                       │                        │
 * │      │                                     │                        │
 * │      ├── Policy/Pricing? ──────────────────┼───────┐                │
 * │      │                                     │       ▼                │
 * │      │                                     │  ┌─────────────────┐   │
 * │      │                                     │  │ VECTOR SEARCH   │   │
 * │      │                                     │  │ (Knowledge Base)│   │
 * │      │                                     │  └─────────────────┘   │
 * │      │                                     │       │                │
 * │      ├── General Support? ─────────────────┴───────┤                │
 * │      │                                             ▼                │
 * │      │                                     ┌─────────────────┐      │
 * │      │                                     │ HYBRID MERGE    │      │
 * │      │                                     │ (Both Sources)  │      │
 * │      │                                     └─────────────────┘      │
 * │      │                                             │                │
 * │      └─────────────────────────────────────────────┴────────────────┤
 * │                                                                     │
 * │                              ▼                                      │
 * │                    ┌─────────────────┐                              │
 * │                    │  RAG CONTEXT    │                              │
 * │                    │  BUILDER        │                              │
 * │                    └─────────────────┘                              │
 * │                                                                     │
 * └─────────────────────────────────────────────────────────────────────┘
 * 
 * @module lib/ai/vector/hybrid-router
 */

import { extractEntities, type ExtractionResult } from '../entity-extractor';
import {
  QueryIntent,
  DataSource,
  RoutingDecision,
} from './types';

// ============================================================================
// INTENT DETECTION PATTERNS
// ============================================================================

/**
 * Keyword patterns for intent classification
 * Updated with Service Guide 2024 content keywords
 * Each pattern maps to a specific QueryIntent
 */
const INTENT_PATTERNS: Array<{
  intent: QueryIntent;
  patterns: RegExp[];
  weight: number;
}> = [
  // Policy Inquiry - Return, refund, claims, terms and conditions
  {
    intent: 'POLICY_INQUIRY',
    patterns: [
      /\b(return|refund|policy|policies|claim|insurance|guarantee|warranty)\b/gi,
      /\b(can i|how do i|what is the)\s+(return|get refund|file claim|cancel)\b/gi,
      /\b(terms|conditions|rules|regulations)\b/gi,
      /\b(prohibited|restricted|forbidden|not allowed|cannot ship)\b/gi,
      /\b(dangerous|hazardous|hazmat|flammable)\s+(goods|materials|items)\b/gi,
      // Service Guide specific - Liabilities section
      /\b(liability|liabilities|limitation|declare|declared value)\b/gi,
      /\b(money.?back|mbg|service guarantee)\b/gi,
      // Service Guide - Prohibited Items
      /\b(explosives?|firearms?|ammunition|drugs?|narcotics?)\b/gi,
      /\b(perishable|dry ice|temperature|cold chain)\b/gi,
      /\b(batteries|lithium|corrosive|radioactive)\b/gi,
      // Export/Import
      /\b(export|import|customs|clearance|controlled)\b/gi,
    ],
    weight: 0.9,
  },
  // Pricing Inquiry - Rates, costs, fees, duties, taxes
  {
    intent: 'PRICING_INQUIRY',
    patterns: [
      /\b(price|pricing|cost|costs|rate|rates|fee|fees|charge|charges)\b/gi,
      /\b(how much|what.*(cost|price|charge))\b/gi,
      /\b(quote|estimate|calculator)\b/gi,
      /\b(discount|promotion|coupon)\b/gi,
      /\b(fuel surcharge|handling fee|delivery fee)\b/gi,
      /\b(per pound|per kg|per package)\b/gi,
      // Service Guide specific - Duties and Taxes
      /\b(duties?|taxes?|tariff|vat|customs duty)\b/gi,
      /\b(disbursement|clearance fee|brokerage)\b/gi,
      /\b(ancillary|surcharge|additional charge)\b/gi,
    ],
    weight: 0.9,
  },
  // Zone Inquiry - Shipping zones, areas
  {
    intent: 'ZONE_INQUIRY',
    patterns: [
      /\b(zone|zones|area|areas|region|regions)\b/gi,
      /\b(delivery (zone|area)|shipping (zone|area))\b/gi,
      /\b(domestic|international|local|regional)\b/gi,
      /\b(zone \d|zone[- ]?\d)\b/gi,
      /\b(coverage|service area|deliver to)\b/gi,
      // International Connect Plus
      /\b(country|countries|destination|origin)\b/gi,
    ],
    weight: 0.85,
  },
  // Service Inquiry - Services, capabilities
  {
    intent: 'SERVICE_INQUIRY',
    patterns: [
      /\b(service|services|option|options|feature|features)\b/gi,
      /\b(express|overnight|same.day|next.day|ground|freight)\b/gi,
      /\b(delivery time|transit time|shipping time|how long)\b/gi,
      /\b(tracking|track|trace)\b/gi,
      /\b(pickup|collection|schedule)\b/gi,
      /\b(packaging|pack|box|envelope)\b/gi,
      /\b(weight limit|size limit|dimension|maximum)\b/gi,
      // Service Guide specific
      /\b(first overnight|priority overnight|standard overnight)\b/gi,
      /\b(home delivery|ground economy|smartpost)\b/gi,
      /\b(hold at location|redirect|signature)\b/gi,
    ],
    weight: 0.8,
  },
  // Tracking Lookup - Order/tracking numbers
  {
    intent: 'TRACKING_LOOKUP',
    patterns: [
      /\b(where|status|track|locate|find)\s+(is|my|the)?\s*(order|package|shipment|parcel)\b/gi,
      /\b(order|tracking)\s*(number|#|no\.?|id)?\s*[:=]?\s*\w+/gi,
      /\b(when|will).*(arrive|deliver|come|get here)\b/gi,
      /\b(hasn't|haven't|not).*(arrived|delivered|received)\b/gi,
      /\b(lost|missing|delayed|stuck)\s*(package|shipment|order)\b/gi,
    ],
    weight: 0.95,
  },
  // Complaint - Negative experiences, damage claims
  {
    intent: 'COMPLAINT',
    patterns: [
      /\b(complaint|complain|unhappy|dissatisfied|frustrated|angry)\b/gi,
      /\b(damaged|broken|wrong|incorrect|missing)\s*(item|package|order)\b/gi,
      /\b(terrible|horrible|worst|bad|poor)\s*(service|experience)\b/gi,
      /\b(never|won't|will not).*(use|recommend|order)\s*again\b/gi,
      /\b(want|need|demand).*(refund|compensation|explanation)\b/gi,
      // Service Guide - Claims section
      /\b(file\s+claim|damage\s+claim|loss\s+claim)\b/gi,
      /\b(compensation|reimburse|pay\s+back)\b/gi,
    ],
    weight: 0.85,
  },
  // General Support - Fallback
  {
    intent: 'GENERAL_SUPPORT',
    patterns: [
      /\b(help|support|assist|question|inquiry)\b/gi,
      /\b(how|what|when|where|why|can|could|would)\b/gi,
      /\b(contact|phone|email|reach)\b/gi,
    ],
    weight: 0.3, // Low weight as fallback
  },
];

/**
 * Keywords that indicate need for vector search (knowledge base)
 * Extended with Service Guide 2024 terminology
 */
const VECTOR_SEARCH_INDICATORS = [
  // General policies
  'policy', 'policies', 'procedure', 'procedures',
  'rule', 'rules', 'regulation', 'regulations',
  'terms', 'conditions', 'agreement',
  // Pricing and duties
  'price', 'pricing', 'rate', 'rates', 'cost', 'fee',
  'duty', 'duties', 'tax', 'taxes', 'tariff', 'vat',
  'surcharge', 'disbursement', 'clearance',
  // Zones and coverage
  'zone', 'zones', 'area', 'areas', 'region',
  // Services
  'service', 'services', 'option', 'options',
  'express', 'overnight', 'ground', 'freight',
  // Package rules
  'weight', 'dimension', 'size', 'limit',
  'prohibited', 'restricted', 'dangerous', 'hazardous',
  'perishable', 'dry ice', 'temperature',
  // Claims and liability
  'insurance', 'claim', 'guarantee', 'warranty',
  'liability', 'limitation', 'declared value',
  'return', 'refund', 'cancel', 'cancellation',
  // International
  'international', 'domestic', 'customs',
  'export', 'import', 'clearance', 'controlled',
  // Money-back guarantee
  'money-back', 'service guarantee', 'mbg',
];

// ============================================================================
// ROUTING DECISION LOGIC
// ============================================================================

/**
 * Analyze user query and determine optimal routing strategy
 * 
 * @param query - User's query text
 * @returns Routing decision with confidence and reasoning
 * 
 * @example
 * ```typescript
 * const decision = analyzeQueryIntent("What is your return policy?");
 * // Returns: { intent: 'POLICY_INQUIRY', primarySource: 'SEMANTIC', ... }
 * 
 * const decision2 = analyzeQueryIntent("Where is my order ORD-12345?");
 * // Returns: { intent: 'TRACKING_LOOKUP', primarySource: 'STRUCTURED', ... }
 * ```
 */
export function analyzeQueryIntent(query: string): RoutingDecision {
  const normalizedQuery = query.toLowerCase().trim();
  
  // Step 1: Extract entities (order IDs, tracking numbers)
  const entities = extractEntities(query);
  const hasOrderEntities = entities.primaryOrderId !== null ||
    entities.byType.ORDER_ID.length > 0 ||
    entities.byType.TRACKING_NUMBER.length > 0;

  // Step 2: Detect intent from patterns
  const intentScores: Map<QueryIntent, number> = new Map();
  
  for (const { intent, patterns, weight } of INTENT_PATTERNS) {
    for (const pattern of patterns) {
      if (pattern.test(normalizedQuery)) {
        const currentScore = intentScores.get(intent) || 0;
        intentScores.set(intent, currentScore + weight);
        pattern.lastIndex = 0; // Reset regex state
      }
    }
  }

  // Step 3: Determine primary intent
  let primaryIntent: QueryIntent = 'UNKNOWN';
  let maxScore = 0;

  for (const [intent, score] of intentScores) {
    if (score > maxScore) {
      maxScore = score;
      primaryIntent = intent;
    }
  }

  // Step 4: Override to TRACKING_LOOKUP if order entities found
  if (hasOrderEntities && primaryIntent !== 'TRACKING_LOOKUP') {
    // Still tracking-related even if other intents detected
    if (maxScore < 1.5) { // If other intent isn't strong
      primaryIntent = 'TRACKING_LOOKUP';
    }
  }

  // Step 5: Determine data source
  const { primarySource, includeVector, includeStructured } = determineDataSource(
    primaryIntent,
    hasOrderEntities,
    normalizedQuery
  );

  // Step 6: Extract semantic keywords for vector search
  const semanticKeywords = extractSemanticKeywords(normalizedQuery);

  // Step 7: Calculate confidence
  const confidence = calculateRoutingConfidence(
    primaryIntent,
    maxScore,
    hasOrderEntities,
    semanticKeywords.length
  );

  // Step 8: Generate reasoning
  const reasoning = generateRoutingReasoning(
    primaryIntent,
    primarySource,
    hasOrderEntities,
    semanticKeywords
  );

  return {
    primarySource,
    intent: primaryIntent,
    confidence,
    includeVectorSearch: includeVector,
    includeStructuredSearch: includeStructured,
    reasoning,
    detectedEntities: {
      orderIds: entities.byType.ORDER_ID.map(e => e.normalizedValue),
      trackingNumbers: entities.byType.TRACKING_NUMBER.map(e => e.normalizedValue),
      otherIdentifiers: [],
    },
    semanticKeywords,
  };
}

/**
 * Determine which data source(s) to use based on intent
 */
function determineDataSource(
  intent: QueryIntent,
  hasOrderEntities: boolean,
  query: string
): {
  primarySource: DataSource;
  includeVector: boolean;
  includeStructured: boolean;
} {
  // Check for vector search indicators
  const hasVectorIndicators = VECTOR_SEARCH_INDICATORS.some(
    indicator => query.includes(indicator)
  );

  switch (intent) {
    case 'TRACKING_LOOKUP':
      return {
        primarySource: hasOrderEntities ? 'STRUCTURED' : 'SEMANTIC',
        includeVector: !hasOrderEntities || hasVectorIndicators,
        includeStructured: hasOrderEntities,
      };

    case 'POLICY_INQUIRY':
    case 'PRICING_INQUIRY':
    case 'ZONE_INQUIRY':
    case 'SERVICE_INQUIRY':
      return {
        primarySource: 'SEMANTIC',
        includeVector: true,
        includeStructured: hasOrderEntities,
      };

    case 'COMPLAINT':
      return {
        primarySource: hasOrderEntities ? 'HYBRID' : 'SEMANTIC',
        includeVector: true,
        includeStructured: hasOrderEntities,
      };

    case 'GENERAL_SUPPORT':
      return {
        primarySource: hasOrderEntities ? 'HYBRID' : 'SEMANTIC',
        includeVector: true,
        includeStructured: hasOrderEntities,
      };

    case 'UNKNOWN':
    default:
      return {
        primarySource: hasOrderEntities ? 'STRUCTURED' : 'SEMANTIC',
        includeVector: true,
        includeStructured: hasOrderEntities,
      };
  }
}

/**
 * Extract keywords relevant for semantic search
 */
function extractSemanticKeywords(query: string): string[] {
  const keywords: string[] = [];
  
  for (const indicator of VECTOR_SEARCH_INDICATORS) {
    if (query.includes(indicator)) {
      keywords.push(indicator);
    }
  }

  // Remove duplicates and limit
  return [...new Set(keywords)].slice(0, 10);
}

/**
 * Calculate confidence score for routing decision
 */
function calculateRoutingConfidence(
  intent: QueryIntent,
  intentScore: number,
  hasOrderEntities: boolean,
  keywordCount: number
): number {
  let confidence = 0.5; // Base confidence

  // Boost for clear intent detection
  if (intentScore > 1) {
    confidence += 0.2;
  }
  if (intentScore > 2) {
    confidence += 0.1;
  }

  // Boost for entity detection
  if (hasOrderEntities && intent === 'TRACKING_LOOKUP') {
    confidence += 0.2;
  }

  // Boost for keyword matches
  if (keywordCount > 0) {
    confidence += Math.min(keywordCount * 0.05, 0.15);
  }

  // Penalty for unknown intent
  if (intent === 'UNKNOWN') {
    confidence -= 0.2;
  }

  return Math.max(0, Math.min(1, confidence));
}

/**
 * Generate human-readable reasoning for routing decision
 */
function generateRoutingReasoning(
  intent: QueryIntent,
  source: DataSource,
  hasOrderEntities: boolean,
  keywords: string[]
): string {
  const parts: string[] = [];

  // Intent explanation
  parts.push(`Detected intent: ${intent}`);

  // Entity explanation
  if (hasOrderEntities) {
    parts.push('Found order/tracking references');
  }

  // Keyword explanation
  if (keywords.length > 0) {
    parts.push(`Knowledge base keywords: ${keywords.slice(0, 3).join(', ')}`);
  }

  // Source explanation
  switch (source) {
    case 'STRUCTURED':
      parts.push('Using database lookup for order information');
      break;
    case 'SEMANTIC':
      parts.push('Using knowledge base for policy/service information');
      break;
    case 'HYBRID':
      parts.push('Combining database and knowledge base for comprehensive response');
      break;
    case 'NONE':
      parts.push('No external data needed');
      break;
  }

  return parts.join('. ') + '.';
}

// ============================================================================
// BATCH ROUTING
// ============================================================================

/**
 * Analyze multiple queries for batch processing
 * 
 * @param queries - Array of user queries
 * @returns Array of routing decisions
 */
export function analyzeQueriesBatch(queries: string[]): RoutingDecision[] {
  return queries.map(query => analyzeQueryIntent(query));
}

// ============================================================================
// ROUTING VALIDATION
// ============================================================================

/**
 * Validate routing decision and suggest corrections
 * Useful for testing and debugging the router
 * 
 * @param query - Original query
 * @param decision - Routing decision to validate
 * @returns Validation result with suggestions
 */
export function validateRoutingDecision(
  query: string,
  decision: RoutingDecision
): {
  valid: boolean;
  suggestions: string[];
} {
  const suggestions: string[] = [];

  // Check for entity mismatch
  const hasOrderPattern = /(order|tracking|ORD-|#\d{5,})/i.test(query);
  if (hasOrderPattern && !decision.includeStructuredSearch) {
    suggestions.push('Query contains order reference but structured search is disabled');
  }

  // Check for knowledge base keywords without vector search
  const hasKBKeywords = VECTOR_SEARCH_INDICATORS.some(k => 
    query.toLowerCase().includes(k)
  );
  if (hasKBKeywords && !decision.includeVectorSearch) {
    suggestions.push('Query contains knowledge base keywords but vector search is disabled');
  }

  // Check confidence
  if (decision.confidence < 0.5) {
    suggestions.push('Low confidence routing - consider manual review');
  }

  return {
    valid: suggestions.length === 0,
    suggestions,
  };
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Check if routing decision indicates structured search should be used
 * 
 * @param decision - Routing decision from analyzeQueryIntent
 * @returns True if structured search should be performed
 */
export function shouldUseStructuredSearch(decision: RoutingDecision): boolean {
  return decision.includeStructuredSearch;
}

/**
 * Check if routing decision indicates semantic/vector search should be used
 * 
 * @param decision - Routing decision from analyzeQueryIntent
 * @returns True if semantic search should be performed
 */
export function shouldUseSemanticSearch(decision: RoutingDecision): boolean {
  return decision.includeVectorSearch;
}

/**
 * Get human-readable description of query intent
 * 
 * @param intent - Query intent enum value
 * @returns Description string
 */
export function getIntentDescription(intent: QueryIntent): string {
  const descriptions: Record<QueryIntent, string> = {
    TRACKING_LOOKUP: 'Order/shipment tracking inquiry',
    POLICY_INQUIRY: 'Company policy or procedure question',
    PRICING_INQUIRY: 'Shipping rates and pricing inquiry',
    ZONE_INQUIRY: 'Delivery zones and coverage area question',
    SERVICE_INQUIRY: 'Shipping service options inquiry',
    COMPLAINT: 'Customer complaint or issue',
    GENERAL_SUPPORT: 'General customer support request',
    UNKNOWN: 'Unclassified or complex query',
  };
  return descriptions[intent] || 'Unknown intent';
}
