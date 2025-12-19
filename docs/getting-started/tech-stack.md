# Tech Stack

This page explains all the technologies we use and why we chose them.

## Frontend

### Next.js 16
**What it is:** React framework for building web applications

**Why we use it:**
- Server and client components in one project
- Built-in API routes
- Fast performance with automatic optimization
- Easy deployment

**Where we use it:** Everything! The entire app is built with Next.js

### TypeScript 5
**What it is:** JavaScript with type checking

**Why we use it:**
- Catches errors before code runs
- Better IDE autocomplete
- Makes refactoring safer
- Self-documenting code

**Where we use it:** All `.ts` and `.tsx` files

### Tailwind CSS v4
**What it is:** Utility-first CSS framework

**Why we use it:**
- Write styles directly in HTML
- No need to name CSS classes
- Consistent design system
- Smaller bundle size

**Where we use it:** All component styling

### shadcn/ui + Radix UI
**What it is:** Pre-built accessible UI components

**Why we use it:**
- Beautiful components out of the box
- Fully accessible (keyboard navigation, screen readers)
- Customizable with Tailwind
- Copy-paste, not npm install

**Where we use it:** All UI components in `components/ui/`

### Lucide React
**What it is:** Icon library

**Why we use it:**
- Clean, consistent icons
- Tree-shakeable (only import what you use)
- Easy to customize

**Where we use it:** Icons throughout the app

## Backend

### Supabase
**What it is:** PostgreSQL database with extra features

**Why we use it:**
- Managed PostgreSQL database
- Built-in authentication
- Real-time subscriptions
- Generous free tier

**Where we use it:**
- Storing tickets in `Mail` table
- Storing orders in `orders` table
- Vector search with pgvector extension

### OpenAI API
**What it is:** AI models like GPT-4

**Why we use it:**
- Best language understanding
- Reliable API
- Multiple model options

**Where we use it:**
- Sentiment analysis (gpt-4o-mini)
- Priority detection (gpt-4o-mini)
- Reply generation (gpt-4o-mini)
- Text embeddings (text-embedding-3-small)

### Vercel AI SDK
**What it is:** Library for building AI applications

**Why we use it:**
- Easy streaming responses
- Works with OpenAI
- Handle errors automatically
- React hooks included

**Where we use it:**
- Streaming AI replies in `app/api/ai/stream/route.ts`
- `useChat` hook in components

## Utilities

### Zod
**What it is:** Schema validation library

**Why we use it:**
- Validate API responses
- Type-safe schemas
- Better error messages

**Where we use it:**
- Validating AI responses in `lib/ai/services.ts`

### p-limit
**What it is:** Rate limiting library

**Why we use it:**
- Control concurrent API requests
- Prevent hitting rate limits
- Save money on API costs

**Where we use it:**
- OpenAI client in `lib/ai/openai-client.ts`

## Development Tools

### Turbopack
**What it is:** Fast build tool

**Why we use it:**
- Faster development server
- Quick hot reload
- Built into Next.js 16

**Where we use it:** Automatically when running `npm run dev`

### ESLint
**What it is:** Code quality checker

**Why we use it:**
- Find bugs before they happen
- Enforce code style
- Best practices

**Where we use it:** All TypeScript files

## Deployment

### Vercel (Planned)
**What it is:** Cloud platform for Next.js

**Why we'll use it:**
- Made by Next.js creators
- Automatic deployments from Git
- Edge network for fast loading
- Free for small projects

## Cost Comparison

| Service | Free Tier | What We Pay For |
|---------|-----------|-----------------|
| Supabase | 500MB DB, 2GB bandwidth | Nothing yet (under limits) |
| OpenAI | None | ~$0.25 per 1000 tickets |
| Vercel | 100GB bandwidth | Nothing yet (in development) |

**Total Monthly Cost:** ~$5-10 for moderate usage

## Version Lock-in

We specify exact versions to avoid breaking changes:
- Next.js: `16.0.4`
- TypeScript: `5.x`
- Tailwind: `v4`
- AI SDK: `5.x`

This ensures the code works the same way for everyone.

## Why These Choices?

1. **Modern Stack** - Using latest stable versions
2. **Type Safety** - TypeScript everywhere
3. **Cost Efficient** - Open source + free tiers
4. **Developer Experience** - Fast, easy to use
5. **Scalable** - Can handle growth without major changes

## Next Steps

- See [Folder Structure](./folder-structure.md) to understand how code is organized
- Check [Architecture Overview](../architecture/overview.md) for system design
