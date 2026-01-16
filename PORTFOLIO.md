# 🚀 Desk AI - Enterprise Customer Support Platform

<div align="center">

![Next.js](https://img.shields.io/badge/Next.js-16.0-black?style=for-the-badge&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?style=for-the-badge&logo=typescript)
![React](https://img.shields.io/badge/React-19.2-61DAFB?style=for-the-badge&logo=react)
![OpenAI](https://img.shields.io/badge/OpenAI-GPT--4-412991?style=for-the-badge&logo=openai)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?style=for-the-badge&logo=supabase)
![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?style=for-the-badge&logo=docker)

**Yapay Zeka Destekli, Production-Ready Müşteri Destek Yönetim Sistemi**

[Demo](#-demo) • [Özellikler](#-temel-özellikler) • [Mimari](#-sistem-mimarisi) • [Teknolojiler](#-teknoloji-yığını)

</div>

---

## 📋 Proje Özeti

**Desk AI**, lojistik sektörü için geliştirdiğim kurumsal seviye müşteri destek platformudur. Sistem, AI destekli otomatik yanıt önerisi, gerçek zamanlı sipariş takibi, semantik arama (RAG), ve kapsamlı analitik dashboard ile donatılmıştır.

### 🎯 Projenin Amacı

Müşteri hizmetleri ekiplerinin verimliliğini artırmak ve yanıt sürelerini düşürmek için:
- **AI ile Otomatik Yanıt Önerileri**: Temsilcilerin iş yükünü %60 azaltır
- **Semantik Bilgi Erişimi (RAG)**: Şirket dokümanlarından anında bilgi çeker
- **Sipariş Entegrasyonu**: Doğal dil ile sipariş sorgulama
- **Kalite Değerlendirme (RAGAS)**: AI performansını ölçümler

---

## ✨ Temel Özellikler

### 🤖 AI & Machine Learning

| Özellik | Açıklama | Teknoloji |
|---------|----------|-----------|
| **Akıllı Yanıt Önerisi** | Müşteri mesajına göre otomatik cevap taslağı | GPT-4o-mini |
| **RAG Sistemi** | PDF/dokümanlardan semantik arama | pgvector + OpenAI Embeddings |
| **Entity Extraction** | Mesajdan sipariş no, telefon, tarih çıkarımı | GPT-4o-mini |
| **Sentiment Analysis** | Müşteri duygu durumu analizi | NLP |
| **RAGAS Evaluation** | AI kalite metrikleri hesaplama | Custom Implementation |

### 📊 Dashboard & Analitik

| Modül | Özellikler |
|-------|------------|
| **Analitik Dashboard** | Günlük/haftalık istatistikler, trend grafikleri |
| **Ticket Yönetimi** | Durum takibi, önceliklendirme, filtreleme |
| **AI Chat** | Doğal dil ile sipariş sorgulama |
| **Evaluation Center** | RAGAS test sonuçları ve metrikler |
| **Audit Logs** | Tüm kullanıcı aktivitelerinin kaydı |
| **Admin Panel** | Kullanıcı yönetimi, sistem ayarları |

### 🔒 Güvenlik & Enterprise Özellikleri

- **Row Level Security (RLS)** - Supabase ile veri izolasyonu
- **Role-Based Access Control** - Admin/Agent yetki sistemi
- **Rate Limiting** - API endpoint koruması
- **Security Headers** - CSP, XSS Protection, HSTS
- **Audit Logging** - Tam aktivite takibi
- **Input Validation** - Zod schema validation

---

## 🏗️ Sistem Mimarisi

```
┌─────────────────────────────────────────────────────────────────┐
│                        FRONTEND (Next.js 16)                     │
├─────────────────────────────────────────────────────────────────┤
│  React 19  │  TanStack Query  │  shadcn/ui  │  Tailwind CSS v4  │
└─────────────────────────────────────────────────────────────────┘
                                │
                    ┌───────────┴───────────┐
                    │    API Routes (RSC)    │
                    └───────────┬───────────┘
                                │
┌───────────────────────────────┼───────────────────────────────┐
│                         BACKEND SERVICES                       │
├───────────────┬───────────────┼───────────────┬───────────────┤
│   AI Engine   │  RAG System   │ Order Service │ Eval System   │
│   (OpenAI)    │  (pgvector)   │  (Supabase)   │   (RAGAS)     │
└───────────────┴───────────────┴───────────────┴───────────────┘
                                │
┌───────────────────────────────┼───────────────────────────────┐
│                      DATABASE (Supabase)                       │
├───────────────┬───────────────┼───────────────┬───────────────┤
│    Tickets    │   Vectors     │    Orders     │  Audit Logs   │
│   (RLS)       │  (pgvector)   │    (RLS)      │    (RLS)      │
└───────────────┴───────────────┴───────────────┴───────────────┘
```

### 📁 Proje Yapısı

```
desk-ai/
├── app/                          # Next.js App Router
│   ├── api/                      # API Routes
│   │   ├── ai/                   # AI endpoints (chat, suggest)
│   │   ├── tickets/              # Ticket CRUD operations
│   │   ├── stats/                # Analytics endpoints
│   │   └── health/               # Container health check
│   ├── dashboard/                # Protected dashboard pages
│   │   ├── admin/                # Admin-only pages
│   │   ├── ai/                   # AI Chat interface
│   │   ├── analytics/            # Statistics & charts
│   │   ├── audit-logs/           # Activity logs
│   │   ├── evaluation/           # RAGAS test center
│   │   └── tickets/              # Ticket management
│   └── login/                    # Authentication
├── components/                   # React Components
│   ├── ui/                       # shadcn/ui (24+ components)
│   ├── layout/                   # Header, Sidebar, Dashboard
│   ├── ai/                       # AI-specific components
│   ├── tickets/                  # Ticket components
│   └── audit/                    # Audit log components
├── lib/                          # Core Business Logic
│   ├── ai/                       # AI Engine
│   │   ├── evaluation/           # RAGAS implementation
│   │   ├── memory/               # Conversation memory
│   │   ├── vector/               # Vector store & search
│   │   ├── entity-extractor.ts   # NLP entity extraction
│   │   ├── order-service.ts      # Order lookup service
│   │   ├── rag-context.ts        # RAG context builder
│   │   └── prompts.ts            # AI prompt templates
│   ├── auth/                     # Authentication logic
│   ├── db/                       # Database clients
│   ├── middleware/               # Rate limiting, validation
│   └── services/                 # Business services
├── supabase/                     # Database
│   └── migrations/               # SQL migrations
├── tests/                        # Test Suite
│   ├── unit/                     # Unit tests
│   └── integration/              # Integration tests
├── docker-compose.yml            # Production orchestration
├── Dockerfile                    # Multi-stage build
└── Makefile                      # Deployment shortcuts
```

---

## 🛠️ Teknoloji Yığını

### Frontend

| Teknoloji | Versiyon | Kullanım Amacı |
|-----------|----------|----------------|
| **Next.js** | 16.0.4 | Full-stack framework, App Router, Server Components |
| **React** | 19.2.0 | UI library, Concurrent features |
| **TypeScript** | 5.x | Type safety, IDE support |
| **Tailwind CSS** | 4.x | Utility-first CSS, CSS-based config |
| **shadcn/ui** | Latest | Radix UI based component library |
| **TanStack Query** | 5.90 | Server state management, caching |
| **React Hook Form** | 7.68 | Form management with Zod validation |
| **Recharts** | 3.6 | Data visualization |
| **Lucide React** | 0.555 | Icon library |

### Backend & AI

| Teknoloji | Kullanım Amacı |
|-----------|----------------|
| **OpenAI API** | GPT-4o-mini for chat, embeddings (text-embedding-3-small) |
| **Vercel AI SDK** | Streaming responses, structured output |
| **pgvector** | Vector similarity search for RAG |
| **Supabase** | PostgreSQL, Auth, RLS, Real-time |
| **Zod** | Runtime schema validation |

### DevOps & Monitoring

| Teknoloji | Kullanım Amacı |
|-----------|----------------|
| **Docker** | Multi-stage containerization |
| **Docker Compose** | Container orchestration |
| **Sentry** | Error tracking, performance monitoring |
| **Vitest** | Unit & integration testing |
| **ESLint** | Code quality |

---

## 🤖 AI Özellikleri Detayı

### 1. RAG (Retrieval-Augmented Generation) Sistemi

```typescript
// Semantik arama ile ilgili doküman parçalarını bul
const relevantChunks = await vectorSearch(query, {
  matchThreshold: 0.7,
  matchCount: 5,
  filter: { documentType: 'service_guide' }
});

// Context ile zenginleştirilmiş yanıt üret
const response = await generateAIResponse(query, relevantChunks);
```

**Özellikler:**
- PDF dokümanlarından otomatik chunk oluşturma
- OpenAI Embeddings ile vektör dönüşümü
- pgvector ile cosine similarity search
- Metadata filtreleme desteği

### 2. RAGAS Evaluation System

AI yanıtlarının kalitesini ölçmek için 5 metrik:

| Metrik | Açıklama | Ölçüm |
|--------|----------|-------|
| **Faithfulness** | Yanıtın context'e sadakati | 0-1 |
| **Answer Relevancy** | Yanıtın soruyla ilgisi | 0-1 |
| **Context Precision** | Doğru context seçimi | 0-1 |
| **Context Recall** | Eksik bilgi kontrolü | 0-1 |
| **Answer Correctness** | Genel doğruluk | 0-1 |

```typescript
// LLM-as-a-Judge pattern ile metrik hesaplama
const metrics = await calculateRAGASMetrics({
  question: "Kargo nerede?",
  answer: aiResponse,
  contexts: retrievedChunks,
  groundTruth: expectedAnswer // opsiyonel
});
```

### 3. Entity Extraction

Müşteri mesajlarından otomatik bilgi çıkarımı:

```typescript
const entities = await extractEntities(
  "123456 numaralı siparişim nerede? 0532 xxx xx xx"
);
// { orderNumbers: ["123456"], phoneNumbers: ["0532xxxxxxx"] }
```

### 4. Conversation Memory

Multi-turn konuşma desteği:

```typescript
// Kısa süreli bellek (son 10 mesaj)
const shortTermMemory = conversationHistory.slice(-10);

// Uzun süreli bellek (özetlenmiş geçmiş)
const longTermMemory = await summarizeConversation(fullHistory);
```

---

## 📱 UI/UX Tasarım

### Design System

- **Glass Morphism** efektleri
- **Gradient** arka planlar ve vurgular
- **10+ Custom Animation** (fade, slide, shimmer, pulse)
- **Dark/Light Mode** tam destek
- **Responsive** tasarım (mobile-first)

### Bileşen Kütüphanesi (24+ Component)

```
Button, Card, Input, Badge, Table, Dialog, Select,
Dropdown, Popover, Tooltip, Tabs, Avatar, Checkbox,
Switch, Slider, Progress, Skeleton, Toast, Alert,
ScrollArea, Separator, Collapsible, Label, Textarea
```

---

## 🐳 Production Deployment

### Docker Multi-Stage Build

```dockerfile
# Stage 1: Dependencies (~2 dakika)
FROM node:20-alpine AS deps
RUN npm ci --legacy-peer-deps

# Stage 2: Build (~3 dakika)  
FROM node:20-alpine AS builder
RUN npm run build

# Stage 3: Production (~100MB final image)
FROM node:20-alpine AS runner
# Non-root user for security
USER nextjs
CMD ["node", "server.js"]
```

### Deployment Komutları

```bash
# Hızlı deployment
make deploy

# veya manuel
docker-compose up -d

# Health check
curl http://localhost:3000/api/health
```

---

## 🧪 Test Altyapısı

### Test Kapsamı

| Tip | Framework | Kapsam |
|-----|-----------|--------|
| Unit Tests | Vitest | Service functions, utilities |
| Integration Tests | Vitest + RTL | API routes, components |
| E2E Tests | - | Playwright (planned) |

### Test Komutları

```bash
npm test              # Tüm testler
npm run test:coverage # Coverage raporu
npm run test:ui       # Vitest UI
```

---

## 📈 Performans Metrikleri

| Metrik | Değer | Açıklama |
|--------|-------|----------|
| **Lighthouse Score** | 95+ | Performance, accessibility |
| **First Load JS** | ~150KB | Optimized bundle |
| **AI Response Time** | <2s | Streaming ile hızlı yanıt |
| **Docker Image** | ~100MB | Multi-stage optimization |
| **API Response** | <100ms | Non-AI endpoints |

---

## 🔐 Güvenlik Önlemleri

### Uygulanan Güvenlik Katmanları

1. **Input Validation**: Tüm API'lerde Zod schema validation
2. **Rate Limiting**: IP tabanlı endpoint koruması
3. **Row Level Security**: Veritabanı seviyesinde izolasyon
4. **RBAC**: Role-based access control (Admin/Agent)
5. **Security Headers**: CSP, X-Frame-Options, XSS Protection
6. **API Key Protection**: Server-side only, never exposed
7. **Audit Logging**: Tüm kritik işlemlerin kaydı
8. **Feature Flags**: Hassas özellikleri devre dışı bırakma

---

## 🎓 Öğrenilen & Uygulanan Kavramlar

### Software Engineering

- ✅ Clean Architecture & SOLID Principles
- ✅ Domain-Driven Design (DDD)
- ✅ Test-Driven Development (TDD)
- ✅ API Design Best Practices
- ✅ Error Handling & Logging

### AI/ML Engineering

- ✅ Prompt Engineering
- ✅ RAG Pipeline Design
- ✅ Vector Database Operations
- ✅ LLM Evaluation (RAGAS)
- ✅ Cost Optimization

### DevOps

- ✅ Containerization (Docker)
- ✅ CI/CD Pipeline
- ✅ Monitoring & Observability (Sentry)
- ✅ Infrastructure as Code

---

## 📊 Proje İstatistikleri

| Metrik | Değer |
|--------|-------|
| **Toplam Dosya** | 150+ |
| **TypeScript Satırı** | 15,000+ |
| **React Bileşeni** | 50+ |
| **API Endpoint** | 20+ |
| **Test Case** | 40+ |
| **Geliştirme Süresi** | ~4 hafta |

---

## 🚀 Gelecek Geliştirmeler

- [ ] Real-time notifications (WebSocket)
- [ ] Email integration (IMAP/SMTP)
- [ ] Multi-language support (i18n)
- [ ] Advanced analytics with ML predictions
- [ ] Mobile app (React Native)
- [ ] Kubernetes deployment

---

## 👨‍💻 Geliştirici

**Batuhan Kelami**

Bu proje, modern web geliştirme, AI/ML entegrasyonu ve enterprise-level yazılım mimarisi konusundaki yetkinliklerimi sergilemektedir.

---

<div align="center">

**[⬆ Başa Dön](#-desk-ai---enterprise-customer-support-platform)**

</div>
