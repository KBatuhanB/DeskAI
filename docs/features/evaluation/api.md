# RAGAS API Dokümantasyonu

RAGAS değerlendirme sistemi için API referansı.

## Server Actions

### startEvaluationAction

Yeni bir RAGAS değerlendirmesi başlatır.

```typescript
async function startEvaluationAction(
  name: string,
  config?: Partial<EvaluationRunConfig>
): Promise<ActionResult<EvaluationRunResult>>
```

**Parametreler:**

| Parametre | Tip | Zorunlu | Açıklama |
|-----------|-----|---------|----------|
| name | string | ✓ | Değerlendirme adı |
| config | Partial\<EvaluationRunConfig\> | | Konfigürasyon ayarları |

**Dönüş:**

```typescript
{
  success: true,
  data: {
    runId: "uuid",
    runName: "Haftalık Değerlendirme",
    runType: "full",
    status: "completed",
    totalSamples: 50,
    completedSamples: 48,
    failedSamples: 2,
    averageMetrics: {
      contextPrecision: 0.78,
      contextRecall: 0.72,
      faithfulness: 0.85,
      answerRelevancy: 0.82,
      answerCorrectness: 0.75,
      overallScore: 0.79
    },
    // ...
  }
}
```

**Kullanım:**

```typescript
import { startEvaluationAction } from '@/actions/evaluation-actions';

const result = await startEvaluationAction('Aylık Kontrol', {
  sampleSize: 50,
  randomSampling: true,
});

if (result.success) {
  console.log('Overall Score:', result.data.averageMetrics.overallScore);
}
```

---

### quickEvaluationAction

5 sample ile hızlı değerlendirme yapar.

```typescript
async function quickEvaluationAction(): Promise<ActionResult<EvaluationRunResult>>
```

**Dönüş:** `startEvaluationAction` ile aynı.

**Kullanım:**

```typescript
import { quickEvaluationAction } from '@/actions/evaluation-actions';

const result = await quickEvaluationAction();

if (result.success && result.data.averageMetrics.overallScore >= 0.7) {
  console.log('Sistem sağlıklı!');
}
```

---

### getDashboardStatsAction

Dashboard için özet istatistikleri alır.

```typescript
async function getDashboardStatsAction(): Promise<ActionResult<EvaluationDashboardStats>>
```

**Dönüş:**

```typescript
{
  success: true,
  data: {
    lastRun: {
      id: "uuid",
      name: "Son Değerlendirme",
      status: "completed",
      completedAt: "2024-01-15T10:30:00Z",
      overallScore: 0.78
    },
    totalRuns: 15,
    totalEvaluations: 750,
    averageOverallScore: 0.76,
    scoreTrend: [
      { date: "2024-01-10", score: 0.74, sampleCount: 50 },
      { date: "2024-01-12", score: 0.76, sampleCount: 50 },
      // ...
    ],
    metricDistribution: {
      excellent: 120,
      good: 380,
      fair: 200,
      poor: 50
    },
    lowPerformingIntents: [
      { intent: "PRICING_INQUIRY", avgOverallScore: 0.58, sampleCount: 45 }
    ]
  }
}
```

---

### getEvaluationRunsAction

Değerlendirme çalışmalarını listeler.

```typescript
async function getEvaluationRunsAction(
  limit?: number,
  offset?: number
): Promise<ActionResult<{ runs: EvaluationRunResult[]; total: number }>>
```

**Parametreler:**

| Parametre | Tip | Varsayılan | Açıklama |
|-----------|-----|------------|----------|
| limit | number | 20 | Maksimum kayıt sayısı |
| offset | number | 0 | Sayfalama offset |

---

### getEvaluationResultsAction

Bir değerlendirmenin bireysel sonuçlarını alır.

```typescript
async function getEvaluationResultsAction(
  runId: string,
  options?: {
    status?: 'completed' | 'failed' | 'pending';
    limit?: number;
    offset?: number;
    orderBy?: string;
    orderDir?: 'asc' | 'desc';
  }
): Promise<ActionResult<{ results: EvaluationResult[]; total: number }>>
```

---

### checkTablesExistAction

Veritabanı tablolarının varlığını kontrol eder.

```typescript
async function checkTablesExistAction(): Promise<ActionResult<{
  tablesExist: boolean;
  missingTables: string[];
}>>
```

---

## Core Functions

### runFullEvaluation

Ana değerlendirme fonksiyonu.

```typescript
async function runFullEvaluation(
  runName: string,
  config?: Partial<EvaluationRunConfig>,
  onProgress?: EvaluationProgressCallback,
  createdBy?: string
): Promise<EvaluationRunResult>
```

**Parametreler:**

| Parametre | Tip | Açıklama |
|-----------|-----|----------|
| runName | string | Değerlendirme adı |
| config | Partial\<EvaluationRunConfig\> | Konfigürasyon |
| onProgress | (progress: EvaluationProgress) => void | İlerleme callback |
| createdBy | string | Kullanıcı ID |

**Örnek:**

```typescript
import { runFullEvaluation } from '@/lib/ai/evaluation';

const result = await runFullEvaluation(
  'Test Değerlendirmesi',
  {
    sampleSize: 25,
    randomSampling: true,
    filters: {
      sentiment: ['angry', 'neutral'],
    },
  },
  (progress) => {
    console.log(`${progress.currentIndex}/${progress.totalCount}`);
    console.log(`Status: ${progress.currentStatus}`);
  }
);
```

---

### generateGroundTruth

Tek bir mail için ideal yanıt üretir.

```typescript
async function generateGroundTruth(
  input: GroundTruthInput
): Promise<GroundTruthGenerationResult>
```

**Input:**

```typescript
interface GroundTruthInput {
  question: string;           // Müşteri mesajı
  customerName: string;       // Müşteri adı
  sentiment: string | null;   // Tespit edilen duygu
  priority: string | null;    // Öncelik seviyesi
  orderStatus?: {             // Sipariş durumu (varsa)
    orderId: string;
    status: string;
    statusDescription: string;
    trackingNumber: string | null;
  };
}
```

**Output:**

```typescript
interface GroundTruthGenerationResult {
  success: boolean;
  groundTruth?: string;    // Üretilen ideal yanıt
  reasoning?: string;      // AI'ın mantığı
  error?: string;
  tokensUsed?: number;
  cost?: number;
}
```

---

### calculateAllMetrics

RAGAS metriklerini hesaplar.

```typescript
async function calculateAllMetrics(
  input: MetricCalculationInput
): Promise<MetricCalculationResult>
```

**Input:**

```typescript
interface MetricCalculationInput {
  question: string;      // Müşteri sorusu
  groundTruth: string;   // İdeal yanıt
  answer: string;        // RAG yanıtı
  contexts: string[];    // Getirilen dökümanlar
}
```

**Output:**

```typescript
interface MetricCalculationResult {
  success: boolean;
  metrics?: {
    contextPrecision: number;
    contextRecall: number;
    faithfulness: number;
    answerRelevancy: number;
    answerCorrectness: number;
    overallScore: number;
  };
  details?: {
    contextPrecisionDetails: string;
    faithfulnessDetails: string;
    answerRelevancyDetails: string;
    answerCorrectnessDetails: string;
  };
  error?: string;
  tokensUsed?: number;
  cost?: number;
}
```

---

## Database Queries

### getEvaluationRuns

```typescript
async function getEvaluationRuns(
  limit?: number,
  offset?: number
): Promise<{ runs: EvaluationRunResult[]; total: number }>
```

### getEvaluationRunById

```typescript
async function getEvaluationRunById(
  runId: string
): Promise<EvaluationRunResult | null>
```

### getEvaluationResults

```typescript
async function getEvaluationResults(
  runId: string,
  options?: {
    status?: string;
    limit?: number;
    offset?: number;
    orderBy?: string;
    orderDir?: 'asc' | 'desc';
  }
): Promise<{ results: EvaluationResult[]; total: number }>
```

### getEvaluationDashboardStats

```typescript
async function getEvaluationDashboardStats(): Promise<EvaluationDashboardStats>
```

### getMetricsTrend

```typescript
async function getMetricsTrend(
  days?: number
): Promise<Array<{
  date: string;
  avgFaithfulness: number;
  avgAnswerRelevancy: number;
  avgAnswerCorrectness: number;
  avgOverallScore: number;
  sampleCount: number;
}>>
```

### getLowestScoringResults

```typescript
async function getLowestScoringResults(
  runId: string,
  limit?: number
): Promise<EvaluationResult[]>
```

---

## Type Definitions

### EvaluationRunConfig

```typescript
interface EvaluationRunConfig {
  sampleSize: number;
  randomSampling: boolean;
  model: string;
  temperature: number;
  metricWeights: {
    contextPrecision: number;
    contextRecall: number;
    faithfulness: number;
    answerRelevancy: number;
    answerCorrectness: number;
  };
  filters?: {
    sentiment?: Array<'angry' | 'neutral' | 'satisfied' | 'potential'>;
    priority?: Array<'urgent' | 'high' | 'normal' | 'low'>;
    dateFrom?: string;
    dateTo?: string;
  };
  thresholds?: {
    minFaithfulness: number;
    minAnswerRelevancy: number;
    minOverallScore: number;
  };
}
```

### EvaluationRunResult

```typescript
interface EvaluationRunResult {
  runId: string;
  runName: string;
  runType: 'full' | 'quick' | 'custom';
  status: 'pending' | 'running' | 'completed' | 'failed';
  totalSamples: number;
  completedSamples: number;
  failedSamples: number;
  averageMetrics: RagasMetrics;
  metricsByIntent: IntentMetricsSummary[];
  totalCost: number;
  totalLatencyMs: number;
  avgLatencyMs: number;
  startedAt: Date | null;
  completedAt: Date | null;
  createdAt: Date;
}
```

### RagasMetrics

```typescript
interface RagasMetrics {
  contextPrecision: number;
  contextRecall: number;
  faithfulness: number;
  answerRelevancy: number;
  answerCorrectness: number;
  overallScore: number;
}
```

### EvaluationResult

```typescript
interface EvaluationResult {
  id: string;
  runId: string;
  mailId: string;
  question: string;
  groundTruth: string | null;
  ragAnswer: string | null;
  contexts: string[];
  customerName: string | null;
  mailSentiment: string | null;
  mailPriority: string | null;
  metrics: RagasMetrics | null;
  routingIntent: QueryIntent | null;
  usedStructuredSearch: boolean;
  usedSemanticSearch: boolean;
  semanticResultsCount: number;
  responseLatencyMs: number | null;
  tokenCost: number | null;
  status: 'pending' | 'completed' | 'failed';
  errorMessage: string | null;
  evaluatedAt: Date | null;
  createdAt: Date;
}
```

### EvaluationProgress

```typescript
interface EvaluationProgress {
  currentIndex: number;
  totalCount: number;
  percentComplete: number;
  currentMailId: string;
  currentStatus: 'processing' | 'completed' | 'failed';
  lastError?: string;
}
```

### EvaluationDashboardStats

```typescript
interface EvaluationDashboardStats {
  lastRun: {
    id: string;
    name: string;
    status: EvaluationRunStatus;
    completedAt: Date | null;
    overallScore: number;
  } | null;
  totalRuns: number;
  totalEvaluations: number;
  averageOverallScore: number;
  scoreTrend: Array<{
    date: string;
    score: number;
    sampleCount: number;
  }>;
  metricDistribution: {
    excellent: number;
    good: number;
    fair: number;
    poor: number;
  };
  lowPerformingIntents: IntentMetricsSummary[];
}
```

---

## Error Handling

Tüm action'lar tutarlı bir hata formatı döner:

```typescript
interface ActionResult<T> {
  success: boolean;
  data?: T;
  error?: string;
}
```

**Yaygın Hatalar:**

| Hata | Sebep | Çözüm |
|------|-------|-------|
| "Yetkilendirme hatası" | Kullanıcı giriş yapmamış | Tekrar giriş yapın |
| "Bu işlem için admin yetkisi gerekli" | Admin değil | Admin hesabıyla deneyin |
| "Mail sample çekme hatası" | Mail tablosu boş veya erişim yok | Filtreleri kontrol edin |
| "Ground truth üretilemedi" | OpenAI API hatası | Rate limit bekleyin |
| "Metrikler hesaplanamadı" | AI model hatası | Yeniden deneyin |

---

## Rate Limits

| Kaynak | Limit | Aşıldığında |
|--------|-------|-------------|
| OpenAI API | Hesaba bağlı | 429 hatası, bekleyin |
| Supabase | 1000 req/sn | Concurrency azaltın |
| Evaluation | 1 concurrent run | Sırayla çalıştırın |

---

## İlgili Dökümanlar

- [RAGAS Overview](./README.md)
- [Metrics Reference](./metrics.md)
- [Usage Guide](./usage.md)
