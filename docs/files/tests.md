# Tests Documentation

This document explains test files and structure.

---

## Test Framework

- **Test Runner:** Vitest
- **Testing Library:** @testing-library/react, @testing-library/jest-dom
- **Environment:** jsdom
- **Coverage:** v8

---

## Test Structure (`tests/`)

### Setup & Configuration

#### `setup.ts`
- **What It Does:** Test environment setup
- **How It Works:**
  - Imports jest-dom matchers
  - Defines global mocks (fetch, window.matchMedia)
  - Performs test cleanup
- **Why Created:** For common configuration across all tests

#### `fixtures.ts`
- **What It Does:** Barrel export for test fixtures
- **How It Works:** Exports all fixtures from fixtures folder
- **Why Created:** To organize test data

---

### Fixtures (`tests/fixtures/`)

Mock data used for testing.

#### `index.ts`
- **What It Does:** Fixtures barrel export
- **How It Works:** Exports all fixtures from single point
- **Why Created:** For clean imports

#### `dashboard.ts`
- **What It Does:** Dashboard test data
- **How It Works:** Defines mock stats, chart data, filter states
- **Why Created:** For consistent data in dashboard tests

#### `security.ts`
- **What It Does:** Security test fixtures
- **How It Works:** Defines XSS payloads, injection attempts
- **Why Created:** Malicious input samples for security tests

---

### Unit Tests (`tests/unit/`)

Isolated function and component tests.

#### `ai-assistant-page.test.tsx`
- **What It Does:** AI Assistant page tests
- **How It Works:** Tests component rendering, user interactions, chat flow
- **Why Created:** To verify AI Assistant UI works correctly

#### `ai-chat-api.test.ts`
- **What It Does:** AI Chat API endpoint tests
- **How It Works:** Tests POST requests, streaming responses, error handling
- **Why Created:** To verify AI chat backend works correctly

#### `analytics-page.test.tsx`
- **What It Does:** Analytics page tests
- **How It Works:** Tests KPI cards, charts, data loading
- **Why Created:** To verify Analytics UI works correctly

#### `brand-masking.test.ts`
- **What It Does:** Brand masking function tests
- **How It Works:** Tests competitor brand replacement
- **Why Created:** To verify brand masking logic works correctly

#### `dashboard-filters.test.ts`
- **What It Does:** Dashboard filter hook tests
- **How It Works:** Tests filter state changes, URL sync
- **Why Created:** To verify filter logic works correctly

#### `embeddings.test.ts`
- **What It Does:** Text embedding tests
- **How It Works:** Tests embedding generation, dimension validation
- **Why Created:** To verify vector embeddings are generated correctly

#### `entity-extractor.test.ts`
- **What It Does:** Entity extraction tests
- **How It Works:** Tests order ID, tracking number, email extraction
- **Why Created:** To verify entity extraction logic works correctly

#### `errors.test.ts`
- **What It Does:** Error handling tests
- **How It Works:** Tests custom error classes, error formatting
- **Why Created:** To verify error handling system works correctly

#### `export-service.test.ts`
- **What It Does:** Export service tests
- **How It Works:** Tests CSV/Excel generation
- **Why Created:** To verify data export works correctly

#### `hybrid-router.test.ts`
- **What It Does:** Hybrid router tests
- **How It Works:** Tests query routing decisions, search type selection
- **Why Created:** To verify RAG routing logic works correctly

#### `logger.test.ts`
- **What It Does:** Logger utility tests
- **How It Works:** Tests log levels, output formatting
- **Why Created:** To verify logging system works correctly

#### `prompts.test.ts`
- **What It Does:** AI prompts tests
- **How It Works:** Tests prompt generation, template substitution
- **Why Created:** To verify prompt system works correctly

#### `sanitize.test.ts`
- **What It Does:** Sanitization utility tests
- **How It Works:** Tests XSS prevention, input cleaning
- **Why Created:** To verify security sanitization works

#### `semantic-search.test.ts`
- **What It Does:** Semantic search tests
- **How It Works:** Tests query matching, relevance scoring
- **Why Created:** To verify vector search works correctly

---

### Integration Tests (`tests/integration/`)

Tests multiple modules working together.

#### `dashboard-api.test.ts`
- **What It Does:** Dashboard API integration tests
- **How It Works:** Tests stats endpoint, database queries
- **Why Created:** To verify API → Database integration

#### `rag-pipeline.test.ts`
- **What It Does:** RAG pipeline integration tests
- **How It Works:** Tests entity extraction → Search → AI response flow
- **Why Created:** To verify entire RAG system works together

#### `security-middleware.test.ts`
- **What It Does:** Security middleware tests
- **How It Works:** Tests rate limiting, input validation, XSS protection
- **Why Created:** To verify security layers work

---

## Running Tests

```bash
# Run all tests
npm test

# Watch mode
npm run test:watch

# Coverage report
npm run test:coverage

# Specific test file
npm test -- tests/unit/entity-extractor.test.ts

# Pattern matching
npm test -- --grep "entity"
```

---

## Test File Naming

| Pattern | Description |
|---------|-------------|
| `*.test.ts` | Unit test (TypeScript) |
| `*.test.tsx` | Component test (React) |
| `*.spec.ts` | Integration/E2E spec |

---

## Coverage Targets

| Metric | Target | Current |
|--------|--------|---------|
| Statements | 80% | ✓ |
| Branches | 75% | ✓ |
| Functions | 80% | ✓ |
| Lines | 80% | ✓ |

---

## File Structure

```
tests/
├── setup.ts              # Test environment setup
├── fixtures.ts           # Fixtures barrel export
├── fixtures/
│   ├── index.ts
│   ├── dashboard.ts      # Dashboard mock data
│   └── security.ts       # Security test data
├── unit/                 # Unit tests
│   ├── ai-assistant-page.test.tsx
│   ├── ai-chat-api.test.ts
│   ├── analytics-page.test.tsx
│   ├── brand-masking.test.ts
│   ├── dashboard-filters.test.ts
│   ├── embeddings.test.ts
│   ├── entity-extractor.test.ts
│   ├── errors.test.ts
│   ├── export-service.test.ts
│   ├── hybrid-router.test.ts
│   ├── logger.test.ts
│   ├── prompts.test.ts
│   ├── sanitize.test.ts
│   └── semantic-search.test.ts
└── integration/          # Integration tests
    ├── dashboard-api.test.ts
    ├── rag-pipeline.test.ts
    └── security-middleware.test.ts
```

---

## Related Documentation
- [Vitest Config](./root-files.md#vitestconfigts)
- [Security](../features/dashboard/security.md)
