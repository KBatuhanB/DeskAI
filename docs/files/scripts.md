# Scripts Documentation

This document explains utility and development scripts.

---

## Scripts (`scripts/`)

Helper scripts used for development, testing, and data management.

---

### AI & Cost Analysis

#### `analyze-costs.ts`
- **What It Does:** OpenAI API cost analysis
- **How It Works:** Analyzes token usage, compares costs by model
- **Why Created:** To optimize AI costs

#### `bulk-analyze.ts`
- **What It Does:** Bulk ticket analysis
- **How It Works:** Batch analyzes multiple tickets with AI
- **Why Created:** To quickly analyze backlog tickets

---

### PDF Processing

#### `read-pdf.ts`
- **What It Does:** Reads PDF files
- **How It Works:** Extracts text with PDF parsing library
- **Why Created:** To process service guide PDFs

#### `read-pdf.mjs`
- **What It Does:** PDF reading (ESM version)
- **How It Works:** PDF parsing with ES modules
- **Why Created:** Alternative for module compatibility

#### `read-pdf-v2.mjs`
- **What It Does:** Improved PDF reading
- **How It Works:** Better text extraction algorithm
- **Why Created:** To improve PDF parsing quality

#### `pdf-content.txt`
- **What It Does:** Extracted PDF content
- **How It Works:** Raw text extracted from PDF
- **Why Created:** To debug PDF parsing results

---

### Vector System

#### `index-service-guide.ts`
- **What It Does:** Indexes service guide to vector store
- **How It Works:**
  1. Reads PDF content
  2. Splits into chunks
  3. Creates embeddings
  4. Saves to Supabase pgvector
- **Why Created:** To prepare knowledge base for RAG

#### `test-vector-system.ts`
- **What It Does:** Vector system tests
- **How It Works:** Tests embedding generation, similarity search
- **Why Created:** To verify vector system works

#### `check-chunks.ts`
- **What It Does:** Inspects vector chunks
- **How It Works:** Shows size and content of stored chunks
- **Why Created:** To debug chunking quality

#### `check-duplicates.ts`
- **What It Does:** Duplicate embedding check
- **How It Works:** Searches for duplicate content in vector store
- **Why Created:** For data quality control

#### `deep-duplicate-check.ts`
- **What It Does:** Deep duplicate analysis
- **How It Works:** Finds similar chunks using similarity threshold
- **Why Created:** To detect near-duplicate content

#### `optimize-thresholds.ts`
- **What It Does:** Search threshold optimization
- **How It Works:** Tests with different threshold values, finds optimal
- **Why Created:** To improve semantic search quality

---

### Database

#### `test-db.ts`
- **What It Does:** Database connection test
- **How It Works:** Tests Supabase connection and basic queries
- **Why Created:** To verify database setup

#### `inspect-db.ts`
- **What It Does:** Inspects database content
- **How It Works:** Shows table contents and row counts
- **Why Created:** For data inspection and debugging

---

### Entity & Order Testing

#### `test-entity-extractor.ts`
- **What It Does:** Entity extractor tests
- **How It Works:** Tests entity extraction from sample texts
- **Why Created:** To debug entity extraction logic

#### `test-order-lookup.ts`
- **What It Does:** Order lookup tests
- **How It Works:** Tests database query with order ID
- **Why Created:** To verify order service works

---

## Running Scripts

```bash
# Run TypeScript script
npx tsx scripts/analyze-costs.ts

# Run ESM script
node scripts/read-pdf.mjs

# Specific script
npm run script:index-guide
```

---

## Script Categories

| Category | Scripts | Purpose |
|----------|---------|---------|
| **Cost Analysis** | analyze-costs, bulk-analyze | AI cost optimization |
| **PDF Processing** | read-pdf*, pdf-content | Document processing |
| **Vector System** | index-*, check-*, optimize-* | RAG system management |
| **Database** | test-db, inspect-db | Database debugging |
| **Testing** | test-entity-*, test-order-*, test-vector-* | Function tests |

---

## File Structure

```
scripts/
├── analyze-costs.ts        # AI cost analysis
├── bulk-analyze.ts         # Batch ticket analysis
├── check-chunks.ts         # Vector chunk inspection
├── check-duplicates.ts     # Duplicate detection
├── deep-duplicate-check.ts # Similarity-based duplicate check
├── index-service-guide.ts  # Index service guide to vector store
├── inspect-db.ts           # Database inspection
├── optimize-thresholds.ts  # Search threshold optimization
├── pdf-content.txt         # Extracted PDF content
├── read-pdf.mjs            # PDF reader (ESM)
├── read-pdf.ts             # PDF reader (TS)
├── read-pdf-v2.mjs         # Improved PDF reader
├── test-db.ts              # Database connection test
├── test-entity-extractor.ts # Entity extractor test
├── test-order-lookup.ts    # Order lookup test
└── test-vector-system.ts   # Vector system test
```

---

## Related Documentation
- [Vector System](./lib-files.md#ai-vector-module-libaivector)
- [Database](./lib-files.md#database-module-libdb)
