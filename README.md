# Desk AI - Customer Support Dashboard

Next.js-based customer support system with AI-powered assistance and RAGAS evaluation.

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ 
- npm/yarn/pnpm
- Supabase account
- OpenAI API key

### Installation

1. **Clone and install dependencies:**

```bash
npm install
```

2. **Configure environment variables:**

```bash
# Copy the example file
cp .env.example .env.local

# Edit .env.local with your credentials
# Required:
# - NEXT_PUBLIC_SUPABASE_URL
# - NEXT_PUBLIC_SUPABASE_ANON_KEY  
# - OPENAI_API_KEY
```

3. **Run the development server:**

```bash
npm run dev
```

npm run dev
```

4. **Open [http://localhost:3000](http://localhost:3000)** to see the application.

## ⚠️ Important: Production Deployment

### Security Configuration

**RAGAS Evaluation Features** are disabled by default for security:

```bash
# .env.local (Production)
NEXT_PUBLIC_ENABLE_EVALUATION=false  # Keep false in public deployments!
```

**Why?**
- Each test case uses ~5 OpenAI API requests
- 40 test cases = 240 requests = ~$0.016 per run
- Public access can lead to unauthorized API usage and high costs
Next.js features and API
- [Supabase Documentation](https://supabase.io/docs) - Database and authentication
- [OpenAI API](https://platform.openai.com/docs) - AI integration
- [Zod Documentation](https://zod.dev) - TypeScript-first schema validation
- [Vitest](https://vitest.dev) - Fast unit testing framework

## 🚀
See [SECURITY.md](./SECURITY.md) for full security guidelines.

## 📚 Documentation

- [Security Guidelines](./SECURITY.md) - Security measures and best practices
- [API Documentation](./docs/api/) - API endpoints and usage
- [Validation Guide](./docs/security/validation.md) - Input validation with Zod
- [Rate Limiting](./docs/security/rate-limiting.md) - Rate limiting configuration
- [Testing Guide](./docs/security/testing.md) - Vitest testing setup

## 🧪 Testing

```bash
# Run tests
npm test

# Run tests with coverage
npm run test:coverage

# Run tests in UI mode
npm run test:ui
```

## 🛠️ Development Scripts

```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server
npm run lint         # Run ESLint
npm run test         # Run tests
npm run test:watch   # Run tests in watch mode
```

## 📦 Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript (strict mode)
- **Database**: Supabase (PostgreSQL)
- **AI**: OpenAI GPT-4
- **UI**: Tailwind CSS + shadcn/ui
- **Validation**: Zod
- **Testing**: Vitest + React Testing Library
- **Rate Limiting**: In-memory (development) / Redis (production recommended)

## 🔒 Security Features

- ✅ Input validation & sanitization (Zod)
- ✅ Rate limiting on all API endpoints
- ✅ XSS & SQL injection prevention
- ✅ Comprehensive error handling
- ✅ API cost protection (RAGAS feature toggle)
- ✅ Security headers configured

## 📊 Features

- 📧 Email ticket management
- 🤖 AI-powered reply suggestions
- 📈 Analytics dashboard
- 🧪 RAGAS evaluation system (optional)
- 🔍 Semantic search with RAG
- 💬 AI chat assistant
- 🎯 Sentiment analysis

## Learn More

To learn more about the technologies used:

- [Next.js Documentation](https://nextjs.org/docs) - Next.js features and API
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel
## 🚀 Deploy on Vercel

Deploy your Next.js app on [Vercel Platform](https://vercel.com/new).

**Important:** Configure environment variables in Vercel dashboard:

```bash
# Required
NEXT_PUBLIC_SUPABASE_URL=your_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_key
OPENAI_API_KEY=your_key

# Security (keep false for public deployments)
NEXT_PUBLIC_ENABLE_EVALUATION=false
```

See [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for details.

## 📝 License

This project is proprietary software.

## 🤝 Contributing

This is a private project. For contributions, please contact the maintainers.

## 📧 Support

For questions or issues, please contact the development team
Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
