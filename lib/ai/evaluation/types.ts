/**
 * RAGAS Evaluation System - Type Definitions
 * 
 * Bu modül RAGAS değerlendirme sistemi için tüm tip tanımlamalarını içerir.
 * Tüm tipler merkezi olarak burada tanımlanarak kod tutarlılığı sağlanır.
 * 
 * Tipler:
 * - Test case yapıları
 * - Metrik sonuçları
 * - Evaluation run konfigürasyonu
 * - API response tipleri
 * 
 * @module lib/ai/evaluation/types
 */

import { QueryIntent, RoutingDecision } from '../vector/types';

// ============================================================================
// TEMEL TİPLER
// ============================================================================

/**
 * Değerlendirme çalışması durumu
 */
export type EvaluationRunStatus = 'pending' | 'running' | 'completed' | 'failed';

/**
 * Değerlendirme çalışması tipi
 */
export type EvaluationRunType = 'full' | 'quick' | 'custom';

/**
 * Bireysel test sonucu durumu
 */
export type EvaluationResultStatus = 'pending' | 'completed' | 'failed';

// ============================================================================
// TEST CASE TİPLERİ
// ============================================================================

/**
 * Mail tablosundan çekilen ham veri
 */
export interface RawMailData {
  id: string;
  customer_name: string;
  message_text: string;
  status: 'open' | 'in_progress' | 'closed';
  ai_sentiment: 'angry' | 'neutral' | 'satisfied' | 'potential' | null;
  ai_priority: 'urgent' | 'high' | 'normal' | 'low' | null;
  created_at: string;
  // İlişkili sipariş bilgisi (varsa)
  order_id?: string;
  tracking_number?: string;
}

/**
 * RAGAS test case yapısı
 * Her değerlendirme için kullanılan temel birim
 */
export interface RagasTestCase {
  // Tanımlayıcılar
  id: string;
  mailId: string;
  
  // Test verileri
  question: string;           // Müşteri sorusu (message_text)
  groundTruth: string;        // AI tarafından üretilen ideal cevap
  contexts: string[];         // RAG'ın getirdiği dökümanlar
  answer: string;             // RAG sisteminin verdiği cevap
  
  // Meta bilgiler
  metadata: {
    customerName: string;
    sentiment: string | null;
    priority: string | null;
    createdAt: string;
    // Order bilgisi varsa
    orderId?: string;
    trackingNumber?: string;
  };
}

/**
 * Ground Truth üretimi için input
 */
export interface GroundTruthInput {
  question: string;
  customerName: string;
  sentiment: string | null;
  priority: string | null;
  // Opsiyonel: Gerçek sipariş durumu (orders tablosundan)
  orderStatus?: {
    orderId: string;
    status: string;
    statusDescription: string;
    trackingNumber: string | null;
  };
}

// ============================================================================
// METRİK TİPLERİ
// ============================================================================

/**
 * RAGAS metrik sonuçları
 * Her metrik 0.0 - 1.0 arası değer alır
 */
export interface RagasMetrics {
  // Retrieval Quality Metrics
  contextPrecision: number;   // Getirilen dökümanların kaçı gerçekten alakalı?
  contextRecall: number;      // Tüm alakalı bilgiler getirildi mi?
  
  // Generation Quality Metrics
  faithfulness: number;       // Cevap sadece context'e mi dayanıyor? (Hallucination check)
  answerRelevancy: number;    // Cevap soruya ne kadar alakalı?
  answerCorrectness: number;  // Cevap doğru mu? (Ground truth ile karşılaştırma)
  
  // Composite Score
  overallScore: number;       // Tüm metriklerin ağırlıklı ortalaması
}

/**
 * Metrik hesaplama için gerekli veriler
 */
export interface MetricCalculationInput {
  question: string;
  groundTruth: string;
  answer: string;
  contexts: string[];
}

/**
 * Intent bazlı metrik özeti
 */
export interface IntentMetricsSummary {
  intent: QueryIntent;
  sampleCount: number;
  avgContextPrecision: number;
  avgFaithfulness: number;
  avgAnswerRelevancy: number;
  avgAnswerCorrectness: number;
  avgOverallScore: number;
}

// ============================================================================
// EVALUATION RUN TİPLERİ
// ============================================================================

/**
 * Değerlendirme çalışması konfigürasyonu
 */
export interface EvaluationRunConfig {
  // Temel ayarlar
  sampleSize: number;         // Kaç ticket test edilecek
  randomSampling: boolean;    // Rastgele mi yoksa sıralı mı?
  
  // Model ayarları
  model: string;              // Kullanılacak model (gpt-4o-mini)
  temperature: number;        // Model sıcaklığı
  
  // Metrik ağırlıkları (toplam = 1.0 olmalı)
  metricWeights: {
    contextPrecision: number;
    contextRecall: number;
    faithfulness: number;
    answerRelevancy: number;
    answerCorrectness: number;
  };
  
  // Filtreler (opsiyonel) - Mail tablosuyla uyumlu tipler
  filters?: {
    sentiment?: Array<'angry' | 'neutral' | 'satisfied' | 'potential'>;
    priority?: Array<'urgent' | 'high' | 'normal' | 'low'>;
    dateFrom?: string;        // Tarih aralığı başlangıcı
    dateTo?: string;          // Tarih aralığı bitişi
  };
  
  // Threshold'lar (uyarı için)
  thresholds?: {
    minFaithfulness: number;      // Bu değerin altı uyarı
    minAnswerRelevancy: number;
    minOverallScore: number;
  };
}

/**
 * Varsayılan konfigürasyon
 */
export const DEFAULT_EVALUATION_CONFIG: EvaluationRunConfig = {
  sampleSize: 50,
  randomSampling: true,
  model: 'gpt-4o-mini',
  temperature: 0.3,
  metricWeights: {
    contextPrecision: 0.15,
    contextRecall: 0.15,
    faithfulness: 0.25,       // En önemli: hallucination tespiti
    answerRelevancy: 0.25,    // Önemli: cevabın alakalılığı
    answerCorrectness: 0.20,  // Önemli: cevabın doğruluğu
  },
  thresholds: {
    minFaithfulness: 0.7,
    minAnswerRelevancy: 0.6,
    minOverallScore: 0.6,
  },
};

/**
 * Değerlendirme çalışması sonucu
 */
export interface EvaluationRunResult {
  // Kimlik
  runId: string;
  runName: string;
  runType: EvaluationRunType;
  status: EvaluationRunStatus;
  
  // İstatistikler
  totalSamples: number;
  completedSamples: number;
  failedSamples: number;
  
  // Ortalama metrikler
  averageMetrics: RagasMetrics;
  
  // Intent bazlı analiz
  metricsByIntent: IntentMetricsSummary[];
  
  // Maliyet ve süre
  totalCost: number;
  totalLatencyMs: number;
  avgLatencyMs: number;
  
  // Zaman bilgisi
  startedAt: Date | null;
  completedAt: Date | null;
  createdAt: Date;
}

// ============================================================================
// BİREYSEL SONUÇ TİPLERİ
// ============================================================================

/**
 * Tek bir test case değerlendirme sonucu
 */
export interface EvaluationResult {
  // Kimlikler
  id: string;
  runId: string;
  mailId: string;
  
  // Test verileri
  question: string;
  groundTruth: string | null;
  ragAnswer: string | null;
  contexts: string[];
  
  // Meta bilgiler
  customerName: string | null;
  mailSentiment: string | null;
  mailPriority: string | null;
  
  // Metrikler
  metrics: RagasMetrics | null;
  
  // Hibrit RAG bilgileri
  routingIntent: QueryIntent | null;
  usedStructuredSearch: boolean;
  usedSemanticSearch: boolean;
  semanticResultsCount: number;
  
  // Performans
  responseLatencyMs: number | null;
  tokenCost: number | null;
  
  // Durum
  status: EvaluationResultStatus;
  errorMessage: string | null;
  evaluatedAt: Date | null;
  createdAt: Date;
}

// ============================================================================
// API RESPONSE TİPLERİ
// ============================================================================

/**
 * Ground Truth üretimi sonucu
 */
export interface GroundTruthGenerationResult {
  success: boolean;
  groundTruth?: string;
  reasoning?: string;
  error?: string;
  tokensUsed?: number;
  cost?: number;
}

/**
 * RAG cevap üretimi sonucu
 */
export interface RagAnswerResult {
  success: boolean;
  answer?: string;
  contexts?: string[];
  routingDecision?: RoutingDecision;
  usedStructuredSearch?: boolean;
  usedSemanticSearch?: boolean;
  semanticResultsCount?: number;
  latencyMs?: number;
  cost?: number;
  error?: string;
}

/**
 * Metrik hesaplama sonucu
 */
export interface MetricCalculationResult {
  success: boolean;
  metrics?: RagasMetrics;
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

/**
 * Batch evaluation progress callback
 */
export interface EvaluationProgress {
  currentIndex: number;
  totalCount: number;
  percentComplete: number;
  currentMailId: string;
  currentStatus: 'processing' | 'completed' | 'failed';
  lastError?: string;
}

/**
 * Evaluation progress callback fonksiyonu
 */
export type EvaluationProgressCallback = (progress: EvaluationProgress) => void;

// ============================================================================
// DASHBOARD TİPLERİ
// ============================================================================

/**
 * Dashboard için özet veriler
 */
export interface EvaluationDashboardStats {
  // Son çalışma bilgisi
  lastRun: {
    id: string;
    name: string;
    status: EvaluationRunStatus;
    completedAt: Date | null;
    overallScore: number;
  } | null;
  
  // Genel istatistikler
  totalRuns: number;
  totalEvaluations: number;
  averageOverallScore: number;
  
  // Trend (son 7 gün)
  scoreTrend: Array<{
    date: string;
    score: number;
    sampleCount: number;
  }>;
  
  // Metrik dağılımı
  metricDistribution: {
    excellent: number;      // > 0.8
    good: number;           // 0.6 - 0.8
    fair: number;           // 0.4 - 0.6
    poor: number;           // < 0.4
  };
  
  // Sorunlu alanlar (IntentMetricsSummary ile uyumlu)
  lowPerformingIntents: IntentMetricsSummary[];
}

/**
 * Chart verisi için tip
 */
export interface ChartDataPoint {
  label: string;
  value: number;
  color?: string;
}

/**
 * Radar chart verisi (metrik karşılaştırma)
 */
export interface RadarChartData {
  labels: string[];
  datasets: Array<{
    label: string;
    data: number[];
    backgroundColor?: string;
    borderColor?: string;
  }>;
}
