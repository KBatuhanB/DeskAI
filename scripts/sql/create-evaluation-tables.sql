-- ============================================================================
-- RAGAS Evaluation System - Veritabanı Tabloları
-- ============================================================================
-- 
-- Bu script RAGAS değerlendirme sistemi için gerekli tabloları oluşturur:
-- 1. evaluation_runs - Toplu değerlendirme çalışmaları
-- 2. evaluation_results - Her ticket için detaylı sonuçlar
-- 3. evaluation_metrics_summary - Metrik özetleri ve trendler
--
-- Kullanım: Bu SQL'i Supabase SQL Editor'da çalıştırın
-- ============================================================================

-- ============================================================================
-- 1. EVALUATION RUNS TABLOSU
-- Her değerlendirme çalışmasının meta bilgilerini tutar
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.evaluation_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Çalışma bilgileri
  run_name TEXT NOT NULL,
  run_type TEXT NOT NULL CHECK (run_type IN ('full', 'quick', 'custom')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'running', 'completed', 'failed')),
  
  -- Konfigürasyon (JSON olarak saklanır)
  config JSONB NOT NULL DEFAULT '{}',
  
  -- İstatistikler
  total_samples INTEGER NOT NULL DEFAULT 0,
  completed_samples INTEGER NOT NULL DEFAULT 0,
  failed_samples INTEGER NOT NULL DEFAULT 0,
  
  -- Ortalama metrikler (çalışma tamamlandığında güncellenir)
  avg_context_precision DECIMAL(5,4),
  avg_context_recall DECIMAL(5,4),
  avg_faithfulness DECIMAL(5,4),
  avg_answer_relevancy DECIMAL(5,4),
  avg_answer_correctness DECIMAL(5,4),
  overall_score DECIMAL(5,4),
  
  -- Zaman ve maliyet bilgileri
  total_cost DECIMAL(10,6) DEFAULT 0,
  total_latency_ms BIGINT DEFAULT 0,
  avg_latency_ms DECIMAL(10,2),
  
  -- Kullanıcı bilgisi (kim çalıştırdı)
  created_by UUID REFERENCES public.users(id),
  
  -- Timestamps
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index: Hızlı sorgulama için
CREATE INDEX IF NOT EXISTS idx_evaluation_runs_status ON public.evaluation_runs(status);
CREATE INDEX IF NOT EXISTS idx_evaluation_runs_created_at ON public.evaluation_runs(created_at DESC);

-- ============================================================================
-- 2. EVALUATION RESULTS TABLOSU
-- Her ticket değerlendirmesinin detaylı sonuçlarını tutar
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.evaluation_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- İlişkiler
  run_id UUID NOT NULL REFERENCES public.evaluation_runs(id) ON DELETE CASCADE,
  mail_id BIGINT REFERENCES public."Mail"(id),
  
  -- Test verileri
  question TEXT NOT NULL,                    -- Customer question (from Mail table)
  ground_truth TEXT,                         -- AI-generated ideal answer
  rag_answer TEXT,                           -- RAG system answer
  retrieved_contexts JSONB NOT NULL DEFAULT '[]',  -- Retrieved documents from RAG
  
  -- Ek bilgiler
  customer_name TEXT,
  mail_sentiment TEXT,
  mail_priority TEXT,
  
  -- RAGAS Metrikleri (0.0 - 1.0 arası)
  context_precision DECIMAL(5,4),            -- Getirilen dökümanların alakalılığı
  context_recall DECIMAL(5,4),               -- Tüm alakalı bilgiler getirildi mi?
  faithfulness DECIMAL(5,4),                 -- Cevap sadece context'e dayanıyor mu?
  answer_relevancy DECIMAL(5,4),             -- Cevap soruya ne kadar alakalı?
  answer_correctness DECIMAL(5,4),           -- Cevap doğru mu? (ground truth karşılaştırma)
  
  -- Ek metrikler
  response_latency_ms INTEGER,               -- RAG pipeline süresi
  processing_time_ms INTEGER,                -- Metric calculation processing time
  token_cost DECIMAL(10,6),                  -- OpenAI API maliyeti
  overall_score DECIMAL(5,4),                -- Overall combined score
  
  -- Hibrit RAG bilgileri
  routing_intent TEXT,                       -- Hangi intent tespit edildi
  used_structured_search BOOLEAN DEFAULT FALSE,
  used_semantic_search BOOLEAN DEFAULT FALSE,
  semantic_results_count INTEGER DEFAULT 0,
  rag_metadata JSONB NOT NULL DEFAULT '{}',  -- RAG pipeline metadata (routing, source info, etc)
  
  -- Hata durumu
  error_message TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed')),
  
  -- Timestamps
  evaluated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes: Performans için
CREATE INDEX IF NOT EXISTS idx_evaluation_results_run_id ON public.evaluation_results(run_id);
CREATE INDEX IF NOT EXISTS idx_evaluation_results_mail_id ON public.evaluation_results(mail_id);
CREATE INDEX IF NOT EXISTS idx_evaluation_results_status ON public.evaluation_results(status);
CREATE INDEX IF NOT EXISTS idx_evaluation_results_created_at ON public.evaluation_results(created_at DESC);

-- ============================================================================
-- 3. EVALUATION METRICS SUMMARY TABLOSU
-- Günlük/haftalık metrik özetleri için (trend analizi)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.evaluation_metrics_summary (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Periyot bilgisi
  period_type TEXT NOT NULL CHECK (period_type IN ('daily', 'weekly', 'monthly')),
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  
  -- Örnek sayısı
  total_evaluations INTEGER NOT NULL DEFAULT 0,
  
  -- Ortalama metrikler
  avg_context_precision DECIMAL(5,4),
  avg_context_recall DECIMAL(5,4),
  avg_faithfulness DECIMAL(5,4),
  avg_answer_relevancy DECIMAL(5,4),
  avg_answer_correctness DECIMAL(5,4),
  overall_score DECIMAL(5,4),
  
  -- Min/Max değerler (outlier tespiti için)
  min_faithfulness DECIMAL(5,4),
  max_faithfulness DECIMAL(5,4),
  
  -- Dağılım bilgisi
  scores_distribution JSONB,                 -- {"0-0.2": 5, "0.2-0.4": 10, ...}
  
  -- Intent bazlı analiz
  metrics_by_intent JSONB,                   -- {"POLICY_INQUIRY": {...}, ...}
  
  -- Maliyet ve performans
  total_cost DECIMAL(10,6),
  avg_latency_ms DECIMAL(10,2),
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Unique constraint: Her periyot için tek kayıt
  UNIQUE(period_type, period_start)
);

-- Index
CREATE INDEX IF NOT EXISTS idx_metrics_summary_period ON public.evaluation_metrics_summary(period_type, period_start DESC);

-- ============================================================================
-- 4. TRIGGERS
-- ============================================================================

-- updated_at otomatik güncelleme trigger'ı
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- evaluation_runs için trigger
DROP TRIGGER IF EXISTS trigger_evaluation_runs_updated_at ON public.evaluation_runs;
CREATE TRIGGER trigger_evaluation_runs_updated_at
  BEFORE UPDATE ON public.evaluation_runs
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- evaluation_metrics_summary için trigger
DROP TRIGGER IF EXISTS trigger_metrics_summary_updated_at ON public.evaluation_metrics_summary;
CREATE TRIGGER trigger_metrics_summary_updated_at
  BEFORE UPDATE ON public.evaluation_metrics_summary
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- 5. RLS POLİCİES (Row Level Security)
-- ============================================================================

-- RLS'i aktif et
ALTER TABLE public.evaluation_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evaluation_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evaluation_metrics_summary ENABLE ROW LEVEL SECURITY;

-- Admin her şeyi görebilir
CREATE POLICY "Admins can view all evaluation_runs"
  ON public.evaluation_runs FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE users.id = auth.uid() AND users.role = 'admin'
    )
  );

CREATE POLICY "Admins can insert evaluation_runs"
  ON public.evaluation_runs FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE users.id = auth.uid() AND users.role = 'admin'
    )
  );

CREATE POLICY "Admins can update evaluation_runs"
  ON public.evaluation_runs FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE users.id = auth.uid() AND users.role = 'admin'
    )
  );

-- evaluation_results için benzer politikalar
CREATE POLICY "Admins can view all evaluation_results"
  ON public.evaluation_results FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE users.id = auth.uid() AND users.role = 'admin'
    )
  );

CREATE POLICY "Admins can manage evaluation_results"
  ON public.evaluation_results FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE users.id = auth.uid() AND users.role = 'admin'
    )
  );

-- metrics_summary için
CREATE POLICY "Admins can view metrics_summary"
  ON public.evaluation_metrics_summary FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE users.id = auth.uid() AND users.role = 'admin'
    )
  );

CREATE POLICY "Admins can manage metrics_summary"
  ON public.evaluation_metrics_summary FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE users.id = auth.uid() AND users.role = 'admin'
    )
  );

-- Service Role (backend) için bypass
-- Not: supabaseAdmin client zaten RLS'i bypass ediyor

-- ============================================================================
-- 6. ÖRNEK VERİ EKLEME (Test için)
-- ============================================================================
-- Bu kısmı production'da çalıştırmayın, sadece test için

-- COMMENT: Tablolar oluşturuldu. Şimdi uygulamadan veri eklenebilir.

-- ============================================================================
-- VERİFİKASYON
-- ============================================================================
-- Tabloların oluşturulduğunu kontrol edin:
-- SELECT table_name FROM information_schema.tables 
-- WHERE table_schema = 'public' AND table_name LIKE 'evaluation%';
