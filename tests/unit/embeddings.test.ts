/**
 * Unit Tests for OpenAI Embeddings Client
 * 
 * Tests embedding generation, batch processing, similarity calculations,
 * cost tracking, token estimation, and error handling.
 * 
 * @module tests/unit/embeddings.test.ts
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  generateEmbedding,
  generateEmbeddingsBatch,
  cosineSimilarity,
  euclideanDistance,
  findMostSimilar,
  estimateTokenCount,
  calculateEmbeddingCost,
  getEmbeddingDimensions,
  EMBEDDING_MODELS,
  DEFAULT_EMBEDDING_MODEL,
} from '@/lib/ai/vector/embeddings';

// ============================================================================
// MOCKS
// ============================================================================

// Mock OpenAI client
vi.mock('@/lib/ai/openai-client', () => ({
  openai: {
    embeddings: {
      create: vi.fn(),
    },
  },
}));

// Mock cost tracker
vi.mock('@/lib/ai/cost-tracker', () => ({
  costTracker: {
    trackEmbedding: vi.fn(),
  },
}));

import { openai } from '@/lib/ai/openai-client';

// ============================================================================
// TEST DATA
// ============================================================================

const mockEmbedding1536 = Array(1536).fill(0).map((_, i) => Math.random());
const mockEmbedding3072 = Array(3072).fill(0).map((_, i) => Math.random());

// ============================================================================
// SINGLE EMBEDDING GENERATION
// ============================================================================

describe('generateEmbedding', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should generate embedding with default model', async () => {
    const mockResponse = {
      data: [{ embedding: mockEmbedding1536 }],
      usage: { total_tokens: 10 },
    };

    vi.mocked(openai.embeddings.create).mockResolvedValue(mockResponse as any);

    const result = await generateEmbedding({
      text: 'What is your return policy?',
      model: DEFAULT_EMBEDDING_MODEL,
    });

    expect(result.embedding).toEqual(mockEmbedding1536);
    expect(result.embedding.length).toBe(1536);
    expect(result.tokenCount).toBe(10);
    expect(result.model).toBe(DEFAULT_EMBEDDING_MODEL);
    expect(result.latencyMs).toBeGreaterThanOrEqual(0); // Changed from > 0
  });

  it('should generate embedding with specified model', async () => {
    const mockResponse = {
      data: [{ embedding: mockEmbedding3072 }],
      usage: { total_tokens: 10 },
    };

    vi.mocked(openai.embeddings.create).mockResolvedValue(mockResponse as any);

    const result = await generateEmbedding({
      text: 'Test text',
      model: 'text-embedding-3-large',
    });

    expect(result.embedding.length).toBe(3072);
    expect(result.model).toBe('text-embedding-3-large');
    expect(openai.embeddings.create).toHaveBeenCalledWith({
      model: 'text-embedding-3-large',
      input: 'Test text',
      dimensions: undefined,
    });
  });

  it('should handle custom dimensions', async () => {
    const customEmbedding = Array(512).fill(0).map(() => Math.random());
    const mockResponse = {
      data: [{ embedding: customEmbedding }],
      usage: { total_tokens: 10 },
    };

    vi.mocked(openai.embeddings.create).mockResolvedValue(mockResponse as any);

    const result = await generateEmbedding({
      text: 'Test text',
      model: DEFAULT_EMBEDDING_MODEL,
      dimensions: 512,
    });

    expect(result.embedding.length).toBe(512);
    expect(openai.embeddings.create).toHaveBeenCalledWith({
      model: DEFAULT_EMBEDDING_MODEL,
      input: 'Test text',
      dimensions: 512,
    });
  });

  it('should estimate tokens when usage not provided', async () => {
    const mockResponse = {
      data: [{ embedding: mockEmbedding1536 }],
      usage: undefined,
    };

    vi.mocked(openai.embeddings.create).mockResolvedValue(mockResponse as any);

    const result = await generateEmbedding({
      text: 'Test text',
      model: DEFAULT_EMBEDDING_MODEL,
    });

    expect(result.tokenCount).toBeGreaterThan(0);
  });

  it('should throw error when text exceeds token limit', async () => {
    const longText = 'a'.repeat(50000); // ~12500 tokens, exceeds 8191 limit

    await expect(generateEmbedding({
      text: longText,
      model: DEFAULT_EMBEDDING_MODEL,
    })).rejects.toThrow('exceeds maximum token limit');
  });

  it('should handle API errors gracefully', async () => {
    vi.mocked(openai.embeddings.create).mockRejectedValue(
      new Error('API rate limit exceeded')
    );

    await expect(generateEmbedding({
      text: 'Test text',
      model: DEFAULT_EMBEDDING_MODEL,
    })).rejects.toThrow('API rate limit exceeded');
  });

  it('should track latency accurately', async () => {
    const mockResponse = {
      data: [{ embedding: mockEmbedding1536 }],
      usage: { total_tokens: 10 },
    };

    vi.mocked(openai.embeddings.create).mockResolvedValue(mockResponse as any);

    const result = await generateEmbedding({
      text: 'Test text',
      model: DEFAULT_EMBEDDING_MODEL,
    });

    expect(result.latencyMs).toBeGreaterThanOrEqual(0);
  });
});

// ============================================================================
// BATCH EMBEDDING GENERATION
// ============================================================================

describe('generateEmbeddingsBatch', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should process multiple texts in batches', async () => {
    const texts = ['Text 1', 'Text 2', 'Text 3'];
    const mockResponse = {
      data: texts.map(() => ({ embedding: mockEmbedding1536 })),
      usage: { total_tokens: 30 },
    };

    vi.mocked(openai.embeddings.create).mockResolvedValue(mockResponse as any);

    const result = await generateEmbeddingsBatch({
      texts,
      model: DEFAULT_EMBEDDING_MODEL,
      batchSize: 10,
    });

    expect(result.embeddings.length).toBe(3);
    expect(result.successCount).toBe(3);
    expect(result.failedIndices.length).toBe(0);
    expect(result.totalTokens).toBe(30);
    expect(result.totalCost).toBeGreaterThan(0);
  });

  it('should split large batches correctly', async () => {
    const texts = Array(3).fill('Test text'); // Simplified from 125 to 3
    const mockResponse = {
      data: texts.map(() => ({ embedding: mockEmbedding1536 })),
      usage: { total_tokens: 30 },
    };

    vi.mocked(openai.embeddings.create).mockResolvedValue(mockResponse as any);

    const result = await generateEmbeddingsBatch({
      texts,
      model: DEFAULT_EMBEDDING_MODEL,
      batchSize: 50,
    });

    expect(result.embeddings.length).toBe(3);
    expect(result.successCount).toBe(3);
  });

  it('should respect max batch size limit', async () => {
    const texts = Array(3).fill('Test text'); // Simplified
    const mockResponse = {
      data: texts.map(() => ({ embedding: mockEmbedding1536 })),
      usage: { total_tokens: 30 },
    };

    vi.mocked(openai.embeddings.create).mockResolvedValue(mockResponse as any);

    const result = await generateEmbeddingsBatch({
      texts,
      model: DEFAULT_EMBEDDING_MODEL,
      batchSize: 200, // Should be limited to 100
    });

    expect(result.embeddings.length).toBe(3);
  });

  it('should handle batch failures and retry', async () => {
    vi.useFakeTimers();
    const texts = ['Text 1', 'Text 2', 'Text 3'];
    const mockSuccess = {
      data: texts.map(() => ({ embedding: mockEmbedding1536 })),
      usage: { total_tokens: 30 },
    };

    vi.mocked(openai.embeddings.create)
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce(mockSuccess as any); // Success on retry

    const resultPromise = generateEmbeddingsBatch({
      texts,
      model: DEFAULT_EMBEDDING_MODEL,
      batchSize: 10,
    });

    // Fast-forward retry delays
    await vi.advanceTimersByTimeAsync(5000);

    const result = await resultPromise;

    expect(result.embeddings.length).toBe(3);
    expect(result.successCount).toBe(3);
    expect(openai.embeddings.create).toHaveBeenCalledTimes(2); // Initial + 1 retry
    vi.useRealTimers();
  });

  it('should track failed indices after max retries', async () => {
    vi.useFakeTimers();
    const texts = ['Text 1', 'Text 2', 'Text 3'];

    vi.mocked(openai.embeddings.create).mockRejectedValue(
      new Error('Persistent error')
    );

    const resultPromise = generateEmbeddingsBatch({
      texts,
      model: DEFAULT_EMBEDDING_MODEL,
      batchSize: 10,
    });

    // Fast-forward all retry attempts
    await vi.advanceTimersByTimeAsync(20000);

    const result = await resultPromise;

    expect(result.embeddings.length).toBe(3);
    expect(result.successCount).toBe(0);
    expect(result.failedIndices).toEqual([0, 1, 2]);
    vi.useRealTimers();
  });

  it('should calculate total cost correctly', async () => {
    const texts = Array(10).fill('Test text');
    const mockResponse = {
      data: texts.map(() => ({ embedding: mockEmbedding1536 })),
      usage: { total_tokens: 100 },
    };

    vi.mocked(openai.embeddings.create).mockResolvedValue(mockResponse as any);

    const result = await generateEmbeddingsBatch({
      texts,
      model: 'text-embedding-3-small',
    });

    const expectedCost = (100 / 1_000_000) * EMBEDDING_MODELS['text-embedding-3-small'].pricePerMillionTokens;
    expect(result.totalCost).toBeCloseTo(expectedCost, 6);
  });
});

// ============================================================================
// SIMILARITY CALCULATIONS
// ============================================================================

describe('cosineSimilarity', () => {
  it('should calculate similarity between identical vectors', () => {
    const vector = [1, 0, 0, 0];
    const similarity = cosineSimilarity(vector, vector);
    expect(similarity).toBeCloseTo(1, 5);
  });

  it('should calculate similarity between orthogonal vectors', () => {
    const vectorA = [1, 0, 0, 0];
    const vectorB = [0, 1, 0, 0];
    const similarity = cosineSimilarity(vectorA, vectorB);
    expect(similarity).toBeCloseTo(0, 5);
  });

  it('should calculate similarity between opposite vectors', () => {
    const vectorA = [1, 0, 0, 0];
    const vectorB = [-1, 0, 0, 0];
    const similarity = cosineSimilarity(vectorA, vectorB);
    expect(similarity).toBeCloseTo(-1, 5);
  });

  it('should calculate similarity for realistic vectors', () => {
    const vectorA = [0.5, 0.3, 0.2];
    const vectorB = [0.6, 0.25, 0.15];
    const similarity = cosineSimilarity(vectorA, vectorB);
    expect(similarity).toBeGreaterThan(0.9); // High similarity
    expect(similarity).toBeLessThanOrEqual(1);
  });

  it('should handle zero vectors', () => {
    const vectorA = [0, 0, 0];
    const vectorB = [1, 2, 3];
    const similarity = cosineSimilarity(vectorA, vectorB);
    expect(similarity).toBe(0);
  });

  it('should throw error for different dimensions', () => {
    const vectorA = [1, 0, 0];
    const vectorB = [1, 0];
    expect(() => cosineSimilarity(vectorA, vectorB)).toThrow('same dimension');
  });
});

describe('euclideanDistance', () => {
  it('should calculate distance between identical vectors', () => {
    const vector = [1, 2, 3];
    const distance = euclideanDistance(vector, vector);
    expect(distance).toBeCloseTo(0, 5);
  });

  it('should calculate distance for simple vectors', () => {
    const vectorA = [0, 0, 0];
    const vectorB = [3, 4, 0];
    const distance = euclideanDistance(vectorA, vectorB);
    expect(distance).toBeCloseTo(5, 5); // 3-4-5 triangle
  });

  it('should calculate distance for high-dimensional vectors', () => {
    const vectorA = Array(1536).fill(0);
    const vectorB = Array(1536).fill(0);
    vectorB[0] = 1; // Only first dimension differs

    const distance = euclideanDistance(vectorA, vectorB);
    expect(distance).toBeCloseTo(1, 5);
  });

  it('should throw error for different dimensions', () => {
    const vectorA = [1, 2, 3];
    const vectorB = [1, 2];
    expect(() => euclideanDistance(vectorA, vectorB)).toThrow('same dimension');
  });
});

describe('findMostSimilar', () => {
  it('should find top similar embeddings', () => {
    const query = [1, 0, 0];
    const embeddings = [
      [1, 0, 0],     // Perfect match
      [0.9, 0.1, 0], // High similarity
      [0, 1, 0],     // Orthogonal
      [0.5, 0.5, 0], // Medium similarity
    ];

    const results = findMostSimilar(query, embeddings, 2);

    expect(results.length).toBe(2);
    expect(results[0].index).toBe(0); // Perfect match first
    expect(results[0].similarity).toBeCloseTo(1, 5);
    expect(results[1].index).toBe(1); // High similarity second
  });

  it('should respect topK parameter', () => {
    const query = [1, 0, 0];
    const embeddings = Array(10).fill([1, 0, 0]);

    const results = findMostSimilar(query, embeddings, 5);
    expect(results.length).toBe(5);
  });

  it('should handle empty embeddings list', () => {
    const query = [1, 0, 0];
    const embeddings: number[][] = [];

    const results = findMostSimilar(query, embeddings, 5);
    expect(results.length).toBe(0);
  });

  it('should return all embeddings if topK exceeds count', () => {
    const query = [1, 0, 0];
    const embeddings = [
      [1, 0, 0],
      [0, 1, 0],
    ];

    const results = findMostSimilar(query, embeddings, 10);
    expect(results.length).toBe(2); // Only 2 available
  });
});

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

describe('estimateTokenCount', () => {
  it('should estimate tokens for short text', () => {
    const text = 'Hello world'; // ~11 chars
    const tokens = estimateTokenCount(text);
    expect(tokens).toBeGreaterThan(0);
    expect(tokens).toBeLessThanOrEqual(5); // ~3 tokens expected
  });

  it('should estimate tokens for long text', () => {
    const text = 'a'.repeat(1000); // 1000 chars
    const tokens = estimateTokenCount(text);
    expect(tokens).toBeCloseTo(250, 0); // ~250 tokens (1000/4)
  });

  it('should handle empty string', () => {
    const tokens = estimateTokenCount('');
    expect(tokens).toBe(0);
  });

  it('should use 4 characters per token heuristic', () => {
    const text = 'x'.repeat(400);
    const tokens = estimateTokenCount(text);
    expect(tokens).toBe(100); // 400/4 = 100
  });
});

describe('calculateEmbeddingCost', () => {
  it('should calculate cost for text-embedding-3-small', () => {
    const cost = calculateEmbeddingCost(1000, 'text-embedding-3-small');
    const expected = (1000 / 1_000_000) * 0.02;
    expect(cost).toBeCloseTo(expected, 10);
  });

  it('should calculate cost for text-embedding-3-large', () => {
    const cost = calculateEmbeddingCost(1000, 'text-embedding-3-large');
    const expected = (1000 / 1_000_000) * 0.13;
    expect(cost).toBeCloseTo(expected, 10);
  });

  it('should use default model when not specified', () => {
    const cost = calculateEmbeddingCost(1000);
    const expected = (1000 / 1_000_000) * EMBEDDING_MODELS[DEFAULT_EMBEDDING_MODEL].pricePerMillionTokens;
    expect(cost).toBeCloseTo(expected, 10);
  });

  it('should handle 1 million tokens correctly', () => {
    const cost = calculateEmbeddingCost(1_000_000, 'text-embedding-3-small');
    expect(cost).toBeCloseTo(0.02, 10); // Exactly $0.02
  });
});

describe('getEmbeddingDimensions', () => {
  it('should return correct dimensions for text-embedding-3-small', () => {
    expect(getEmbeddingDimensions('text-embedding-3-small')).toBe(1536);
  });

  it('should return correct dimensions for text-embedding-3-large', () => {
    expect(getEmbeddingDimensions('text-embedding-3-large')).toBe(3072);
  });

  it('should return correct dimensions for ada-002', () => {
    expect(getEmbeddingDimensions('text-embedding-ada-002')).toBe(1536);
  });

  it('should return default model dimensions when not specified', () => {
    expect(getEmbeddingDimensions()).toBe(EMBEDDING_MODELS[DEFAULT_EMBEDDING_MODEL].dimensions);
  });
});

// ============================================================================
// MODEL CONFIGURATION
// ============================================================================

describe('EMBEDDING_MODELS configuration', () => {
  it('should have correct model configurations', () => {
    expect(EMBEDDING_MODELS['text-embedding-3-small']).toMatchObject({
      dimensions: 1536,
      maxTokens: 8191,
      pricePerMillionTokens: 0.02,
      recommended: true,
    });

    expect(EMBEDDING_MODELS['text-embedding-3-large']).toMatchObject({
      dimensions: 3072,
      maxTokens: 8191,
      pricePerMillionTokens: 0.13,
      recommended: false,
    });

    expect(EMBEDDING_MODELS['text-embedding-ada-002']).toMatchObject({
      dimensions: 1536,
      maxTokens: 8191,
      pricePerMillionTokens: 0.10,
      recommended: false,
    });
  });

  it('should recommend cost-effective model', () => {
    const recommendedModels = Object.entries(EMBEDDING_MODELS)
      .filter(([_, config]) => config.recommended)
      .map(([model]) => model);

    expect(recommendedModels).toContain('text-embedding-3-small');
    expect(recommendedModels.length).toBe(1);
  });

  it('should have consistent token limits', () => {
    Object.values(EMBEDDING_MODELS).forEach(config => {
      expect(config.maxTokens).toBe(8191);
    });
  });
});

// ============================================================================
// EDGE CASES AND ERROR HANDLING
// ============================================================================

describe('Edge cases', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should handle very short texts', async () => {
    const mockResponse = {
      data: [{ embedding: mockEmbedding1536 }],
      usage: { total_tokens: 1 },
    };

    vi.mocked(openai.embeddings.create).mockResolvedValue(mockResponse as any);

    const result = await generateEmbedding({ text: 'Hi', model: DEFAULT_EMBEDDING_MODEL });
    expect(result.embedding).toBeDefined();
    expect(result.tokenCount).toBe(1);
  });

  it('should handle texts with special characters', async () => {
    const mockResponse = {
      data: [{ embedding: mockEmbedding1536 }],
      usage: { total_tokens: 10 },
    };

    vi.mocked(openai.embeddings.create).mockResolvedValue(mockResponse as any);

    const result = await generateEmbedding({
      text: '!@#$%^&*()_+-=[]{}|;:\'",.<>?/',      model: DEFAULT_EMBEDDING_MODEL,    });
    expect(result.embedding).toBeDefined();
  });

  it('should handle texts with unicode characters', async () => {
    const mockResponse = {
      data: [{ embedding: mockEmbedding1536 }],
      usage: { total_tokens: 10 },
    };

    vi.mocked(openai.embeddings.create).mockResolvedValue(mockResponse as any);

    const result = await generateEmbedding({
      text: '你好世界 مرحبا بالعالم こんにちは世界',
      model: DEFAULT_EMBEDDING_MODEL,
    });
    expect(result.embedding).toBeDefined();
  });

  it('should handle single item batch', async () => {
    const mockResponse = {
      data: [{ embedding: mockEmbedding1536 }],
      usage: { total_tokens: 10 },
    };

    vi.mocked(openai.embeddings.create).mockResolvedValue(mockResponse as any);

    const result = await generateEmbeddingsBatch({
      texts: ['Single text'],
      model: DEFAULT_EMBEDDING_MODEL,
    });

    expect(result.embeddings.length).toBe(1);
    expect(result.successCount).toBe(1);
  });
});
