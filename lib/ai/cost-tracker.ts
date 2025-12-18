/**
 * AI Cost Tracker
 * 
 * Tracks OpenAI API usage and calculates costs.
 * Helps monitor spending and optimize AI usage.
 * 
 * @module lib/ai/cost-tracker
 */

// ============================================================================
// PRICING CONFIGURATION (as of December 2024)
// ============================================================================

/**
 * OpenAI Pricing per 1M tokens (USD)
 * Updated: December 2024
 * Source: https://openai.com/pricing
 */
export const OPENAI_PRICING = {
  'gpt-4o': {
    input: 2.50,   // $2.50 per 1M input tokens
    output: 10.00, // $10.00 per 1M output tokens
  },
  'gpt-4o-mini': {
    input: 0.15,   // $0.15 per 1M input tokens
    output: 0.60,  // $0.60 per 1M output tokens
  },
  'text-embedding-3-small': {
    input: 0.02,   // $0.02 per 1M tokens
    output: 0,     // N/A for embeddings
  },
} as const;

type ModelName = keyof typeof OPENAI_PRICING;

// ============================================================================
// TYPES
// ============================================================================

/**
 * Single API call usage record
 */
export interface UsageRecord {
  id: string;
  timestamp: Date;
  model: ModelName;
  inputTokens: number;
  outputTokens: number;
  cost: number;
  operation: 'sentiment' | 'priority' | 'reply' | 'analysis' | 'embedding';
  ticketId?: string;
  success: boolean;
  latencyMs: number;
}

/**
 * Aggregated usage statistics
 */
export interface UsageStats {
  totalCalls: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  totalCost: number;
  averageLatencyMs: number;
  successRate: number;
  byOperation: Record<string, {
    calls: number;
    tokens: number;
    cost: number;
  }>;
  byModel: Record<string, {
    calls: number;
    tokens: number;
    cost: number;
  }>;
}

// ============================================================================
// COST TRACKER CLASS
// ============================================================================

/**
 * AIUsageTracker - Tracks and reports AI API usage
 * 
 * @example
 * ```ts
 * const tracker = AIUsageTracker.getInstance();
 * const trackingId = tracker.startTracking('gpt-4o', 'reply', 'ticket-123');
 * // ... make API call ...
 * tracker.endTracking(trackingId, 500, 150, true);
 * console.log(tracker.getStats());
 * ```
 */
export class AIUsageTracker {
  private static instance: AIUsageTracker;
  private records: UsageRecord[] = [];
  private pendingTracking: Map<string, { 
    startTime: number; 
    model: ModelName; 
    operation: UsageRecord['operation'];
    ticketId?: string;
  }> = new Map();
  
  // Daily cost limit (safety guard)
  private dailyCostLimit: number = 10.00; // $10 USD
  private dailyCostAccumulated: number = 0;
  private lastResetDate: string = new Date().toDateString();

  private constructor() {
    // Private constructor for singleton pattern
  }

  /**
   * Get singleton instance
   */
  public static getInstance(): AIUsageTracker {
    if (!AIUsageTracker.instance) {
      AIUsageTracker.instance = new AIUsageTracker();
    }
    return AIUsageTracker.instance;
  }

  /**
   * Start tracking an API call
   * @returns Tracking ID to use with endTracking
   */
  public startTracking(
    model: ModelName,
    operation: UsageRecord['operation'],
    ticketId?: string
  ): string {
    const trackingId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    this.pendingTracking.set(trackingId, {
      startTime: Date.now(),
      model,
      operation,
      ticketId,
    });
    return trackingId;
  }

  /**
   * End tracking and record usage
   */
  public endTracking(
    trackingId: string,
    inputTokens: number,
    outputTokens: number,
    success: boolean
  ): UsageRecord | null {
    const pending = this.pendingTracking.get(trackingId);
    if (!pending) {
      console.warn(`[CostTracker] No pending tracking found for ID: ${trackingId}`);
      return null;
    }

    this.pendingTracking.delete(trackingId);

    const latencyMs = Date.now() - pending.startTime;
    const cost = this.calculateCost(pending.model, inputTokens, outputTokens);

    const record: UsageRecord = {
      id: trackingId,
      timestamp: new Date(),
      model: pending.model,
      inputTokens,
      outputTokens,
      cost,
      operation: pending.operation,
      ticketId: pending.ticketId,
      success,
      latencyMs,
    };

    this.addRecord(record);
    return record;
  }

  /**
   * Calculate cost for token usage
   */
  public calculateCost(
    model: ModelName,
    inputTokens: number,
    outputTokens: number
  ): number {
    const pricing = OPENAI_PRICING[model];
    if (!pricing) return 0;

    const inputCost = (inputTokens / 1_000_000) * pricing.input;
    const outputCost = (outputTokens / 1_000_000) * pricing.output;
    
    return Math.round((inputCost + outputCost) * 1_000_000) / 1_000_000; // 6 decimal places
  }

  /**
   * Add a usage record
   */
  private addRecord(record: UsageRecord): void {
    // Reset daily cost if new day
    const today = new Date().toDateString();
    if (today !== this.lastResetDate) {
      this.dailyCostAccumulated = 0;
      this.lastResetDate = today;
    }

    this.dailyCostAccumulated += record.cost;
    this.records.push(record);

    // Keep only last 1000 records to prevent memory issues
    if (this.records.length > 1000) {
      this.records = this.records.slice(-1000);
    }

    // Log if approaching daily limit
    if (this.dailyCostAccumulated > this.dailyCostLimit * 0.8) {
      console.warn(
        `[CostTracker] Warning: Daily cost at ${(this.dailyCostAccumulated / this.dailyCostLimit * 100).toFixed(1)}% of limit`
      );
    }
  }

  /**
   * Check if daily cost limit is exceeded
   */
  public isDailyLimitExceeded(): boolean {
    return this.dailyCostAccumulated >= this.dailyCostLimit;
  }

  /**
   * Get current daily cost
   */
  public getDailyCost(): number {
    return this.dailyCostAccumulated;
  }

  /**
   * Set daily cost limit
   */
  public setDailyCostLimit(limit: number): void {
    this.dailyCostLimit = limit;
  }

  /**
   * Get aggregated usage statistics
   */
  public getStats(since?: Date): UsageStats {
    const filteredRecords = since 
      ? this.records.filter(r => r.timestamp >= since)
      : this.records;

    if (filteredRecords.length === 0) {
      return {
        totalCalls: 0,
        totalInputTokens: 0,
        totalOutputTokens: 0,
        totalCost: 0,
        averageLatencyMs: 0,
        successRate: 0,
        byOperation: {},
        byModel: {},
      };
    }

    const stats: UsageStats = {
      totalCalls: filteredRecords.length,
      totalInputTokens: 0,
      totalOutputTokens: 0,
      totalCost: 0,
      averageLatencyMs: 0,
      successRate: 0,
      byOperation: {},
      byModel: {},
    };

    let totalLatency = 0;
    let successCount = 0;

    for (const record of filteredRecords) {
      stats.totalInputTokens += record.inputTokens;
      stats.totalOutputTokens += record.outputTokens;
      stats.totalCost += record.cost;
      totalLatency += record.latencyMs;
      if (record.success) successCount++;

      // By operation
      if (!stats.byOperation[record.operation]) {
        stats.byOperation[record.operation] = { calls: 0, tokens: 0, cost: 0 };
      }
      stats.byOperation[record.operation].calls++;
      stats.byOperation[record.operation].tokens += record.inputTokens + record.outputTokens;
      stats.byOperation[record.operation].cost += record.cost;

      // By model
      if (!stats.byModel[record.model]) {
        stats.byModel[record.model] = { calls: 0, tokens: 0, cost: 0 };
      }
      stats.byModel[record.model].calls++;
      stats.byModel[record.model].tokens += record.inputTokens + record.outputTokens;
      stats.byModel[record.model].cost += record.cost;
    }

    stats.averageLatencyMs = Math.round(totalLatency / filteredRecords.length);
    stats.successRate = successCount / filteredRecords.length;

    return stats;
  }

  /**
   * Get recent records
   */
  public getRecentRecords(count: number = 10): UsageRecord[] {
    return this.records.slice(-count);
  }

  /**
   * Export records for reporting
   */
  public exportRecords(): UsageRecord[] {
    return [...this.records];
  }

  /**
   * Clear all records (for testing)
   */
  public clearRecords(): void {
    this.records = [];
  }
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Estimate tokens for a string (rough approximation)
 * OpenAI uses ~4 characters per token for English, ~2-3 for Turkish
 * 
 * @param text - Text to estimate tokens for
 * @returns Estimated token count
 */
export function estimateTokens(text: string): number {
  // Turkish text tends to have more tokens per character
  const avgCharsPerToken = 3;
  return Math.ceil(text.length / avgCharsPerToken);
}

/**
 * Format cost as currency string
 */
export function formatCost(cost: number): string {
  return `$${cost.toFixed(6)}`;
}

/**
 * Format cost as human-readable string
 */
export function formatCostHuman(cost: number): string {
  if (cost < 0.01) {
    return `$${(cost * 100).toFixed(4)}¢`;
  }
  return `$${cost.toFixed(4)}`;
}

// Export singleton instance
export const costTracker = AIUsageTracker.getInstance();
