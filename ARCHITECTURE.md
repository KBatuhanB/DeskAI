# 🏗️ DeskAI - Proje Mimari Dokümantasyonu

> **Proje:** DeskAI - Akıllı Müşteri Talep Yönetim Paneli  
> **Şirket:** Nova Lojistik Kargo  
> **Son Güncelleme:** 11 Aralık 2025

---

## 📋 İçindekiler

1. [Proje Özeti](#-proje-özeti)
2. [Teknoloji Stack](#-teknoloji-stack)
3. [Klasör Yapısı](#-klasör-yapısı)
4. [Kod Akış Sırası](#-kod-akış-sırası)
5. [Dosya Detayları](#-dosya-detayları)
6. [Veri Akışı](#-veri-akışı)

---

## 🎯 Proje Özeti

**Amaç:** AI destekli müşteri destek sistemi. Gelen ticket'ları otomatik analiz eder, sentiment/öncelik belirler ve GPT-4o ile yanıt önerileri sunar.

**Hedef:** Destek ekibinin iş yükünü %70 azaltmak.

**Özellikler:**
- ✅ Dashboard (istatistikler, sentiment dağılımı)
- ✅ Ticket yönetimi (listeleme, filtreleme, detay görüntüleme)
- ✅ AI sentiment/priority analizi (GPT-4o-mini)
- ✅ AI yanıt önerisi (GPT-4o entegrasyonu)
- ✅ Streaming responses (Vercel AI SDK)
- ✅ Token kullanım ve maliyet takibi
- 🚧 Supabase Realtime (canlı güncellemeler)
- 🚧 CRUD formu (yeni ticket oluşturma)

---

## 🛠️ Teknoloji Stack

| Kategori | Teknoloji | Versiyon | Kullanım Amacı |
|----------|-----------|----------|----------------|
| **Framework** | Next.js | 16.0.4 | Server components, App Router, Turbopack |
| **Language** | TypeScript | 5.x | Type safety |
| **Database** | Supabase | - | PostgreSQL hosting, Realtime |
| **Styling** | Tailwind CSS | v4 | CSS utility framework |
| **UI Library** | shadcn/ui + Radix UI | - | Accessible components |
| **Icons** | Lucide React | - | Icon library |
| **AI** | OpenAI GPT-4o/4o-mini | - | Yanıt önerisi ve analiz |
| **AI SDK** | Vercel AI SDK | 5.x | Streaming responses |
| **Rate Limiting** | p-limit | - | Concurrent request limiting |
| **Validation** | Zod | - | Response validation |
| **Deployment** | Vercel | - | Production hosting (planned) |

---

## 📁 Klasör Yapısı

```
desk-ai/
├── app/                          # Next.js App Router pages
│   ├── globals.css              # Global styles + Tailwind config
│   ├── layout.tsx               # Root layout (HTML wrapper)
│   ├── page.tsx                 # Homepage (redirect to /dashboard)
│   └── dashboard/               # Dashboard area
│       ├── layout.tsx           # Dashboard layout (Sidebar + Header)
│       ├── page.tsx             # Dashboard homepage
│       └── tickets/             # Ticket pages
│           ├── page.tsx         # Ticket list page
│           └── [id]/
│               └── page.tsx     # Ticket detail page
│
├── components/                   # React components
│   ├── ui/                      # Base UI components (10 files)
│   │   ├── button.tsx
│   │   ├── card.tsx
│   │   ├── badge.tsx
│   │   ├── input.tsx
│   │   ├── textarea.tsx
│   │   ├── skeleton.tsx
│   │   ├── select.tsx
│   │   ├── dialog.tsx
│   │   ├── dropdown-menu.tsx
│   │   └── table.tsx
│   │
│   ├── layout/                  # Layout components
│   │   ├── Sidebar.tsx          # Left navigation menu
│   │   └── Header.tsx           # Top bar (search, notifications, profile)
│   │
│   ├── dashboard/               # Dashboard-specific components
│   │   ├── StatsCard.tsx        # Stat card with icon and trend
│   │   ├── SentimentOverview.tsx # Sentiment distribution chart
│   │   └── RecentTickets.tsx    # Recent 5 tickets widget
│   │
│   └── tickets/                 # Ticket-specific components
│       ├── TicketTable.tsx      # Ticket data table
│       └── TicketFilters.tsx    # Filter controls (search, status, etc.)
│
├── lib/                          # Utility libraries
│   ├── ai/                      # AI module (GPT-4o integration)
│   │   ├── openai-client.ts     # OpenAI client + rate limiting
│   │   ├── prompts.ts           # Prompt engineering templates
│   │   ├── services.ts          # Core AI service functions
│   │   ├── cost-tracker.ts      # Token usage & cost tracking
│   │   └── index.ts             # Central exports
│   ├── db/
│   │   ├── supabase.ts          # Supabase client instance
│   │   └── queries.ts           # Database query functions
│   └── utils.ts                 # Helper functions (formatDate, normalizeStatus, etc.)
│
├── actions/                      # Server Actions
│   ├── ticket-actions.ts        # CRUD operations for tickets
│   └── ai-actions.ts            # AI-related operations (sentiment, priority, reply)
│
├── hooks/                        # React Hooks
│   ├── useTickets.ts            # Fetch tickets with filters
│   ├── useDashboardStats.ts     # Fetch dashboard statistics
│   └── useAIReply.ts            # AI reply streaming hook
│
├── types/                        # TypeScript types
│   └── ticket.ts                # Ticket type definitions
│
├── config/                       # Configuration files
│   └── constants.ts             # Status, sentiment, priority configs
│
└── scripts/                      # Utility scripts
    └── inspect-db.ts            # Database inspection script
```

---

## 🔄 Kod Akış Sırası

### **Kullanıcı Uygulamayı Açtığında:**

```
1. localhost:3000 açılır
        ↓
2. app/layout.tsx (Root Layout)
   - HTML wrapper
   - Inter font yüklenir
   - globals.css import edilir
        ↓
3. app/page.tsx (Homepage)
   - redirect('/dashboard')
        ↓
4. app/dashboard/layout.tsx (Dashboard Layout)
   - Sidebar + Header render edilir
        ↓
5. components/layout/Sidebar.tsx + Header.tsx
   - Navigasyon menüsü
   - Arama kutusu
        ↓
6. app/dashboard/page.tsx (Dashboard Page)
   - useDashboardStats() hook çağrılır
   - useTickets({ limit: 5 }) hook çağrılır
        ↓
7. hooks/useDashboardStats.ts + useTickets.ts
   - fetch('/api/stats')
   - fetch('/api/tickets?limit=5')
        ↓
8. app/api/stats/route.ts + app/api/tickets/route.ts
   - getDashboardStats() çağrılır
   - getTickets() çağrılır
        ↓
9. lib/db/queries.ts
   - Supabase query'leri execute edilir
        ↓
10. Supabase Database
    - "Mail" tablosundan data çekilir
        ↓
11. Data Geri Döner
    - API → Hooks → Page → Components
        ↓
12. StatsCard, SentimentOverview, RecentTickets render edilir
```

---

## 📄 Dosya Detayları

### **1. GLOBAL CONFIGURATION**

#### `app/globals.css`
**Ne İş Yapar:** Tailwind CSS'i import eder ve CSS değişkenlerini tanımlar.

**İçerik:**
- `@import "tailwindcss"` - Tailwind v4 import
- `:root` - Light tema renk değişkenleri
- `.dark` - Dark tema renk değişkenleri
- `@layer base` - HTML element stilleri
- `@layer utilities` - Custom utility sınıfları

**Kullanım:** Tüm component'ler bu değişkenleri kullanır (`bg-card`, `text-primary`)

**Neden Oluşturuldu:** Tek yerden tema yönetimi, shadcn/ui uyumluluğu

---

### **2. ROOT LAYOUTS**

#### `app/layout.tsx`
**Ne İş Yapar:** Uygulamanın en dış HTML wrapper'ı.

**İçerik:**
- HTML `<html>` ve `<body>` etiketleri
- Inter font yüklemesi
- SEO metadata (title, description)
- `children` prop ile sayfa içeriği

**Kullanım:** Next.js'in zorunlu root layout dosyası

**Neden Oluşturuldu:** Tüm sayfalara global font ve metadata uygulamak

---

#### `app/page.tsx`
**Ne İş Yapar:** Ana sayfa - `/dashboard`'a yönlendirme yapar.

**İçerik:**
- `redirect('/dashboard')` fonksiyon çağrısı

**Kullanım:** Kullanıcı `localhost:3000` açınca otomatik redirect

**Neden Oluşturuldu:** Landing page yerine direkt dashboard göstermek

---

#### `app/dashboard/layout.tsx`
**Ne İş Yapar:** Dashboard alanının layout'u (Sidebar + Header + Content).

**İçerik:**
- Flexbox yapısı: sol sidebar, sağ content area
- `<Sidebar />` component
- `<Header />` component
- `children` prop ile sayfa içeriği

**Kullanım:** `/dashboard/*` altındaki tüm sayfalara uygulanır

**Neden Oluşturuldu:** Kod tekrarını önlemek, nested layout pattern

---

### **3. LAYOUT COMPONENTS**

#### `components/layout/Sidebar.tsx`
**Ne İş Yapar:** Sol navigasyon menüsü.

**İçerik:**
- Navigation links (Dashboard, Tickets, AI Analytics, Settings)
- Active link highlighting (`usePathname()`)
- Collapse/expand özelliği
- İkonlar (Lucide React)

**Kullanım:** Dashboard layout'unda render edilir

**Neden Oluşturuldu:** Sayfalar arası navigasyon

---

#### `components/layout/Header.tsx`
**Ne İş Yapar:** Üst navigasyon barı.

**İçerik:**
- Arama input'u (UI only, şimdilik)
- Bildirim ikonu (badge ile sayı)
- Kullanıcı profil dropdown (Profil, Ayarlar, Çıkış)

**Kullanım:** Dashboard layout'unda render edilir

**Neden Oluşturuldu:** Kullanıcı aksiyonları (search, notifications, logout)

---

### **4. BASE UI COMPONENTS**

#### `components/ui/button.tsx`
**Ne İş Yapar:** Stillendirilmiş buton component'i.

**İçerik:**
- Variants: `default`, `destructive`, `outline`, `secondary`, `ghost`, `link`
- Sizes: `default`, `sm`, `lg`, `icon`
- `React.forwardRef` ile ref forwarding

**Kullanım:** `<Button variant="destructive">Sil</Button>`

**Neden Oluşturuldu:** Tutarlı buton stilleri, kod tekrarını önleme

---

#### `components/ui/card.tsx`
**Ne İş Yapar:** Kart container component'i.

**İçerik:**
- `Card` - Ana container
- `CardHeader`, `CardTitle`, `CardDescription`
- `CardContent`, `CardFooter`

**Kullanım:** Dashboard kartları, widget'lar için

**Neden Oluşturuldu:** Composition pattern, tutarlı kart görünümü

---

#### `components/ui/badge.tsx`
**Ne İş Yapar:** Durum etiketi component'i.

**İçerik:**
- Variants: `default`, `success`, `warning`, `destructive`, `info`
- Pill shape (rounded-full)

**Kullanım:** `<Badge variant="success">Çözüldü</Badge>`

**Neden Oluşturuldu:** Ticket status, sentiment, priority göstermek

---

#### `components/ui/input.tsx`
**Ne İş Yapar:** Stillendirilmiş input alanı.

**İçerik:**
- Tüm input tipleri desteklenir (text, email, password)
- Focus ring animasyonu
- Placeholder styling

**Kullanım:** Form inputları, arama kutusu

**Neden Oluşturuldu:** Tutarlı input stilleri

---

#### `components/ui/textarea.tsx`
**Ne İş Yapar:** Çok satırlı metin girişi.

**İçerik:**
- Minimum 80px yükseklik
- Resize özelliği
- Focus ring animasyonu

**Kullanım:** AI reply düzenleme, mesaj yazma

**Neden Oluşturuldu:** Uzun metin girişleri için

---

#### `components/ui/skeleton.tsx`
**Ne İş Yapar:** Loading placeholder component'i.

**İçerik:**
- Pulse animasyonu
- Gri background
- Width/height prop'ları ile özelleştirilebilir

**Kullanım:** `<Skeleton className="h-4 w-[200px]" />`

**Neden Oluşturuldu:** Profesyonel loading deneyimi

---

#### `components/ui/select.tsx`
**Ne İş Yapar:** Dropdown seçim kutusu.

**İçerik:**
- Native `<select>` wrapper
- `options` array prop
- `placeholder` desteği

**Kullanım:** Ticket filtreleri, form select'leri

**Neden Oluşturuldu:** Stillendirilmiş select element

---

#### `components/ui/dialog.tsx`
**Ne İş Yapar:** Modal dialog component'i.

**İçerik:**
- Overlay (backdrop)
- Close on outside click
- `open` ve `onOpenChange` props
- `DialogHeader`, `DialogContent`, `DialogFooter`

**Kullanım:** Ticket oluşturma/düzenleme formu (planned)

**Neden Oluşturuldu:** Modal pencereler için

---

#### `components/ui/dropdown-menu.tsx`
**Ne İş Yapar:** Açılır menü component'i.

**İçerik:**
- Context API ile state yönetimi
- `DropdownMenuTrigger`, `DropdownMenuContent`, `DropdownMenuItem`
- Click outside to close

**Kullanım:** Header profil menüsü, ticket row aksiyonları

**Neden Oluşturuldu:** Dropdown menüler için

---

#### `components/ui/table.tsx`
**Ne İş Yapar:** Veri tablosu component'leri.

**İçerik:**
- `Table`, `TableHeader`, `TableBody`
- `TableRow`, `TableHead`, `TableCell`
- Responsive scroll wrapper

**Kullanım:** Ticket listesi tablosu

**Neden Oluşturuldu:** Stillendirilmiş tablo yapısı

---

### **5. DASHBOARD COMPONENTS**

#### `components/dashboard/StatsCard.tsx`
**Ne İş Yapar:** İstatistik kartı component'i.

**İçerik:**
- Icon, title, value, trend (opsiyonel)
- Trend arrow (up/down) ve yüzde
- Card wrapper

**Kullanım:** Dashboard'daki 4 stat kartı (Toplam Talep, Açık, Çözüldü, AI Skoru)

**Neden Oluşturuldu:** Dashboard istatistiklerini göstermek

---

#### `components/dashboard/SentimentOverview.tsx`
**Ne İş Yapar:** Sentiment dağılımı grafiği.

**İçerik:**
- 4 sentiment tipi: Angry, Neutral, Satisfied, Potential
- Her biri için progress bar
- Yüzde hesaplama
- `SENTIMENT_CONFIG`'den emoji ve renkler

**Kullanım:** Dashboard'da sentiment analizi widget'ı

**Neden Oluşturuldu:** AI sentiment analizinin görselleştirilmesi

---

#### `components/dashboard/RecentTickets.tsx`
**Ne İş Yapar:** Son 5 ticket'ı liste halinde gösterir.

**İçerik:**
- Ticket card list
- Sentiment emoji, müşteri adı, mesaj önizleme
- Status badge, tarih
- "Tümünü Gör" linki
- `normalizeStatus()` helper ile case-insensitive status

**Kullanım:** Dashboard'da son aktivite widget'ı

**Neden Oluşturuldu:** Hızlı ticket erişimi

---

### **6. TICKET COMPONENTS**

#### `components/tickets/TicketFilters.tsx`
**Ne İş Yapar:** Ticket filtreleme kontrolleri.

**İçerik:**
- Search input (müşteri adı, mesaj)
- Status select (Açık, İşlemde, Kapalı)
- Sentiment select
- Priority select
- `onFilterChange` callback

**Kullanım:** Ticket listesi sayfasında

**Neden Oluşturuldu:** Kullanıcının hızlıca ticket bulması

---

#### `components/tickets/TicketTable.tsx`
**Ne İş Yapar:** Ticket listesi tablosu.

**İçerik:**
- Tablo kolonları: ID, Müşteri, Mesaj, Durum, Duygu, Öncelik, Tarih, Aksiyonlar
- Sentiment emoji gösterimi
- Badge'ler (status, priority)
- Dropdown menü (Görüntüle, İşleme Al, Kapat, Sil)
- `normalizeStatus()` helper ile case-insensitive status
- Null-safe erişim (empty sentiment/priority için "-" gösterir)

**Kullanım:** Ticket listesi sayfasında

**Neden Oluşturuldu:** Ana ticket yönetim tablosu

---

### **7. PAGES**

#### `app/dashboard/page.tsx`
**Ne İş Yapar:** Dashboard ana sayfası.

**İçerik:**
- `useDashboardStats()` hook ile istatistikleri çeker
- `useTickets({ limit: 5 })` hook ile son 5 ticket'ı çeker
- Loading state (Skeleton)
- Error state
- 4x StatsCard grid
- SentimentOverview + RecentTickets grid

**Kullanım:** `/dashboard` URL'i

**Neden Oluşturuldu:** Yöneticinin genel durumu görmesi

---

#### `app/dashboard/tickets/page.tsx`
**Ne İş Yapar:** Ticket listesi sayfası.

**İçerik:**
- `useTickets({ limit: 50 })` hook ile tüm ticket'ları çeker
- Client-side filtering (useMemo)
- TicketFilters component
- TicketTable component
- "Yenile" ve "Yeni Talep" butonları
- `handleStatusChange` ve `handleDelete` aksiyonları

**Kullanım:** `/dashboard/tickets` URL'i

**Neden Oluşturuldu:** Ana ticket yönetim ekranı

---

#### `app/dashboard/tickets/[id]/page.tsx`
**Ne İş Yapar:** Ticket detay sayfası.

**İçerik:**
- `useParams()` ile URL'den ID alır
- `useEffect` ile ticket detayını çeker
- Sol: Müşteri mesajı + AI Cevap Asistanı paneli
- Sağ: Detaylar sidebar + Hızlı Aksiyonlar
- "AI Cevap Öner" butonu (`generateAIReplyAction`)
- Status değiştirme butonları
- `normalizeStatus()` helper ile case-insensitive status

**Kullanım:** `/dashboard/tickets/123` URL'i

**Neden Oluşturuldu:** Killer feature - AI destekli yanıt önerisi

---

### **8. DATABASE LAYER**

#### `lib/db/supabase.ts`
**Ne İş Yapar:** Supabase client instance oluşturur.

**İçerik:**
- `createClient()` fonksiyonu
- Environment variables (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`)

**Kullanım:** Tüm database query'lerinde kullanılır

**Neden Oluşturuldu:** Tek bir Supabase client instance

---

#### `lib/db/queries.ts`
**Ne İş Yapar:** Database query fonksiyonları.

**İçerik:**
- `getTickets(filters)` - Ticket listesi çeker, filtreleme destekler
- `getTicketById(id)` - Tek ticket detayı çeker
- `getDashboardStats()` - Dashboard istatistiklerini çeker
- `createTicket(data)` - Yeni ticket oluşturur (planned)
- `updateTicket(id, data)` - Ticket günceller
- `deleteTicket(id)` - Ticket siler

**Kullanım:** API routes ve server actions'ta çağrılır

**Neden Oluşturuldu:** Database logic'i bir yerde toplamak

---

### **9. API ROUTES**

#### `app/api/tickets/route.ts`
**Ne İş Yapar:** Ticket listesi API endpoint'i.

**İçerik:**
- GET handler: `getTickets()` çağrır
- Query params: `limit`, `status`, `sentiment`, `priority`
- JSON response döner

**Kullanım:** `fetch('/api/tickets?limit=50')`

**Neden Oluşturuldu:** Frontend'in ticket data çekmesi

---

#### `app/api/tickets/[id]/route.ts`
**Ne İş Yapar:** Tek ticket detay API endpoint'i.

**İçerik:**
- GET handler: `getTicketById(id)` çağrır
- JSON response döner

**Kullanım:** `fetch('/api/tickets/123')`

**Neden Oluşturuldu:** Ticket detay sayfası için data

---

#### `app/api/stats/route.ts`
**Ne İş Yapar:** Dashboard istatistikleri API endpoint'i.

**İçerik:**
- GET handler: `getDashboardStats()` çağrır
- JSON response döner

**Kullanım:** `fetch('/api/stats')`

**Neden Oluşturuldu:** Dashboard istatistikleri için

---

### **10. SERVER ACTIONS**

#### `actions/ticket-actions.ts`
**Ne İş Yapar:** Ticket CRUD server actions.

**İçerik:**
- `createTicketAction(data)` - Yeni ticket oluşturur (planned)
- `updateTicketAction(id, data)` - Ticket günceller
- `deleteTicketAction(id)` - Ticket siler
- `'use server'` directive

**Kullanım:** Form submit, button onClick'lerde çağrılır

**Neden Oluşturuldu:** Server-side mutations (Next.js pattern)

---

#### `actions/ai-actions.ts`
**Ne İş Yapar:** AI işlemleri server actions.

**İçerik:**
- `analyzeTicketAction(ticketId)` - Ticket'ı analiz edip sentiment/priority belirler
- `generateAIReplyAction(ticketId, messageText)` - AI yanıt önerisi oluşturur
- `getAIHealthAction()` - AI servisinin durumunu kontrol eder
- `'use server'` directive

**Kullanım:** "AI ile Analiz Et" ve "AI Cevap Öner" butonlarında çağrılır

**Neden Oluşturuldu:** OpenAI API çağrılarını server-side yapmak (API key güvenliği)

---

### **11.5. AI MODULE (lib/ai/) - RAG Architecture**

> **🚀 Machine Learning Engineer Level Implementation**
> 
> Bu modül "Retrieval-Augmented Generation (RAG)" mimarisi kullanmaktadır.
> Saf prompt engineering yerine, veritabanından alınan gerçek verilerle
> zenginleştirilmiş yapay zeka yanıtları üretir.

#### RAG Mimari Akışı

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         DeskAI RAG PIPELINE                                 │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐    ┌───────────┐  │
│  │   Customer   │    │    Entity    │    │    Order     │    │    RAG    │  │
│  │   Message    │───▶│   Extractor  │───▶│   Service    │───▶│  Context │ │
│  │              │    │ (NER Module) │    │  (Mock DB)   │    │  Builder  │  │
│  └──────────────┘    └──────────────┘    └──────────────┘    └─────┬─────┘  │
│                                                                     │       │
│                                                                     ▼       │
│                      ┌──────────────────────────────────────────────────┐   │
│                      │              PROMPT INJECTION                    │   │
│                      │  ┌────────────────────────────────────────────┐  │   │
│                      │  │ System Data + Priority Override + Facts    │  │   │
│                      │  └────────────────────────────────────────────┘  │   │
│                      └──────────────────────────────────────────────────┘   │
│                                          │                                  │
│                                          ▼                                  │
│  ┌──────────────┐    ┌──────────────────────────────────────────────────┐   │
│  │   OpenAI     │◀───│           RAG-Enhanced Prompts                   │   │
│  │   GPT-4o     │    │  (Sentiment + Priority + Reply Generation)       │   │
│  └──────┬───────┘    └──────────────────────────────────────────────────┘   │
│         │                                                                   │
│         ▼                                                                   │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │                     DATA-DRIVEN AI RESPONSE                           │   │
│  │  • Sentiment based on TONE (not facts)                               │   │
│  │  • Priority based on SYSTEM DATA (can override sentiment)            │   │
│  │  • Reply based on VERIFIED ORDER DATA (no hallucination)             │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

#### RAG vs Traditional Prompt Engineering

| Aspect | Traditional (Before) | RAG (After) |
|--------|---------------------|-------------|
| Priority Logic | Based on sentiment only | Based on verified system data |
| Reply Content | Generic templates | Factual, order-specific responses |
| Hallucination Risk | High (AI invents details) | Low (uses real database) |
| Lost Package | May miss if customer is polite | ALWAYS escalated to urgent |
| Data Integration | None | Full order lookup + context injection |

---

#### `lib/ai/entity-extractor.ts` (NEW - RAG Step 1)
**Ne İş Yapar:** Named Entity Recognition (NER) - Müşteri mesajından business entity'leri çıkarır.

**İçerik:**
- `extractEntities(text)` - Ana extraction fonksiyonu
- `extractOrderIds(text)` - Sipariş numaralarını bulur (ORD-XXXXX, #12345, etc.)
- `hasOrderReference(text)` - Hızlı sipariş referansı kontrolü
- Regex pattern'ları: Türkçe/İngilizce sipariş referansları
- Confidence scoring (HIGH, MEDIUM, LOW)

**Kullanım:**
```typescript
const result = extractEntities("Siparişim ORD-12345 nerede?");
// result.primaryOrderId = "ORD-12345"
// result.entities = [{ type: 'ORDER_ID', value: 'ORD-12345', confidence: 0.95 }]
```

**Neden Oluşturuldu:** RAG pipeline'ın ilk adımı - neyi araştıracağımızı belirler

---

#### `lib/ai/order-service.ts` (NEW - RAG Step 2)
**Ne İş Yapar:** Mock database layer - Supabase'i simüle eden sipariş servisi.

**İçerik:**
- `lookupOrder(orderId)` - Tek sipariş sorgulama
- `lookupOrders(orderIds)` - Batch sipariş sorgulama
- `getOrderStatusSummary(order)` - Durum özeti (problematic, severity)
- `isUrgentOrder(order)` - Aciliyet kontrolü
- Mock data: 5 farklı senaryo (DELIVERED, IN_TRANSIT, LOST, DELAYED, PROCESSING)

**Mock Senaryolar:**
| Order ID | Status | Scenario |
|----------|--------|----------|
| ORD-12345 | IN_TRANSIT | Normal teslimat |
| ORD-67890 | DELIVERED | Başarılı teslim |
| ORD-99999 | LOST | ⚠️ Kayıp kargo |
| ORD-55555 | DELAYED | 5 gün gecikmeli |
| ORD-11111 | PROCESSING | Hazırlanıyor |

**Kullanım:**
```typescript
const result = await lookupOrder("ORD-99999");
// result.order.status = "LOST"
// result.order.statusSummary.problemSeverity = "CRITICAL"
```

**Neden Oluşturuldu:** Production'da Supabase ile değiştirilecek mock layer

---

#### `lib/ai/rag-context.ts` (NEW - RAG Step 3)
**Ne İş Yapar:** Context builder - Alınan verileri AI prompt'larına inject edilebilir hale getirir.

**İçerik:**
- `buildRAGContext(entities, orderData, message)` - Tam context oluşturur
- `shouldEscalatePriority(context)` - Escalation kontrolü
- Priority recommendation logic:
  - LOST → ALWAYS urgent
  - DELAYED > 7 days → urgent
  - DELAYED 3-6 days → minimum high
- `promptInjection` object: systemDataSection, factualContext, priorityGuidance, replyGuidelines

**Kullanım:**
```typescript
const context = buildRAGContext(extractionResult, orderData, message);
// context.hasSystemData = true
// context.priorityRecommendation.overridesSentiment = true
// context.promptInjection.systemDataSection = "Order ORD-99999: LOST..."
```

**Neden Oluşturuldu:** Entity ve Order verilerini AI-ready prompt injection'a dönüştürür

---

#### `lib/ai/openai-client.ts`
**Ne İş Yapar:** OpenAI client ve rate limiter konfigürasyonu.

**İçerik:**
- `OPENAI_CONFIG` - API key, organization, model isimleri
- `AI_MODELS` - PRIMARY (gpt-4o), FAST (gpt-4o-mini)
- `openai` - Direct API client instance
- `openaiProvider` - Vercel AI SDK provider
- `rateLimiter` - p-limit ile 5 concurrent request limiti
- `parseOpenAIError()` - Hata mesajı parsing
- `isOpenAIConfigured()` - Config kontrolü

**Kullanım:** AI servisleri ve streaming route'lar tarafından kullanılır

**Neden Oluşturuldu:** OpenAI client'ı tek bir yerden yönetmek, rate limiting

---

#### `lib/ai/prompts.ts` (UPDATED for RAG)
**Ne İş Yapar:** AI prompt mühendisliği - RAG context injection destekli promptlar.

**İçerik:**
- `SYSTEM_PROMPT_BASE` - Ana sistem promptu (Nova Lojistik bağlamı)
- `SYSTEM_PROMPT_RAG_ANALYSIS` - Data-driven analiz promptu
- `getSentimentAnalysisPrompt(message, ragContext?)` - RAG destekli sentiment
- `getPriorityDetectionPrompt(message, sentiment, ragContext?)` - DATA-DRIVEN priority
- `getReplyGenerationPrompt(params, ragContext?)` - FACTUAL yanıt üretimi
- `getCombinedAnalysisPrompt(message, ragContext?)` - Tek seferde analiz
- `getRAGSystemMessage(type, ragContext?)` - RAG system message builder

**RAG Prompt Injection Örneği:**
```
═══════════════════════════════════════════════════════════════
📊 VERIFIED SYSTEM DATA (CRITICAL FOR PRIORITY DECISION)
═══════════════════════════════════════════════════════════════
Order ID: ORD-99999
Status: LOST
Last Known Location: İstanbul Dağıtım Merkezi
Problem: Package marked as lost in transit

📌 SYSTEM RECOMMENDED PRIORITY: URGENT
   Reason: Lost packages always require immediate attention
   Should Override Sentiment: YES
═══════════════════════════════════════════════════════════════
```

**Kullanım:** AI service fonksiyonları tarafından kullanılır

**Neden Oluşturuldu:** Tutarlı ve optimize promptlar, veri-odaklı karar verme

---

#### `lib/ai/services.ts` (UPDATED for RAG)
**Ne İş Yapar:** Core AI service fonksiyonları - Full RAG pipeline integration.

**İçerik:**
- `executeRAGPipeline(message)` - Tam RAG akışı (Extract → Retrieve → Augment)
- `analyzeSentiment(text, ticketId?)` - RAG-enhanced sentiment analizi
- `detectPriority(text, sentiment, ticketId?, ragContext?)` - DATA-DRIVEN priority
- `analyzeTicket(text, ticketId?)` - Tek çağrıda RAG-enhanced analiz
- `generateReply(params)` - FACTUAL yanıt önerisi (no hallucination)
- `processTicketWithRAG(params)` - All-in-one RAG workflow
- `healthCheck()` - API bağlantı testi
- `ragMetadata` - Her response'ta RAG debugging bilgisi

**RAG Pipeline Akışı:**
```typescript
// 1. Execute RAG pipeline
const ragContext = await executeRAGPipeline(customerMessage);

// 2. Use RAG context in AI calls
const result = await analyzeTicket(customerMessage, ticketId);

// result.ragMetadata:
// {
//   entitiesExtracted: { orderIds: ['ORD-99999'], ... },
//   ordersRetrieved: 1,
//   contextInjected: true,
//   priorityOverridden: true  // Sentiment was overridden by system data!
// }
```

**Kullanım:** ai-actions.ts server actions tarafından çağrılır

**Neden Oluşturuldu:** AI logic'i modüler ve test edilebilir tutmak, RAG integration

---

#### `lib/ai/cost-tracker.ts`
**Ne İş Yapar:** Token kullanım ve maliyet takibi.

**İçerik:**
- `OPENAI_PRICING` - Model başına fiyatlandırma ($/1M token)
- `AIUsageTracker` - Singleton tracker class
- `startTracking(operation)` - İstek başlangıcı
- `endTracking(id, promptTokens, completionTokens)` - İstek sonu
- `getStats()` - İstatistikler (toplam token, maliyet, ortalama latency)
- `estimateTokens(text)` - Yaklaşık token sayısı hesaplama
- `formatCost(cost)` - Para formatı

**Kullanım:** AI servisleri her çağrıda kullanım takibi yapar

**Neden Oluşturuldu:** API maliyetlerini izlemek, optimizasyon fırsatlarını görmek

---

#### `lib/ai/index.ts` (UPDATED)
**Ne İş Yapar:** AI modülü merkezi export dosyası - RAG modülleri dahil.

**İçerik:**
- OpenAI client exports
- Prompt template exports (RAG-enhanced)
- AI service exports (RAG-integrated)
- Cost tracking exports
- **NEW:** Entity Extractor exports
- **NEW:** Order Service exports
- **NEW:** RAG Context Builder exports

**Kullanım:** 
```typescript
// Import all AI functionality from single entry point
import { 
  analyzeTicket,           // RAG-enhanced analysis
  executeRAGPipeline,      // Manual RAG control
  extractEntities,         // NER module
  lookupOrder,             // Mock database
  buildRAGContext,         // Context builder
} from '@/lib/ai';
```

**Neden Oluşturuldu:** Clean imports, barrel pattern, RAG module organization

---

### **11.6. AI API ROUTES**

#### `app/api/ai/stream/route.ts` (UPDATED with RAG)
**Ne İş Yapar:** Streaming AI yanıt API endpoint'i - RAG pipeline entegrasyonu.

**İçerik:**
- **POST handler (RAG-Enhanced):**
  - Step 1: Entity Extraction (`extractEntities()`)
  - Step 2: Order Lookup (`lookupOrder()`)
  - Step 3: Context Building (`buildRAGContext()`)
  - Step 4: Prompt Injection (RAG context → AI)
  - Step 5: Streaming Response (`streamText()` with Vercel AI SDK)
- **RAG Metadata Logging:** Her request'te hangi verilerin kullanıldığını loglar
- Token tracking ve maliyet hesaplama
- Error handling ve detailed logging
- GET handler: Health check

**RAG Pipeline Flow:**
```typescript
// 1. Extract entities from customer message
const extractionResult = extractEntities(messageText);

// 2. Lookup orders from database (mock)
let ragContext = null;
if (extractionResult.hasOrderReferences) {
  const orderData = await lookupOrder(extractionResult.primaryOrderId);
  ragContext = buildRAGContext(extractionResult, orderData, messageText);
}

// 3. Inject RAG context into prompt
const prompt = getReplyGenerationPrompt({
  customerMessage: messageText,
  sentiment,
  priority,
  ragContext  // ← This adds system data to prompt
});

// 4. Stream AI response
const result = await streamText({
  model: openaiProvider(AI_MODELS.PRIMARY),
  messages: [{ role: 'user', content: prompt }],
});
```

**Kullanım:** `useAIReply` hook tarafından çağrılır

**Neden Oluşturuldu:** Gerçek zamanlı AI yanıt streaming (daha iyi UX) + RAG entegrasyonu (factual responses)

---

### **11. REACT HOOKS**

#### `hooks/useTickets.ts` (UPDATED with Realtime & Auto-Analyze)
**Ne İş Yapar:** Ticket listesini fetch eden custom hook - Real-time updates ve auto-analyze desteği.

**İçerik:**
- `useState` ile tickets, loading, error state'leri
- `useEffect` ile API fetch
- `refetch()` fonksiyonu
- Filter params desteği
- **NEW: Real-time Subscription** (Supabase Realtime)
  - Mail tablosundaki INSERT/UPDATE olaylarını dinler
  - Yeni ticket geldiğinde otomatik refresh
  - Fallback: Realtime başarısız olursa polling (5s interval)
- **NEW: Smart Polling** (3s interval)
  - Hash-based change detection (JSON.stringify comparison)
  - Sadece data değiştiğinde state güncellenir
  - Gereksiz re-render'ları önler
- **NEW: Auto-Analyze Integration**
  - `enableAutoAnalyze` flag ile otomatik analiz
  - Null sentiment/priority olan ticket'ları otomatik analiz eder
  - `autoAnalyzeNullTickets()` action çağrısı
- **NEW: isInitialFetch flag**
  - İlk yükleme sırasında loading state'i yönetir
  - Polling sırasında loading göstermez (UX improvement)

**Kullanım:** 
```typescript
const { tickets, loading, error, refetch } = useTickets({ 
  limit: 50,
  autoRefresh: true,        // Enable 3-second polling
  enableRealtime: false,    // Realtime subscription (unstable)
  enableAutoAnalyze: true   // Auto-analyze null tickets
});
```

**Neden Oluşturuldu:** Data fetching logic'i tekrar kullanmak, real-time updates, auto-analyze

---

#### `hooks/useDashboardStats.ts`
**Ne İş Yapar:** Dashboard istatistiklerini fetch eden custom hook.

**İçerik:**
- `useState` ile stats, loading, error state'leri
- `useEffect` ile API fetch
- `refetch()` fonksiyonu

**Kullanım:** `const { stats, loading } = useDashboardStats()`

**Neden Oluşturuldu:** Dashboard data fetching logic

---

#### `hooks/useAIReply.ts`
**Ne İş Yapar:** AI streaming yanıt için custom hook.

**İçerik:**
- `useState` ile reply, loading, error state'leri
- `streamReply(params)` - Streaming API çağrısı
- Real-time text accumulation
- Abort controller ile iptal desteği
- `clearReply()` - State temizleme

**Kullanım:** 
```typescript
const { reply, isStreaming, error, streamReply } = useAIReply(ticketId)
await streamReply({ customerMessage, sentiment, priority })
```

**Neden Oluşturuldu:** AI yanıtını real-time göstermek (typewriter effect)

---

### **12. TYPES**

#### `types/ticket.ts`
**Ne İş Yapar:** TypeScript type definitions.

**İçerik:**
- `Ticket` interface (database table structure)
- `TicketStatus` type (`'open' | 'in_progress' | 'closed'`)
- `Sentiment` type (`'angry' | 'neutral' | 'satisfied' | 'potential'`)
- `Priority` type (`'low' | 'medium' | 'high' | 'urgent'`)

**Kullanım:** Tüm component'lerde type safety için

**Neden Oluşturuldu:** TypeScript type safety, autocomplete

---

### **13. CONFIGURATION**

#### `config/constants.ts`
**Ne İş Yapar:** Uygulama sabitleri ve config objeleri.

**İçerik:**
- `STATUS_CONFIG` - Status'lara göre label, variant, color
- `SENTIMENT_CONFIG` - Sentiment'lara göre emoji, label, color
- `PRIORITY_CONFIG` - Priority'lere göre label, variant, color
- **NEW: `REFRESH_INTERVAL`** - Polling interval süresi (3000ms = 3 saniye)

**Kullanım:** 
```typescript
// Config lookup
const statusConfig = STATUS_CONFIG[ticket.status]

// Polling interval
const interval = setInterval(fetchTickets, REFRESH_INTERVAL)
```

**Neden Oluşturuldu:** Tek yerden config yönetimi, tutarlılık, polling interval kontrolü

---

### **14. UTILITIES**

#### `lib/utils.ts`
**Ne İş Yapar:** Helper fonksiyonlar.

**İçerik:**
- `formatDate(date)` - "5 dakika önce" formatı
- `formatAbsoluteDate(date)` - "11 Aralık 2025, 14:30" formatı
- `truncateText(text, length)` - Metin kısaltma
- `normalizeStatus(status)` - Case-insensitive status normalize
- `cn(...classes)` - Tailwind class merge

**Kullanım:** Component'lerde helper fonksiyonlar olarak

**Neden Oluşturuldu:** Kod tekrarını önlemek, utility fonksiyonlar

---

### **15. SCRIPTS**

#### `scripts/inspect-db.ts`
**Ne İş Yapar:** Supabase database inspection script.

**İçerik:**
- Supabase'e bağlanır
- "Mail" tablosunu query eder
- İlk kaydı console'a yazdırır
- Toplam kayıt sayısını gösterir

**Kullanım:** `npm run inspect:db` komutu ile

**Neden Oluşturuldu:** Database data formatını debug etmek

---

#### `scripts/bulk-analyze.ts` (NEW)
**Ne İş Yapar:** 100 mevcut mail'i toplu olarak AI ile analiz eden script.

**İçerik:**
- Tüm unanalyzed ticket'ları çeker (null sentiment/priority)
- Batch processing (5 ticket aynı anda)
- Her batch arasında 2 saniye bekleme (rate limit)
- GPT-4o-mini ile sentiment/priority analizi
- Maliyet tahmini (100 ticket ~$0.0045)
- Progress reporting (1/100, 2/100, ...)
- Başarı/hata istatistikleri

**Kullanım:** `npm run analyze:bulk` komutu ile

**Neden Oluşturuldu:** Mevcut 100 mail'i tek seferde analiz etmek (one-time operation)

---

#### `actions/auto-analyze-actions.ts` (NEW)
**Ne İş Yapar:** Null sentiment/priority olan ticket'ları otomatik analiz eden Server Action.

**İçerik:**
- `autoAnalyzeNullTickets()` - Ana fonksiyon
- Supabase'den null ticket'ları çeker
- Her ticket için `analyzeTicket()` AI servisi çağrır
- Database'i günceller (sentiment, priority)
- Success/error count döner
- Error handling ve logging

**Kullanım:**
```typescript
'use client'
import { autoAnalyzeNullTickets } from '@/actions/auto-analyze-actions'

const result = await autoAnalyzeNullTickets()
console.log(`Analyzed: ${result.analyzed}, Failed: ${result.failed}`)
```

**Neden Oluşturuldu:** Yeni ticket'ları otomatik analiz etmek (real-time operation)

---

## 🔄 Veri Akışı Diyagramı

```
┌─────────────────────────────────────────────────────────────────┐
│                          KULLANICI                              │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│                      PRESENTATION LAYER                         │
├─────────────────────────────────────────────────────────────────┤
│  Pages (app/dashboard/*)                                        │
│    - Dashboard Page                                             │
│    - Tickets List Page                                          │
│    - Ticket Detail Page                                         │
│                                                                 │
│  Components (components/*)                                      │
│    - Layout: Sidebar, Header                                    │
│    - Dashboard: StatsCard, SentimentOverview, RecentTickets    │
│    - Tickets: TicketTable, TicketFilters                       │
│    - UI: Button, Card, Badge, Input, etc.                      │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│                       APPLICATION LAYER                         │
├─────────────────────────────────────────────────────────────────┤
│  Hooks (hooks/*)                                                │
│    - useTickets() → fetch('/api/tickets')                      │
│    - useDashboardStats() → fetch('/api/stats')                 │
│                                                                 │
│  Server Actions (actions/*)                                     │
│    - ticket-actions: create, update, delete                    │
│    - ai-actions: generateAIReply, analyzeSentiment             │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│                          API LAYER                              │
├─────────────────────────────────────────────────────────────────┤
│  API Routes (app/api/*)                                         │
│    - GET /api/tickets                                           │
│    - GET /api/tickets/[id]                                      │
│    - GET /api/stats                                             │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│                         DATA LAYER                              │
├─────────────────────────────────────────────────────────────────┤
│  Queries (lib/db/queries.ts)                                   │
│    - getTickets(filters)                                        │
│    - getTicketById(id)                                          │
│    - getDashboardStats()                                        │
│    - createTicket(), updateTicket(), deleteTicket()             │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│                        DATABASE LAYER                           │
├─────────────────────────────────────────────────────────────────┤
│  Supabase Client (lib/db/supabase.ts)                          │
│    - createClient() → Supabase instance                         │
│                                                                 │
│  Supabase PostgreSQL                                            │
│    - Table: "Mail"                                              │
│    - Columns: id, customer_name, message_text, status,          │
│               ai_sentiment, ai_priority, created_at             │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🐛 Önemli Notlar ve Çözümler

### **1. Status Normalization Sorunu**
**Sorun:** Supabase'de status "Open" (büyük harf) olarak kaydedilmiş, ancak config anahtarları "open" (küçük harf).

**Çözüm:** `normalizeStatus()` helper fonksiyonu oluşturuldu:
```typescript
export function normalizeStatus(status: string | null | undefined): string {
  if (!status) return 'open'
  return status.toLowerCase().trim()
}
```

**Etkilenen Dosyalar:**
- `components/dashboard/RecentTickets.tsx`
- `components/tickets/TicketTable.tsx`
- `app/dashboard/tickets/[id]/page.tsx`
- `app/dashboard/tickets/page.tsx` (filter comparison)

### **2. Empty Sentiment/Priority Değerleri**
**Sorun:** Bazı ticket'larda `ai_sentiment=""` (empty string) veya `ai_priority=" "` (whitespace).

**Çözüm:** Null-safe erişim ve fallback değerler:
```typescript
const sentimentKey = ticket.ai_sentiment?.toLowerCase()?.trim() || ''
const sentimentConfig = SENTIMENT_CONFIG[sentimentKey] || null

// Render'da:
{sentimentConfig ? (
  <span>{sentimentConfig.icon}</span>
) : (
  <span className="text-gray-400">-</span>
)}
```

### **3. Case-Insensitive Filter Karşılaştırması**
**Sorun:** Filter'da `ticket.status === 'open'` karşılaştırması "Open" değerini yakalamıyordu.

**Çözüm:** Filter'da da normalization:
```typescript
if (filters.status) {
  const normalizedStatus = normalizeStatus(ticket.status)
  if (normalizedStatus !== filters.status) return false
}
```

---

### **4. React Hydration Mismatch (Radix UI)**
**Sorun:** Header.tsx'te Radix UI components (DropdownMenu) server/client'te farklı ID'ler üretiyordu.

**Çözüm:** Client-side mounting check:
```typescript
const [mounted, setMounted] = useState(false)

useEffect(() => {
  setMounted(true)
}, [])

if (!mounted) return <div>Loading...</div>
```

**Ek Çözüm:** `suppressHydrationWarning` attribute eklendi.

---

### **5. Polling ile Gereksiz Re-render'lar**
**Sorun:** 3 saniyede bir polling yapılırken, her seferinde state güncelleniyor ve sayfa yanıp sönüyordu.

**Çözüm:** Hash-based change detection:
```typescript
const lastFetchRef = useRef<string>('')

// Create hash of data
const dataHash = JSON.stringify(newTickets.map((t: Ticket) => ({
  id: t.id,
  status: t.status,
  ai_sentiment: t.ai_sentiment,
  // ... other fields
})))

// Only update if hash changed
if (dataHash !== lastFetchRef.current) {
  setTickets(newTickets)
  lastFetchRef.current = dataHash
}
```

---

### **6. Initial Loading State Stuck**
**Sorun:** Sayfa ilk açıldığında loading state asla kapanmıyordu, ticketlar görünmüyordu.

**Çözüm:** `isInitialFetch` flag ile loading kontrolü:
```typescript
const isInitialFetch = lastFetchRef.current === ''

// Always set loading false on initial fetch
if (isInitialFetch) {
  setLoading(true)
  // ... fetch data
  setLoading(false)  // Always turn off after first fetch
}
```

---

### **7. TypeScript Implicit Any Type**
**Sorun:** `newTickets.map(t => ...)` callback'te `t` parametresi implicit `any` type'a sahipti.

**Çözüm:** Explicit type annotation:
```typescript
newTickets.map((t: Ticket) => ({ ... }))
```

---

## 📊 Dosya İstatistikleri

| Kategori | Dosya Sayısı |
|----------|-------------|
| Pages | 4 |
| Layout Components | 2 |
| Dashboard Components | 3 |
| Ticket Components | 2 |
| UI Components | 10 |
| Hooks | 3 |
| Actions | 3 *(+1: auto-analyze-actions.ts)* |
| Database | 2 |
| AI Module | 8 *(+3: entity-extractor.ts, order-service.ts, rag-context.ts)* |
| API Routes (AI) | 1 |
| Types | 2 *(+1: database.ts)* |
| Config | 1 |
| Utils | 1 |
| Scripts | 3 *(+1: bulk-analyze.ts)* |
| **TOPLAM** | **45** *(+5 yeni dosya)*|

---

## 🚀 Gelecek Eklemeler

### **Phase 3: AI Integration ✅ TAMAMLANDI**
- [x] OpenAI GPT-4o/4o-mini entegrasyonu (`lib/ai/`)
- [x] Gerçek AI reply generation
- [x] Sentiment/priority analizi otomasyonu
- [x] Streaming responses (Vercel AI SDK)
- [x] Token kullanım ve maliyet takibi
- [x] Rate limiting (p-limit)
- [x] **RAG Architecture Implementation**
  - [x] Entity Extractor (NER module)
  - [x] Order Service (Mock database layer)
  - [x] RAG Context Builder (Prompt injection)
  - [x] RAG-enhanced prompts (Data-driven priority)
  - [x] Full RAG pipeline in streaming API
- [x] **Auto-Analyze System**
  - [x] Bulk analyze script (100 mails)
  - [x] Auto-analyze action (null tickets)
  - [x] Integration with useTickets hook
- [x] **Real-time Updates**
  - [x] Supabase Realtime subscription attempt (unstable)
  - [x] Polling fallback (3-second interval)
  - [x] Smart hash-based change detection
  - [x] Prevent unnecessary re-renders
  - [x] Initial loading state fix

### **Phase 4: CRUD Forms & Database Fixes**
- [x] Database schema alignment (updated_at removal)
- [ ] Yeni ticket oluşturma modal (`components/tickets/CreateTicketDialog.tsx`)
- [ ] Ticket düzenleme modal (`components/tickets/EditTicketDialog.tsx`)
- [ ] Form validation (Zod)
- [ ] Supabase Realtime RLS policy fixes (WebSocket errors)

### **Phase 5: Advanced Features**
- [ ] Ticket assignment (kullanıcılara atama)
- [ ] Email integration (gelen mailleri otomatik ticket yap)
- [ ] Export to CSV
- [ ] Dark mode toggle
- [ ] Replace mock order-service.ts with real Supabase Orders table

### **Phase 6: Deployment**
- [ ] Vercel deployment
- [ ] Environment variables setup
- [ ] Production database migration

---

## 📝 Notlar

- Bu döküman her yeni dosya eklendiğinde güncellenmelidir
- Kod değişiklikleri burada detaylandırılmaz, sadece dosya amaçları açıklanır
- Database schema değişikliklerinde "Data Flow" bölümü güncellenmelidir
- Yeni phase'lere geçerken "Gelecek Eklemeler" bölümü güncellenmelidir

---

**Son Güncelleme:** 14 Aralık 2025  
**Güncelleyen:** GitHub Copilot  
**Versiyon:** 3.0.0 (Phase 3 AI Integration Complete + RAG Architecture + Auto-Analyze + Real-time Updates)
