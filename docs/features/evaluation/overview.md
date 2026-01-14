# RAGAS Evaluation System

⚠️ **IMPORTANT:** This document describes the DEPRECATED mail-based system.

**Current Active System:** See [Test Case Based Evaluation](./test-case-system.md)

---

## System Status

| System | Status | Documentation |
|--------|--------|---------------|
| **Test Case Based** | ✅ **ACTIVE** | [View Docs](./test-case-system.md) |
| **Mail Based** | ❌ **DEPRECATED** | [View Deprecated Docs](./mail-based-deprecated.md) |

---

# RAGAS Evaluation System (Legacy Documentation)

AI yanıt kalitesini ölçmek için geliştirilmiş RAG değerlendirme sistemi.

## Genel Bakış

RAGAS (Retrieval-Augmented Generation Assessment) sistemi, desk-ai platformundaki RAG tabanlı AI yanıtlarının kalitesini otomatik olarak ölçmek için tasarlanmış kapsamlı bir değerlendirme çerçevesidir.

```
┌─────────────────────────────────────────────────────────────────────┐
│                     RAGAS EVALUATION FLOW                          │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  ┌──────────────┐     ┌──────────────┐     ┌──────────────┐        │
│  │    Mail      │────▶│  Ground      │────▶│    RAG       │        │
│  │   Samples    │     │   Truth      │     │   Answer     │        │
│  └──────────────┘     └──────────────┘     └──────────────┘        │
│        │                    │                    │                  │
│        ▼                    ▼                    ▼                  │
│  ┌─────────────────────────────────────────────────────┐           │
│  │               METRICS CALCULATOR                    │           │
│  │  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐   │           │
│  │  │Context  │ │Context  │ │Faithful-│ │Answer   │   │           │
│  │  │Precision│ │Recall   │ │ness     │ │Relevancy│   │           │
│  │  └─────────┘ └─────────┘ └─────────┘ └─────────┘   │           │
│  │                    ┌─────────┐                      │           │
│  │                    │Answer   │                      │           │
│  │                    │Correct. │                      │           │
│  │                    └─────────┘                      │           │
│  └─────────────────────────────────────────────────────┘           │
│                              │                                      │
│                              ▼                                      │
│                    ┌──────────────────┐                            │
│                    │  Dashboard &     │                            │
│                    │  Reports         │                            │
│                    └──────────────────┘                            │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

## Özellikler

### 1. Otomatik Ground Truth Üretimi

- GPT-4o-mini kullanarak ideal yanıtlar üretir
- Sipariş durumu bilgisini entegre eder
- Customer service best practices compliance

### 2. Hybrid RAG Entegrasyonu

| Özellik | Açıklama |
|---------|----------|
| Semantic Search | Knowledge base'den ilgili dökümanları getirir |
| Structured Search | Sipariş bilgilerini veritabanından çeker |
| Intent Routing | Sorgu tipine göre en uygun kaynağı seçer |
| Brand Masking | Marka isimlerini otomatik değiştirir |

### 3. 5 RAGAS Metriği

| Metrik | Açıklama | Ağırlık |
|--------|----------|---------|
| Context Precision | Getirilen dökümanların alakalılığı | %15 |
| Context Recall | Tüm gerekli bilgilerin getirilip getirilmediği | %15 |
| Faithfulness | Yanıtın sadece context'e dayanıp dayanmadığı | %25 |
| Answer Relevancy | Yanıtın soruya ne kadar alakalı olduğu | %25 |
| Answer Correctness | Yanıtın ground truth ile uyumu | %20 |

### 4. Dashboard ve Raporlama

- Gerçek zamanlı ilerleme takibi
- Trend grafikleri
- Intent bazlı analiz
- Düşük performanslı alanların tespiti

## Kullanım

### Yeni Değerlendirme Başlatma

1. Dashboard'a gidin: `/dashboard/evaluation`
2. "Yeni Değerlendirme" butonuna tıklayın
3. Değerlendirme adını girin
4. Sample sayısını seçin (5-100)
5. "Başlat" butonuna tıklayın

### Hızlı Test

- Dashboard'da "Hızlı Test" butonu
- 5 sample ile hızlı bir değerlendirme yapar
- Sistem sağlık kontrolü için idealdir

### Sonuçları İnceleme

1. Dashboard'da run listesinden bir değerlendirme seçin
2. Detaylı metrikler görüntülenir
3. Düşük skorlu yanıtları inceleyin
4. İyileştirme alanlarını belirleyin

## Teknik Detaylar

### Dosya Konumları

```
lib/ai/evaluation/
├── types.ts              # Tip tanımlamaları
├── ground-truth-generator.ts  # Ground truth üretimi
├── metrics-calculator.ts # Metrik hesaplamaları
├── evaluation-runner.ts  # Ana değerlendirme süreci
└── index.ts              # Modül exportları

lib/db/
└── evaluation-queries.ts # Veritabanı sorguları

actions/
└── evaluation-actions.ts # Server actions

app/dashboard/evaluation/
└── page.tsx              # Dashboard UI

scripts/sql/
└── create-evaluation-tables.sql  # DB şeması
```

### Veritabanı Tabloları

```sql
-- Değerlendirme çalışmaları
evaluation_runs
├── id (UUID)
├── run_name
├── run_type (full | quick | custom)
├── status (pending | running | completed | failed)
├── total_samples
├── avg_* metrics
└── timestamps

-- Bireysel sonuçlar
evaluation_results
├── id (UUID)
├── run_id (FK)
├── mail_id (FK)
├── question, ground_truth, rag_answer
├── retrieved_contexts (JSON)
├── individual metrics
└── rag_metadata (JSON)
```

### API Endpoints (Server Actions)

| Action | Açıklama |
|--------|----------|
| `startEvaluationAction` | Yeni değerlendirme başlat |
| `quickEvaluationAction` | 5 sample'lık hızlı test |
| `getDashboardStatsAction` | Dashboard istatistikleri |
| `getEvaluationRunsAction` | Run listesi |
| `getEvaluationResultsAction` | Run sonuçları |
| `checkTablesExistAction` | Tablo varlık kontrolü |

## Konfigürasyon

### Varsayılan Ayarlar

```typescript
DEFAULT_EVALUATION_CONFIG = {
  sampleSize: 50,
  randomSampling: true,
  model: 'gpt-4o-mini',
  temperature: 0.3,
  metricWeights: {
    contextPrecision: 0.15,
    contextRecall: 0.15,
    faithfulness: 0.25,
    answerRelevancy: 0.25,
    answerCorrectness: 0.20,
  },
  thresholds: {
    minFaithfulness: 0.7,
    minAnswerRelevancy: 0.6,
    minOverallScore: 0.6,
  },
}
```

### Filtreler

- Sentiment bazlı filtreleme (angry, neutral, satisfied, potential)
- Priority bazlı filtreleme (urgent, high, normal, low)
- Tarih aralığı filtreleme

## Kurulum

### 1. Veritabanı Tablolarını Oluştur

Supabase SQL Editor'de çalıştırın:

```bash
# scripts/sql/create-evaluation-tables.sql dosyasını çalıştırın
```

### 2. Tabloları Doğrula

Dashboard'da "Check Tables" işlemi yapın veya:

```typescript
const result = await checkTablesExistAction();
// { tablesExist: true, missingTables: [] }
```

## Metrik Yorumlama

### Skor Aralıkları

| Aralık | Değerlendirme | Renk |
|--------|---------------|------|
| 0.80 - 1.00 | Mükemmel | 🟢 Yeşil |
| 0.60 - 0.79 | İyi | 🔵 Mavi |
| 0.40 - 0.59 | Orta | 🟡 Sarı |
| 0.00 - 0.39 | Düşük | 🔴 Kırmızı |

### İyileştirme Önerileri

**Düşük Faithfulness:**
- Knowledge base dökümanlarını genişletin
- Prompt'larda hallucination uyarılarını güçlendirin

**Düşük Context Precision:**
- Semantic search threshold'larını ayarlayın
- Chunk boyutlarını optimize edin

**Düşük Answer Relevancy:**
- Intent routing kurallarını iyileştirin
- Prompt'larda odaklanma talimatlarını ekleyin

**Düşük Answer Correctness:**
- Ground truth üretim prompt'unu iyileştirin
- Sipariş bilgisi entegrasyonunu güçlendirin

## Maliyet Tahmini

GPT-4o-mini kullanımı ile:

| Sample Sayısı | Tahmini Maliyet |
|---------------|-----------------|
| 5 (Hızlı Test) | ~$0.10 |
| 25 | ~$0.50 |
| 50 | ~$1.00 |
| 100 | ~$2.00 |

*Not: Gerçek maliyet yanıt uzunluklarına bağlı olarak değişebilir.*

## İlgili Dökümanlar

- [Hybrid RAG Sistemi](./hybrid-rag/README.md)
- [AI Entegrasyonu](./ai-integration/README.md)
- [Order Service](./order-service/README.md)
