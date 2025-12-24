/**
 * Test Setup File
 * 
 * Global configuration and mocks for all tests.
 * This file runs before each test file.
 */

import { beforeAll, afterAll, afterEach, vi } from 'vitest';
import '@testing-library/jest-dom/vitest';

// ============================================================================
// ENVIRONMENT SETUP
// ============================================================================

/**
 * Set up environment variables for testing
 */
beforeAll(() => {
  // Mock environment variables
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://test.supabase.co';
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-role-key';
  process.env.OPENAI_API_KEY = 'test-openai-key';
  process.env.NEXT_PUBLIC_APP_URL = 'http://localhost:3000';
});

/**
 * Clean up after all tests
 */
afterAll(() => {
  vi.clearAllMocks();
});

/**
 * Reset mocks after each test
 */
afterEach(() => {
  vi.resetAllMocks();
});

// ============================================================================
// GLOBAL MOCKS
// ============================================================================

/**
 * Mock fetch globally for API tests
 */
global.fetch = vi.fn();

/**
 * Mock console methods to reduce noise in test output
 */
vi.spyOn(console, 'log').mockImplementation(() => {});
vi.spyOn(console, 'warn').mockImplementation(() => {});
// Keep console.error for debugging
// vi.spyOn(console, 'error').mockImplementation(() => {});

// ============================================================================
// CUSTOM MATCHERS
// ============================================================================

/**
 * Extend Vitest with custom matchers if needed
 */
// import { expect } from 'vitest';
// expect.extend({
//   toBeValidUUID(received: string) {
//     const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
//     const pass = uuidRegex.test(received);
//     return {
//       pass,
//       message: () => `Expected ${received} to be a valid UUID`,
//     };
//   },
// });

// ============================================================================
// TEST UTILITIES
// ============================================================================

/**
 * Helper to create mock response for fetch
 */
export function createMockResponse(data: any, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: status === 200 ? 'OK' : 'Error',
    json: () => Promise.resolve(data),
    text: () => Promise.resolve(JSON.stringify(data)),
    headers: new Headers({ 'Content-Type': 'application/json' }),
  } as Response;
}

/**
 * Helper to wait for async operations
 */
export function waitFor(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Helper to create a mock Supabase client
 */
export function createMockSupabaseClient() {
  return {
    from: vi.fn().mockReturnThis(),
    select: vi.fn().mockReturnThis(),
    insert: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
    delete: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    in: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    single: vi.fn().mockReturnThis(),
    rpc: vi.fn(),
  };
}
