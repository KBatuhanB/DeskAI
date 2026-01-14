# RAGAS Kullanım Kılavuzu

RAGAS değerlendirme sisteminin adım adım kullanım kılavuzu.

## Önkoşullar

### 1. Veritabanı Tablolarını Oluşturma

Değerlendirme sistemini kullanmadan önce gerekli tabloları oluşturmanız gerekir.

**Supabase SQL Editor'de çalıştırın:**

```sql
-- scripts/sql/create-evaluation-tables.sql dosyasının içeriği

-- Evaluation Runs Table
CREATE TABLE IF NOT EXISTS public.evaluation_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    run_name TEXT NOT NULL,
    run_type TEXT NOT NULL DEFAULT 'full' CHECK (run_type IN ('full', 'quick', 'custom')),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'running', 'completed', 'failed')),
    total_samples INTEGER DEFAULT 0,
    completed_samples INTEGER DEFAULT 0,
    failed_samples INTEGER DEFAULT 0,
    avg_context_precision REAL,
    avg_context_recall REAL,
    avg_faithfulness REAL,
    avg_answer_relevancy REAL,
    avg_answer_correctness REAL,
    avg_overall_score REAL,
    config JSONB,
    error_message TEXT,
    created_by UUID REFERENCES public.users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE
);

-- Evaluation Results Table
CREATE TABLE IF NOT EXISTS public.evaluation_results (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    run_id UUID NOT NULL REFERENCES public.evaluation_runs(id) ON DELETE CASCADE,
    mail_id UUID NOT NULL REFERENCES public."Mail"(id) ON DELETE SET NULL,
    question TEXT NOT NULL,
    ground_truth TEXT NOT NULL,
    rag_answer TEXT NOT NULL,
    retrieved_contexts JSONB,
    context_precision REAL DEFAULT 0,
    context_recall REAL DEFAULT 0,
    faithfulness REAL DEFAULT 0,
    answer_relevancy REAL DEFAULT 0,
    answer_correctness REAL DEFAULT 0,
    overall_score REAL DEFAULT 0,
    rag_metadata JSONB,
    processing_time_ms INTEGER,
    error_message TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_evaluation_runs_status ON public.evaluation_runs(status);
CREATE INDEX IF NOT EXISTS idx_evaluation_runs_created_at ON public.evaluation_runs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_evaluation_results_run_id ON public.evaluation_results(run_id);

-- Row Level Security
ALTER TABLE public.evaluation_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evaluation_results ENABLE ROW LEVEL SECURITY;

-- Policies (Admin only)
CREATE POLICY "Allow all for admins" ON public.evaluation_runs
    FOR ALL TO authenticated
    USING (EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin'));

CREATE POLICY "Allow all for admins" ON public.evaluation_results
    FOR ALL TO authenticated
    USING (EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin'));
```

### 2. Tabloları Doğrulama

Dashboard'a gidin ve tablo kontrolü yapın:

1. `/dashboard/evaluation` sayfasını açın
2. "Tablo Kontrolü" mesajını görün
3. Tablolar eksikse uyarı görürsünüz

## Değerlendirme Başlatma

### Yöntem 1: Dashboard Üzerinden

1. **Dashboard'a gidin:**
   ```
   /dashboard/evaluation
   ```

2. **"Yeni Değerlendirme" butonuna tıklayın**

3. **Formu doldurun:**
   - Değerlendirme Adı (örn: "Haftalık RAG Kontrolü")
   - Sample Sayısı (slider ile 5-100 arası)

4. **"Başlat" butonuna tıklayın**

5. **İlerlemeyi takip edin:**
   - Progress bar gerçek zamanlı güncellenir
   - Her sample için durum gösterilir

### Yöntem 2: Hızlı Test

Sistemin çalışıp çalışmadığını kontrol etmek için:

1. **Dashboard'da "Hızlı Test" butonuna tıklayın**
2. Otomatik olarak 5 sample ile test başlar
3. ~1 dakikada sonuç alırsınız

### Yöntem 3: Programatik Kullanım

```typescript
import { runFullEvaluation } from '@/lib/ai/evaluation';

// Tam değerlendirme
const result = await runFullEvaluation(
  'Aylık RAG Değerlendirmesi',
  {
    sampleSize: 50,
    randomSampling: true,
  },
  (progress) => {
    console.log(`${progress.percentComplete}% tamamlandı`);
  },
  userId
);

// Sonuçları incele
console.log('Overall Score:', result.averageMetrics.overallScore);
```

## Sonuçları İnceleme

### Dashboard Metrik Kartları

Dashboard'da 6 ana metrik kartı görürsünüz:

| Kart | Açıklama |
|------|----------|
| Overall Score | Toplam performans skoru |
| Context Precision | Retrieval hassasiyeti |
| Context Recall | Retrieval kapsamı |
| Faithfulness | Hallucination kontrolü |
| Answer Relevancy | Yanıt alakalılığı |
| Answer Correctness | Yanıt doğruluğu |

### Run Listesi

Tamamlanan değerlendirmelerin listesi:

| Sütun | Açıklama |
|-------|----------|
| İsim | Değerlendirme adı |
| Tip | full / quick / custom |
| Durum | pending / running / completed / failed |
| Samples | Başarılı / Toplam |
| Overall Score | Ortalama skor |
| Tarih | Oluşturulma zamanı |

### Detaylı Sonuçlar

Bir run'a tıklayarak detaylara ulaşın:

1. **Özet Metrikler:** Run bazlı ortalamalar
2. **Bireysel Sonuçlar:** Her sample için detay
3. **Intent Analizi:** Intent bazlı performans
4. **Düşük Skorlu Örnekler:** İyileştirme için öncelikli alanlar

## Filtreleme ve Özelleştirme

### Sample Filtreleme

Değerlendirme başlatırken filtre uygulayabilirsiniz:

```typescript
const config = {
  sampleSize: 50,
  randomSampling: true,
  filters: {
    sentiment: ['angry', 'neutral'],  // Sadece bu sentiment'ler
    priority: ['urgent', 'high'],      // Sadece bu priority'ler
    dateFrom: '2024-01-01',            // Bu tarihten sonra
    dateTo: '2024-01-31',              // Bu tarihten önce
  },
};
```

### Metrik Ağırlıklarını Özelleştirme

```typescript
const config = {
  sampleSize: 50,
  metricWeights: {
    contextPrecision: 0.20,   // Varsayılan: 0.15
    contextRecall: 0.10,      // Varsayılan: 0.15
    faithfulness: 0.30,       // Varsayılan: 0.25
    answerRelevancy: 0.25,    // Varsayılan: 0.25
    answerCorrectness: 0.15,  // Varsayılan: 0.20
  },
};
```

### Threshold Uyarıları

Düşük skorlar için uyarı threshold'ları:

```typescript
const config = {
  sampleSize: 50,
  thresholds: {
    minFaithfulness: 0.70,      // Bu altında uyarı
    minAnswerRelevancy: 0.60,
    minOverallScore: 0.65,
  },
};
```

## Yaygın Kullanım Senaryoları

### Senaryo 1: Günlük Sağlık Kontrolü

```typescript
// Her gün 5 sample ile hızlı kontrol
const result = await runFullEvaluation(
  `Günlük Kontrol - ${new Date().toLocaleDateString()}`,
  { sampleSize: 5, randomSampling: true }
);

if (result.averageMetrics.overallScore < 0.6) {
  // Slack'e bildirim gönder
  await sendSlackAlert('RAG performansı düşük!');
}
```

### Senaryo 2: Haftalık Detaylı Analiz

```typescript
// Haftada bir 50 sample ile kapsamlı analiz
const result = await runFullEvaluation(
  'Haftalık Analiz',
  { sampleSize: 50, randomSampling: true }
);

// Intent bazlı rapor oluştur
for (const intent of result.metricsByIntent) {
  console.log(`${intent.intent}: ${intent.avgOverallScore}`);
}
```

### Senaryo 3: Sorunlu Alan Tespiti

```typescript
// Sadece "angry" müşteriler için analiz
const result = await runFullEvaluation(
  'Kızgın Müşteri Analizi',
  { 
    sampleSize: 30,
    filters: { sentiment: ['angry'] }
  }
);
```

### Senaryo 4: Yeni Döküman Sonrası Kontrol

Knowledge base'e yeni döküman ekledikten sonra:

```typescript
// Yeni eklenen konu için kontrol
const result = await runFullEvaluation(
  'Yeni Policy Dökümanı Kontrolü',
  { 
    sampleSize: 20,
    // Intent routing "POLICY_INQUIRY" olanları manuel seç
  }
);
```

## Sorun Giderme

### Tablolar Bulunamadı Hatası

**Belirti:** `evaluation_runs table not found`

**Çözüm:**
1. Supabase SQL Editor'e gidin
2. `scripts/sql/create-evaluation-tables.sql` içeriğini çalıştırın
3. Dashboard'u yenileyin

### Rate Limit Hatası

**Belirti:** `429 Too Many Requests`

**Çözüm:**
1. Sample sayısını azaltın
2. Concurrency'i düşürün
3. Birkaç dakika bekleyin

### Boş Sonuç Hatası

**Belirti:** `Değerlendirilecek mail bulunamadı`

**Çözüm:**
1. Mail tablosunda veri olduğundan emin olun
2. Filtreleri gevşetin
3. Tarih aralığını genişletin

### Düşük Metrikler

**Belirti:** Overall score < 0.5

**Çözüm:**
1. [Metrikler dökümanını](./metrics.md) inceleyin
2. Hangi metriğin düşük olduğunu tespit edin
3. İlgili iyileştirme stratejisini uygulayın

## En İyi Uygulamalar

### Düzenli Değerlendirme

| Frekans | Sample Sayısı | Amaç |
|---------|---------------|------|
| Günlük | 5 | Hızlı sağlık kontrolü |
| Haftalık | 25-50 | Trend analizi |
| Aylık | 100 | Kapsamlı performans raporu |

### Baseline Oluşturma

1. İlk değerlendirmede 100 sample kullanın
2. Bu sonucu "baseline" olarak kaydedin
3. Gelecek değerlendirmeleri baseline ile karşılaştırın

### Sürekli İyileştirme Döngüsü

```
1. Değerlendirme yap
       ↓
2. Düşük skorlu alanları tespit et
       ↓
3. İyileştirme uygula (prompt, knowledge base, vb.)
       ↓
4. Tekrar değerlendir
       ↓
5. Karşılaştır ve tekrarla
```

## İlgili Dökümanlar

- [RAGAS Overview](./README.md)
- [Metrics Reference](./metrics.md)
- [API Documentation](./api.md)
