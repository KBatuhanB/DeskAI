# DeskAI Documentation

Welcome to the DeskAI project documentation. This guide helps you understand how the system works and where to find specific information.

> **Note:** This documentation was reorganized on December 19, 2025. Old files are in the [archive](./archive/) folder.

## 📚 Documentation Structure

### 🚀 Getting Started
New to the project? Start here to understand the basics.

- [Project Overview](./getting-started/project-overview.md) - What DeskAI does and why it exists
- [Tech Stack](./getting-started/tech-stack.md) - Technologies and tools we use
- [Folder Structure](./getting-started/folder-structure.md) - How the code is organized

### 🏗️ Architecture
Understand how the system is built and how data flows.

- [System Overview](./architecture/overview.md) - High-level architecture design
- [Code Flow](./architecture/code-flow.md) - How requests move through the system
- [Data Flow](./architecture/data-flow.md) - How data travels from database to UI

### ✨ Features
Deep dive into specific features and how they work.

#### AI Integration
- [Overview](./features/ai-integration/overview.md) - What AI does in DeskAI
- [RAG Pipeline](./features/ai-integration/rag-pipeline.md) - How we use real data with AI
- [Prompt Engineering](./features/ai-integration/prompt-engineering.md) - How we talk to AI

#### Hybrid RAG System
- [Overview](./features/hybrid-rag/overview.md) - What Hybrid RAG means
- [Intent Routing](./features/hybrid-rag/intent-routing.md) - How we decide which data to use
- [Semantic Search](./features/hybrid-rag/semantic-search.md) - How vector search works
- [Vector Store](./features/hybrid-rag/vector-store.md) - How we store and search embeddings

#### Order Service
- [Overview](./features/order-service/overview.md) - How we look up orders
- [Supabase Integration](./features/order-service/supabase-integration.md) - Real database connection

### 🧩 Components
Guide to all UI components and their purpose.

- [UI Components](./components/ui-components.md) - Buttons, inputs, cards, etc.
- [Layout Components](./components/layout-components.md) - Sidebar, header, navigation
- [Dashboard Components](./components/dashboard-components.md) - Stats, charts, widgets

### 🔌 API Reference
Information about backend endpoints and actions.

- [API Endpoints](./api/endpoints.md) - REST endpoints for data fetching
- [Server Actions](./api/server-actions.md) - Next.js server actions for mutations

---

## 🔍 Quick Links

### I want to...
- **Understand the big picture** → Start with [Project Overview](./getting-started/project-overview.md)
- **Learn how AI works** → Read [AI Integration Overview](./features/ai-integration/overview.md)
- **Understand RAG** → Check [RAG Pipeline](./features/ai-integration/rag-pipeline.md)
- **Learn about Hybrid RAG** → Read [Hybrid RAG Overview](./features/hybrid-rag/overview.md)
- **See how orders are fetched** → Check [Order Service](./features/order-service/overview.md)
- **Find a specific component** → Browse [Components](./components/)
- **Add a new API endpoint** → See [API Reference](./api/endpoints.md)

---

## 📝 Documentation Guidelines

When updating or adding documentation:

1. **Keep it simple** - Use easy English that anyone can understand
2. **Explain the "why"** - Don't just say what code does, explain why it exists
3. **Keep code examples short** - Show only what's needed to understand the concept
4. **Use real examples** - Reference actual files and real scenarios
5. **Update the index** - Add new pages to this README

---

## 🗂️ Archive

Old documentation files are kept in the [archive](./archive/) folder for reference.
