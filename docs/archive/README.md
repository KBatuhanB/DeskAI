# Archived Documentation

This folder contains old documentation files that were reorganized into the new structure.

## Why These Are Archived

The original documentation files were:
- Too long (500-1000 lines each)
- Mixed multiple topics together
- Hard to navigate and find specific information
- Had lots of code examples that made them harder to read

## New Documentation Structure

The content from these files has been reorganized into:

- **getting-started/** - Project overview, tech stack, folder structure
- **architecture/** - System design, code flow, data flow
- **features/** - AI integration, Hybrid RAG, order service
- **components/** - UI components documentation
- **api/** - API endpoints and server actions

See [docs/README.md](../README.md) for the new organization.

## Archived Files

### ARCHITECTURE.md
**Original purpose:** Complete project architecture documentation

**Now split into:**
- [getting-started/project-overview.md](../getting-started/project-overview.md)
- [getting-started/tech-stack.md](../getting-started/tech-stack.md)
- [getting-started/folder-structure.md](../getting-started/folder-structure.md)
- [architecture/overview.md](../architecture/overview.md)
- [architecture/code-flow.md](../architecture/code-flow.md)
- [components/ui-components.md](../components/ui-components.md)

### AI_INTEGRATION_SUMMARY.md
**Original purpose:** Detailed AI integration and RAG pipeline explanation

**Now split into:**
- [features/ai-integration/overview.md](../features/ai-integration/overview.md)
- [features/ai-integration/rag-pipeline.md](../features/ai-integration/rag-pipeline.md)
- [features/ai-integration/prompt-engineering.md](../features/ai-integration/prompt-engineering.md)
- [architecture/code-flow.md](../architecture/code-flow.md)

### ARCHITECTURE-HYBRID-RAG.md
**Original purpose:** Hybrid RAG system documentation

**Now split into:**
- [features/hybrid-rag/overview.md](../features/hybrid-rag/overview.md)
- [features/ai-integration/rag-pipeline.md](../features/ai-integration/rag-pipeline.md)

### SUPABASE_SETUP.md
**Original purpose:** Supabase setup and order service integration

**Now split into:**
- [features/order-service/overview.md](../features/order-service/overview.md)
- [architecture/data-flow.md](../architecture/data-flow.md)

## Should You Use These?

**For learning:** Use the new structured docs in the main docs/ folder

**For reference:** These files are kept for historical reference only

**For updates:** Update the new structured docs, not these archived files

## When Were These Archived?

Date: December 19, 2025

Reason: Improved documentation organization and maintainability
