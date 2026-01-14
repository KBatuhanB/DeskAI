/**
 * Evaluation Database Queries Module
 * 
 * Bu modül RAGAS değerlendirme verilerini veritabanından sorgulamak
 * ve dashboard için gerekli istatistikleri hesaplamak için kullanılır.
 * 
 * Fonksiyonlar:
 * - getEvaluationRuns: Tüm değerlendirme çalışmalarını listele
 * - getEvaluationRunById: Tek bir çalışmanın detayları
 * - getEvaluationResults: Bir çalışmanın sonuçları
 * - getDashboardStats: Dashboard için özet istatistikler
 * - getMetricsTrend: Zaman bazlı metrik trendi
 * 
 * @module lib/db/evaluation-queries
 */

import { supabaseAdmin } from './supabase';
import {
  EvaluationRunResult,
  EvaluationResult,
  EvaluationDashboardStats,
  RagasMetrics,
  IntentMetricsSummary,
  EvaluationRunStatus,
} from '@/lib/ai/evaluation/types';

// ============================================================================
// EVALUATION RUN SORGULARI
// ============================================================================

/**
 * Tüm değerlendirme çalışmalarını listele
 * 
 * @param limit - Maksimum kayıt sayısı
 * @param offset - Sayfalama için offset
 * @returns Değerlendirme çalışmaları listesi
 */
export async function getEvaluationRuns(
  limit: number = 20,
  offset: number = 0
): Promise<{
  runs: EvaluationRunResult[];
  total: number;
}> {
  try {
    // Toplam sayıyı al
    const { count } = await (supabaseAdmin as any)
      .from('evaluation_runs')
      .select('*', { count: 'exact', head: true });

    // Verileri al
    const { data, error } = await (supabaseAdmin as any)
      .from('evaluation_runs')
      .select('*')
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw error;

    const runs: EvaluationRunResult[] = (data || []).map((row: any) => ({
      runId: row.id,
      runName: row.run_name,
      runType: row.run_type as any,
      status: row.status as EvaluationRunStatus,
      totalSamples: row.total_samples,
      completedSamples: row.completed_samples,
      failedSamples: row.failed_samples,
      averageMetrics: {
        contextPrecision: row.avg_context_precision || 0,
        contextRecall: row.avg_context_recall || 0,
        faithfulness: row.avg_faithfulness || 0,
        answerRelevancy: row.avg_answer_relevancy || 0,
        answerCorrectness: row.avg_answer_correctness || 0,
        overallScore: row.avg_overall_score || 0,
      },
      metricsByIntent: [],
      totalCost: row.total_cost || 0,
      totalLatencyMs: row.total_latency_ms || 0,
      avgLatencyMs: row.avg_latency_ms || 0,
      startedAt: row.started_at ? new Date(row.started_at) : null,
      completedAt: row.completed_at ? new Date(row.completed_at) : null,
      createdAt: new Date(row.created_at),
    }));

    return {
      runs,
      total: count || 0,
    };
  } catch (error: any) {
    console.error('[getEvaluationRuns] Hata:', error);
    throw new Error(`Değerlendirme çalışmaları alınamadı: ${error.message}`);
  }
}

/**
 * Tek bir değerlendirme çalışmasının detaylarını al
 * 
 * @param runId - Çalışma ID'si
 * @returns Çalışma detayları veya null
 */
export async function getEvaluationRunById(
  runId: string
): Promise<EvaluationRunResult | null> {
  try {
    const { data, error } = await (supabaseAdmin as any)
      .from('evaluation_runs')
      .select('*')
      .eq('id', runId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null; // Not found
      throw error;
    }

    if (!data) return null;

    // Intent bazlı metrik özeti al
    const metricsByIntent = await getMetricsByIntent(runId);

    return {
      runId: data.id,
      runName: data.run_name,
      runType: data.run_type as any,
      status: data.status as EvaluationRunStatus,
      totalSamples: data.total_samples,
      completedSamples: data.completed_samples,
      failedSamples: data.failed_samples,
      averageMetrics: {
        contextPrecision: data.avg_context_precision || 0,
        contextRecall: data.avg_context_recall || 0,
        faithfulness: data.avg_faithfulness || 0,
        answerRelevancy: data.avg_answer_relevancy || 0,
        answerCorrectness: data.avg_answer_correctness || 0,
        overallScore: data.avg_overall_score || 0,
      },
      metricsByIntent,
      totalCost: data.total_cost || 0,
      totalLatencyMs: data.total_latency_ms || 0,
      avgLatencyMs: data.avg_latency_ms || 0,
      startedAt: data.started_at ? new Date(data.started_at) : null,
      completedAt: data.completed_at ? new Date(data.completed_at) : null,
      createdAt: new Date(data.created_at),
    };
  } catch (error: any) {
    console.error('[getEvaluationRunById] Hata:', error);
    throw new Error(`Değerlendirme çalışması alınamadı: ${error.message}`);
  }
}

/**
 * Bir çalışmanın intent bazlı metrik özetini hesapla
 * 
 * @param runId - Çalışma ID'si
 * @returns Intent bazlı metrik özeti
 */
async function getMetricsByIntent(runId: string): Promise<IntentMetricsSummary[]> {
  try {
    // Not: routing_intent artık rag_metadata içinde JSON olarak saklanıyor
    const { data, error } = await (supabaseAdmin as any)
      .from('evaluation_results')
      .select('rag_metadata, context_precision, faithfulness, answer_relevancy, answer_correctness')
      .eq('run_id', runId)
      .not('error_message', 'is', null);

    if (error) throw error;
    if (!data || data.length === 0) return [];

    // Intent'lere göre grupla
    const intentGroups = new Map<string, any[]>();
    
    for (const row of data) {
      const metadata = row.rag_metadata || {};
      const intent = metadata.routingIntent || 'UNKNOWN';
      if (!intentGroups.has(intent)) {
        intentGroups.set(intent, []);
      }
      intentGroups.get(intent)!.push(row);
    }

    // Her intent için ortalama hesapla
    const summaries: IntentMetricsSummary[] = [];
    
    for (const [intent, rows] of intentGroups) {
      const count = rows.length;
      
      // Ağırlıklı ortalama hesapla (null değerler hariç)
      const avgContextPrecision = rows.reduce((sum, r) => sum + (r.context_precision || 0), 0) / count;
      const avgFaithfulness = rows.reduce((sum, r) => sum + (r.faithfulness || 0), 0) / count;
      const avgAnswerRelevancy = rows.reduce((sum, r) => sum + (r.answer_relevancy || 0), 0) / count;
      const avgAnswerCorrectness = rows.reduce((sum, r) => sum + (r.answer_correctness || 0), 0) / count;
      
      // Overall score hesapla
      const avgOverallScore = (
        avgContextPrecision * 0.15 +
        avgFaithfulness * 0.25 +
        avgAnswerRelevancy * 0.25 +
        avgAnswerCorrectness * 0.20 +
        0.15 * 0.5 // Context recall için varsayılan
      );

      summaries.push({
        intent: intent as any,
        sampleCount: count,
        avgContextPrecision,
        avgFaithfulness,
        avgAnswerRelevancy,
        avgAnswerCorrectness,
        avgOverallScore,
      });
    }

    // Skor'a göre sırala (düşükten yükseğe - problemli olanlar önce)
    return summaries.sort((a, b) => a.avgOverallScore - b.avgOverallScore);
  } catch (error: any) {
    console.error('[getMetricsByIntent] Hata:', error);
    return [];
  }
}

// ============================================================================
// EVALUATION RESULT SORGULARI
// ============================================================================

/**
 * Bir çalışmanın değerlendirme sonuçlarını al
 * 
 * @param runId - Çalışma ID'si
 * @param options - Filtreleme seçenekleri
 * @returns Değerlendirme sonuçları listesi
 */
export async function getEvaluationResults(
  runId: string,
  options?: {
    status?: 'completed' | 'failed' | 'pending';
    limit?: number;
    offset?: number;
    orderBy?: 'created_at' | 'faithfulness' | 'answer_relevancy' | 'answer_correctness';
    orderDir?: 'asc' | 'desc';
  }
): Promise<{
  results: EvaluationResult[];
  total: number;
}> {
  try {
    const { status, limit = 50, offset = 0, orderBy = 'created_at', orderDir = 'desc' } = options || {};

    // Toplam sayı
    let countQuery = (supabaseAdmin as any)
      .from('evaluation_results')
      .select('*', { count: 'exact', head: true })
      .eq('run_id', runId);
    
    if (status) {
      countQuery = countQuery.eq('status', status);
    }
    
    const { count } = await countQuery;

    // Verileri al
    let dataQuery = (supabaseAdmin as any)
      .from('evaluation_results')
      .select('*')
      .eq('run_id', runId)
      .order(orderBy, { ascending: orderDir === 'asc' })
      .range(offset, offset + limit - 1);
    
    if (status) {
      dataQuery = dataQuery.eq('status', status);
    }

    const { data, error } = await dataQuery;

    if (error) throw error;

    const results: EvaluationResult[] = (data || []).map((row: any) => {
      const metadata = row.rag_metadata || {};
      const contexts = row.retrieved_contexts 
        ? (typeof row.retrieved_contexts === 'string' 
          ? JSON.parse(row.retrieved_contexts) 
          : row.retrieved_contexts)
        : [];
      
      return {
        id: row.id,
        runId: row.run_id,
        mailId: row.mail_id,
        question: row.question,
        groundTruth: row.ground_truth,
        ragAnswer: row.rag_answer,
        contexts,
        customerName: metadata.customerName || '',
        mailSentiment: metadata.mailSentiment || null,
        mailPriority: metadata.mailPriority || null,
        metrics: {
          contextPrecision: row.context_precision || 0,
          contextRecall: row.context_recall || 0,
          faithfulness: row.faithfulness || 0,
          answerRelevancy: row.answer_relevancy || 0,
          answerCorrectness: row.answer_correctness || 0,
          overallScore: row.overall_score || calculateOverallScore({
            contextPrecision: row.context_precision || 0,
            contextRecall: row.context_recall || 0,
            faithfulness: row.faithfulness || 0,
            answerRelevancy: row.answer_relevancy || 0,
            answerCorrectness: row.answer_correctness || 0,
            overallScore: 0,
          }),
        },
        routingIntent: metadata.routingIntent || null,
        usedStructuredSearch: metadata.usedStructuredSearch || false,
        usedSemanticSearch: metadata.usedSemanticSearch || false,
        semanticResultsCount: metadata.semanticResultsCount || 0,
        responseLatencyMs: row.processing_time_ms,
        tokenCost: null,
        status: row.error_message ? 'failed' : 'completed',
        errorMessage: row.error_message,
        evaluatedAt: null,
        createdAt: new Date(row.created_at),
      };
    });

    return {
      results,
      total: count || 0,
    };
  } catch (error: any) {
    console.error('[getEvaluationResults] Hata:', error);
    throw new Error(`Değerlendirme sonuçları alınamadı: ${error.message}`);
  }
}

/**
 * Overall score hesapla (helper)
 */
function calculateOverallScore(metrics: RagasMetrics): number {
  return (
    metrics.contextPrecision * 0.15 +
    metrics.contextRecall * 0.15 +
    metrics.faithfulness * 0.25 +
    metrics.answerRelevancy * 0.25 +
    metrics.answerCorrectness * 0.20
  );
}

// ============================================================================
// DASHBOARD İSTATİSTİKLERİ
// ============================================================================

/**
 * Dashboard için özet istatistikleri al
 * 
 * @returns Dashboard istatistikleri
 */
export async function getEvaluationDashboardStats(): Promise<EvaluationDashboardStats> {
  try {
    // 1. Son çalışma bilgisi
    const { data: lastRunData } = await (supabaseAdmin as any)
      .from('evaluation_runs')
      .select('id, run_name, status, completed_at, avg_overall_score')
      .eq('status', 'completed')
      .order('completed_at', { ascending: false })
      .limit(1)
      .single();

    // 2. Genel istatistikler
    const { count: totalRuns } = await (supabaseAdmin as any)
      .from('evaluation_runs')
      .select('*', { count: 'exact', head: true });

    const { count: totalEvaluations } = await (supabaseAdmin as any)
      .from('evaluation_results')
      .select('*', { count: 'exact', head: true })
      .is('error_message', null);

    // 3. Ortalama overall score
    const { data: avgData } = await (supabaseAdmin as any)
      .from('evaluation_runs')
      .select('avg_overall_score')
      .eq('status', 'completed')
      .not('avg_overall_score', 'is', null);

    const avgOverallScore = avgData && avgData.length > 0
      ? avgData.reduce((sum: number, r: any) => sum + (r.avg_overall_score || 0), 0) / avgData.length
      : 0;

    // 4. Son 7 günlük trend
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const { data: trendData } = await (supabaseAdmin as any)
      .from('evaluation_runs')
      .select('completed_at, avg_overall_score, completed_samples')
      .eq('status', 'completed')
      .gte('completed_at', sevenDaysAgo.toISOString())
      .order('completed_at', { ascending: true });

    const scoreTrend = (trendData || []).map((row: any) => ({
      date: row.completed_at ? new Date(row.completed_at).toISOString().split('T')[0] : '',
      score: row.avg_overall_score || 0,
      sampleCount: row.completed_samples || 0,
    }));

    // 5. Metrik dağılımı (son tamamlanan run'dan)
    let metricDistribution = { excellent: 0, good: 0, fair: 0, poor: 0 };
    
    if (lastRunData) {
      const { data: distData } = await (supabaseAdmin as any)
        .from('evaluation_results')
        .select('faithfulness')
        .eq('run_id', lastRunData.id)
        .is('error_message', null)
        .not('faithfulness', 'is', null);

      if (distData) {
        for (const row of distData) {
          const score = row.faithfulness || 0;
          if (score >= 0.8) metricDistribution.excellent++;
          else if (score >= 0.6) metricDistribution.good++;
          else if (score >= 0.4) metricDistribution.fair++;
          else metricDistribution.poor++;
        }
      }
    }

    // 6. Düşük performanslı intent'ler
    let lowPerformingIntents: EvaluationDashboardStats['lowPerformingIntents'] = [];
    
    if (lastRunData) {
      const intentSummaries = await getMetricsByIntent(lastRunData.id);
      lowPerformingIntents = intentSummaries
        .filter(s => s.avgOverallScore < 0.6)
        .slice(0, 5);
    }

    return {
      lastRun: lastRunData ? {
        id: lastRunData.id,
        name: lastRunData.run_name,
        status: lastRunData.status as EvaluationRunStatus,
        completedAt: lastRunData.completed_at ? new Date(lastRunData.completed_at) : null,
        overallScore: lastRunData.avg_overall_score || 0,
      } : null,
      totalRuns: totalRuns || 0,
      totalEvaluations: totalEvaluations || 0,
      averageOverallScore: avgOverallScore,
      scoreTrend,
      metricDistribution,
      lowPerformingIntents,
    };
  } catch (error: any) {
    console.error('[getEvaluationDashboardStats] Hata:', error);
    throw new Error(`Dashboard istatistikleri alınamadı: ${error.message}`);
  }
}

/**
 * Belirli bir zaman aralığı için metrik trendi
 * 
 * @param days - Kaç günlük veri
 * @returns Günlük metrik değerleri
 */
export async function getMetricsTrend(
  days: number = 30
): Promise<Array<{
  date: string;
  avgFaithfulness: number;
  avgAnswerRelevancy: number;
  avgAnswerCorrectness: number;
  avgOverallScore: number;
  sampleCount: number;
}>> {
  try {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const { data, error } = await (supabaseAdmin as any)
      .from('evaluation_runs')
      .select('completed_at, avg_faithfulness, avg_answer_relevancy, avg_answer_correctness, avg_overall_score, completed_samples')
      .eq('status', 'completed')
      .gte('completed_at', startDate.toISOString())
      .order('completed_at', { ascending: true });

    if (error) throw error;

    return (data || []).map((row: any) => ({
      date: row.completed_at ? new Date(row.completed_at).toISOString().split('T')[0] : '',
      avgFaithfulness: row.avg_faithfulness || 0,
      avgAnswerRelevancy: row.avg_answer_relevancy || 0,
      avgAnswerCorrectness: row.avg_answer_correctness || 0,
      avgOverallScore: row.avg_overall_score || 0,
      sampleCount: row.completed_samples || 0,
    }));
  } catch (error: any) {
    console.error('[getMetricsTrend] Hata:', error);
    return [];
  }
}

/**
 * En düşük skorlu değerlendirmeleri al (iyileştirme için)
 * 
 * @param runId - Çalışma ID'si
 * @param limit - Kaç kayıt
 * @returns Düşük skorlu değerlendirmeler
 */
export async function getLowestScoringResults(
  runId: string,
  limit: number = 10
): Promise<EvaluationResult[]> {
  try {
    const { data, error } = await (supabaseAdmin as any)
      .from('evaluation_results')
      .select('*')
      .eq('run_id', runId)
      .is('error_message', null)
      .not('faithfulness', 'is', null)
      .order('faithfulness', { ascending: true })
      .limit(limit);

    if (error) throw error;

    return (data || []).map((row: any) => {
      const metadata = row.rag_metadata || {};
      const contexts = row.retrieved_contexts 
        ? (typeof row.retrieved_contexts === 'string' 
          ? JSON.parse(row.retrieved_contexts) 
          : row.retrieved_contexts)
        : [];
      
      return {
        id: row.id,
        runId: row.run_id,
        mailId: row.mail_id,
        question: row.question,
        groundTruth: row.ground_truth,
        ragAnswer: row.rag_answer,
        contexts,
        customerName: metadata.customerName || '',
        mailSentiment: metadata.mailSentiment || null,
        mailPriority: metadata.mailPriority || null,
        metrics: {
          contextPrecision: row.context_precision || 0,
          contextRecall: row.context_recall || 0,
          faithfulness: row.faithfulness || 0,
          answerRelevancy: row.answer_relevancy || 0,
          answerCorrectness: row.answer_correctness || 0,
          overallScore: row.overall_score || calculateOverallScore({
            contextPrecision: row.context_precision || 0,
            contextRecall: row.context_recall || 0,
            faithfulness: row.faithfulness || 0,
            answerRelevancy: row.answer_relevancy || 0,
            answerCorrectness: row.answer_correctness || 0,
            overallScore: 0,
          }),
        },
        routingIntent: metadata.routingIntent || null,
        usedStructuredSearch: metadata.usedStructuredSearch || false,
        usedSemanticSearch: metadata.usedSemanticSearch || false,
        semanticResultsCount: metadata.semanticResultsCount || 0,
        responseLatencyMs: row.processing_time_ms,
        tokenCost: null,
        status: 'completed',
        errorMessage: null,
        evaluatedAt: null,
        createdAt: new Date(row.created_at),
      };
    });
  } catch (error: any) {
    console.error('[getLowestScoringResults] Hata:', error);
    return [];
  }
}
