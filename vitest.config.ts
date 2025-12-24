/**
 * Vitest Configuration
 * 
 * Configures the test runner for the Desk AI project.
 * Supports unit tests, integration tests, and component tests.
 * 
 * @see https://vitest.dev/config/
 */

import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  test: {
    // Test environment - use jsdom for React hook tests
    environment: 'jsdom',
    
    // Environment options
    environmentOptions: {
      jsdom: {
        resources: 'usable',
      },
    },
    
    // Global test setup
    globals: true,
    
    // Setup files run before each test file
    setupFiles: ['./tests/setup.ts'],
    
    // Include patterns
    include: [
      'tests/**/*.test.ts',
      'tests/**/*.test.tsx',
    ],
    
    // Exclude patterns
    exclude: [
      'node_modules',
      '.next',
      'dist',
    ],
    
    // Coverage configuration
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: [
        'node_modules/',
        'tests/',
        '**/*.d.ts',
        '**/*.config.*',
        '**/types/**',
      ],
      thresholds: {
        statements: 70,
        branches: 70,
        functions: 70,
        lines: 70,
      },
    },
    
    // Timeout for async tests
    testTimeout: 30000,
    
    // Reporter
    reporters: ['verbose'],
  },
  
  // Path aliases (matching tsconfig.json)
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './'),
    },
  },
});
