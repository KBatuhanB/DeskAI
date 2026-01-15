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

#### Authentication & User Management
- [Authentication](./features/authentication.md) - Login, sessions, roles, and security
- [Profile](./features/profile.md) - User profile with real data
- [Settings](./features/settings.md) - User and app settings

#### Dashboard Features
- [Analytics](./features/analytics.md) - Detailed analytics page with metrics and charts
- [AI Assistant](./features/ai-assistant.md) - AI-powered chat assistant with RAG

#### AI Integration
- [Overview](./features/ai-integration/overview.md) - What AI does in DeskAI
- [RAG Pipeline](./features/ai-integration/rag-pipeline.md) - How we use real data with AI
- [Prompt Engineering](./features/ai-integration/prompt-engineering.md) - How we talk to AI
- [Chat Memory](./features/chat-memory.md) - Conversation memory system (20 message limit)

#### Hybrid RAG System
- [Overview](./features/hybrid-rag/overview.md) - What Hybrid RAG means
- [Intent Routing](./features/hybrid-rag/intent-routing.md) - How we decide which data to use
- [Semantic Search](./features/hybrid-rag/semantic-search.md) - How vector search works
- [Vector Store](./features/hybrid-rag/vector-store.md) - How we store and search embeddings

#### Dashboard System
- [Overview](./features/dashboard/overview.md) - Dashboard feature overview
- [Charts](./features/dashboard/charts.md) - Chart components API
- [Filters](./features/dashboard/filters.md) - Filter system documentation
- [Export](./features/dashboard/export.md) - Export functionality

#### Order Service
- [Overview](./features/order-service/overview.md) - How we look up orders
- [Supabase Integration](./features/order-service/supabase-integration.md) - Real database connection

#### Data Management
- [React Query](./features/react-query.md) - Data fetching, caching, and state management
- [Error Tracking](./features/error-tracking.md) - Sentry integration for monitoring
- [Audit Logging](./features/audit-logging.md) - System activity tracking and compliance

### 🧩 Components
Guide to all UI components and their purpose.

- [UI Components](./components/ui-components.md) - Buttons, inputs, cards, etc.
- [Layout Components](./components/layout-components.md) - Sidebar, header, navigation
- [Dashboard Components](./components/dashboard-components.md) - Stats, charts, widgets

### � Security
Security features, validation, and protection mechanisms.

- [Security Overview](./security/README.md) - Security architecture and best practices
- [Input Validation](./security/validation.md) - Zod schemas, XSS prevention, sanitization
- [Rate Limiting](./security/rate-limiting.md) - DDoS protection and request throttling
- [Testing](./security/testing.md) - Vitest setup and security test coverage

### �🔌 API Reference
Information about backend endpoints and actions.

- [API Endpoints](./api/endpoints.md) - REST endpoints for data fetching
- [Server Actions](./api/server-actions.md) - Next.js server actions for mutations

### 📁 File Documentation
Detailed documentation of every file in the project.

- [File Index](./files/README.md) - Complete file documentation index
- [Root Files](./files/root-files.md) - Configuration files (package.json, tsconfig, etc.)
- [App Files](./files/app-files.md) - Next.js pages and layouts
- [API Routes](./files/api-routes.md) - API endpoint files
- [Components](./files/components.md) - All React components
- [Library Files](./files/lib-files.md) - Core logic (AI, DB, utils)
- [Auth Files](./files/auth-files.md) - Authentication system files
- [Hooks](./files/hooks.md) - Custom React hooks
- [Types](./files/types.md) - TypeScript definitions
- [Actions](./files/actions.md) - Server Actions
- [Tests](./files/tests.md) - Test files
- [Scripts](./files/scripts.md) - Utility scripts
- [Database](./files/database.md) - Supabase migrations

---

## 🔍 Quick Links

### I want to...
- **Understand the big picture** → Start with [Project Overview](./getting-started/project-overview.md)
- **Learn about authentication** → Read [Authentication](./features/authentication.md)
- **Set up admin account** → See [Authentication](./features/authentication.md#admin-setup)
- **Learn how AI works** → Read [AI Integration Overview](./features/ai-integration/overview.md)
- **Use the AI Assistant** → Check [AI Assistant](./features/ai-assistant.md)
- **Learn Chat Memory** → See [Chat Memory System](./features/chat-memory.md)
- **View Analytics** → See [Analytics Dashboard](./features/analytics.md)
- **Understand RAG** → Check [RAG Pipeline](./features/ai-integration/rag-pipeline.md)
- **Learn about Hybrid RAG** → Read [Hybrid RAG Overview](./features/hybrid-rag/overview.md)
- **See how orders are fetched** → Check [Order Service](./features/order-service/overview.md)
- **Use React Query for data** → Read [React Query](./features/react-query.md)
- **Set up error tracking** → Check [Error Tracking](./features/error-tracking.md)
- **View system activity logs** → See [Audit Logging](./features/audit-logging.md)
- **Add input validation** → See [Input Validation](./security/validation.md)
- **Add rate limiting** → Check [Rate Limiting](./security/rate-limiting.md)
- **Write tests** → Read [Testing Guide](./security/testing.md)
- **Find a specific component** → Browse [Components](./components/)
- **Add a new API endpoint** → See [API Reference](./api/endpoints.md)
- **Understand auth files** → Check [Auth Files](./files/auth-files.md)
- **Understand what a specific file does** → Check [File Documentation](./files/README.md)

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
