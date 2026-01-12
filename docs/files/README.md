# File Documentation Index

This folder explains what each file in the project does, how it works, and why it was created.

---

## Documentation Files

| File | Description |
|------|-------------|
| [root-files.md](./root-files.md) | Root directory configuration files (package.json, tsconfig, etc.) |
| [app-files.md](./app-files.md) | Next.js App Router pages and layouts |
| [api-routes.md](./api-routes.md) | API endpoints (/api/*) |
| [components.md](./components.md) | React components (UI, dashboard, layout, tickets) |
| [lib-files.md](./lib-files.md) | Core library modules (AI, DB, utils) |
| [auth-files.md](./auth-files.md) | Authentication system files (sessions, auth context, middleware) |
| [hooks.md](./hooks.md) | Custom React hooks |
| [types.md](./types.md) | TypeScript type definitions and config constants |
| [actions.md](./actions.md) | Next.js Server Actions |
| [tests.md](./tests.md) | Test files and structure |
| [scripts.md](./scripts.md) | Utility scripts |
| [database.md](./database.md) | Supabase database and migrations |

---

## Quick Reference

### Frontend Structure
```
app/                    → Next.js routes (documented in app-files.md)
components/             → UI components (documented in components.md)
hooks/                  → Custom hooks (documented in hooks.md)
```

### Backend Structure
```
app/api/                → API routes (documented in api-routes.md)
actions/                → Server Actions (documented in actions.md)
lib/                    → Core logic (documented in lib-files.md)
```

### Data & Types
```
types/                  → TypeScript types (documented in types.md)
config/                 → Constants (documented in types.md)
supabase/               → Database (documented in database.md)
```

### Development
```
tests/                  → Test files (documented in tests.md)
scripts/                → Utility scripts (documented in scripts.md)
```

---

## File Counts

| Folder | File Count |
|--------|-----------|
| `app/` | ~15 files |
| `components/` | ~25 files |
| `lib/` | ~20 files |
| `hooks/` | 4 files |
| `types/` | 4 files |
| `actions/` | 3 files |
| `tests/` | ~20 files |
| `scripts/` | ~15 files |

---

## How to Use

1. **New developers:** Learn project configuration with [root-files.md](./root-files.md)
2. **Frontend development:** Read [app-files.md](./app-files.md) and [components.md](./components.md)
3. **Backend development:** Read [api-routes.md](./api-routes.md) and [lib-files.md](./lib-files.md)
4. **AI features:** See [lib-files.md](./lib-files.md#ai-module-libai) section
5. **Writing tests:** Read [tests.md](./tests.md)

---

## Related Documentation

- [Project Overview](../getting-started/project-overview.md)
- [Tech Stack](../getting-started/tech-stack.md)
- [Architecture Overview](../architecture/overview.md)
