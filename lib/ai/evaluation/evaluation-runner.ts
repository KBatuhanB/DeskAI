/**
 * RAGAS Evaluation Runner Module
 * 
 * Bu modül RAGAS değerlendirme sürecini yönetir.
 * Mail tablosundan veri çeker, RAG sistemini çalıştırır,
 * ground truth üretir, metrikleri hesaplar ve sonuçları kaydeder.
 * 
 * DEĞERLENDIRME SÜRECİ:
 * 
 * 1. HAZIRLIK
 *    - Mail tablosundan sample seç
 *    - Orders tablosundan ilişkili siparişleri al
 *    - Evaluation run kaydı oluştur
 * 
 * 2. HER TEST CASE İÇİN:
 *    a) Ground Truth üret (AI ile)
 *    b) RAG sisteminden cevap al
 *    c) Metrikleri hesapla
 *    d) Sonucu kaydet
 * 
 * 3. ÖZET
 *    - Ortalama metrikleri hesapla
 *    - Run kaydını güncelle
 *    - İstatistikleri oluştur
 * 
 * @module lib/ai/evaluation/evaluation-runner
 */

import { supabaseAdmin } from '@/lib/db/supabase';
import {
  RawMailData,
  RagasTestCase,
  EvaluationRunConfig,
  EvaluationRunResult,
  EvaluationResult,
  EvaluationProgress,
  EvaluationProgressCallback,
  RagasMetrics,
  DEFAULT_EVALUATION_CONFIG,
  GroundTruthInput,
} from './types';
import { generateGroundTruth } from './ground-truth-generator';
import { calculateAllMetrics } from './metrics-calculator';
import { executeHybridRAGPipeline, generateHybridReply } from '../services';

// ============================================================================
// VERİ ÇEKME FONKSİYONLARI
// ============================================================================

/**
 * Mail tablosundan değerlendirme için sample çek
 * 
 * @param config - Değerlendirme konfigürasyonu
 * @returns Mail listesi
 */
export async function fetchMailSamples(
  config: EvaluationRunConfig
): Promise<RawMailData[]> {
  try {
    // Temel sorgu
    let query = supabaseAdmin
      .from('Mail')
      .select('id, customer_name, message_text, status, ai_sentiment, ai_priority, created_at');

    // Filtreleri uygula
    if (config.filters?.sentiment && config.filters.sentiment.length > 0) {
      query = query.in('ai_sentiment', config.filters.sentiment);
    }
    
    if (config.filters?.priority && config.filters.priority.length > 0) {
      query = query.in('ai_priority', config.filters.priority);
    }
    
    if (config.filters?.dateFrom) {
      query = query.gte('created_at', config.filters.dateFrom);
    }
    
    if (config.filters?.dateTo) {
      query = query.lte('created_at', config.filters.dateTo);
    }

    // Rastgele veya sıralı sampling
    if (config.randomSampling) {
      // Supabase'de random sıralama yok, tüm veriyi çekip JS'de shuffle yapıyoruz
      const { data, error } = await query.order('created_at', { ascending: false });
      
      if (error) throw error;
      if (!data) return [];
      
      // Fisher-Yates shuffle
      const shuffled = [...data];
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      
      return shuffled.slice(0, config.sampleSize) as RawMailData[];
    } else {
      // Sıralı çekme
      const { data, error } = await query
        .order('created_at', { ascending: false })
        .limit(config.sampleSize);
      
      if (error) throw error;
      return (data || []) as RawMailData[];
    }
  } catch (error: any) {
    console.error('[fetchMailSamples] Hata:', error);
    throw new Error(`Mail sample çekme hatası: ${error.message}`);
  }
}

/**
 * Bir mail için ilişkili sipariş bilgisini çek
 * Mail mesajından order ID veya tracking number extract edip orders tablosundan sorgula
 * 
 * @param mail - Mail verisi
 * @returns Sipariş durumu veya null
 */
export async function fetchRelatedOrder(
  mail: RawMailData
): Promise<GroundTruthInput['orderStatus'] | null> {
  try {
    // Mesajdan order ID pattern'i ara (ORD-XXXXX formatı)
    const orderIdMatch = mail.message_text.match(/ORD[-_]?(\d+)/i);
    const trackingMatch = mail.message_text.match(/TRK[-_]?(\d+)/i);
    
    if (!orderIdMatch && !trackingMatch) {
      return null;
    }

    // Orders tablosundan sorgula
    let query = supabaseAdmin.from('orders').select('*');
    
    if (orderIdMatch) {
      const orderId = `ORD-${orderIdMatch[1]}`;
      query = query.eq('order_id', orderId);
    } else if (trackingMatch) {
      const trackingNumber = `TRK-${trackingMatch[1]}`;
      query = query.eq('tracking_number', trackingNumber);
    }

    const { data, error } = await query.single();
    
    if (error || !data) {
      return null;
    }

    return {
      orderId: data.order_id,
      status: data.status,
      statusDescription: data.status_description || data.status,
      trackingNumber: data.tracking_number,
    };
  } catch (error) {
    // Hata durumunda sessizce null dön
    return null;
  }
}

// ============================================================================
// RAG SİSTEMİ ENTEGRASYONU
// ============================================================================

/**
 * RAG sisteminden cevap al
 * Mevcut hybrid RAG pipeline'ı kullanarak cevap üretir
 * 
 * @param question - Müşteri sorusu
 * @returns RAG cevabı ve context bilgileri
 */
export async function getRagAnswer(
  question: string
): Promise<{
  answer: string;
  contexts: string[];
  routingIntent: string;
  usedStructuredSearch: boolean;
  usedSemanticSearch: boolean;
  semanticResultsCount: number;
  latencyMs: number;
}> {
  const startTime = Date.now();
  
  try {
    // Hybrid RAG pipeline'ı çalıştır
    const { hybridContext, routingDecision } = await executeHybridRAGPipeline(question);
    
    // RAG cevabı üret (generateHybridReply parametrelerine uygun)
    const replyResult = await generateHybridReply({
      customerMessage: question,
      customerName: 'Değerlendirme Müşterisi', // Evaluation için sabit değer
      sentiment: 'neutral',
      priority: 'normal',
      ticketStatus: 'open',
    });
    
    // Context'leri topla
    const contexts: string[] = [];
    
    // Semantic search sonuçlarından context'leri al
    if (hybridContext.semanticData?.results) {
      // Her semantic sonuçtan chunk.content'i al
      for (const result of hybridContext.semanticData.results) {
        if (result.chunk?.content) {
          contexts.push(result.maskedContent || result.chunk.content);
        }
      }
    }
    
    // Combined context'i de ekle
    if (hybridContext.combinedContext) {
      contexts.push(hybridContext.combinedContext);
    }

    return {
      answer: replyResult.success && replyResult.data
        ? replyResult.data 
        : 'Cevap üretilemedi',
      contexts,
      routingIntent: routingDecision.intent,
      usedStructuredSearch: routingDecision.includeStructuredSearch,
      usedSemanticSearch: routingDecision.includeVectorSearch,
      semanticResultsCount: hybridContext.semanticData?.results?.length || 0,
      latencyMs: Date.now() - startTime,
    };
  } catch (error: any) {
    console.error('[getRagAnswer] Hata:', error);
    return {
      answer: `Hata: ${error.message}`,
      contexts: [],
      routingIntent: 'UNKNOWN',
      usedStructuredSearch: false,
      usedSemanticSearch: false,
      semanticResultsCount: 0,
      latencyMs: Date.now() - startTime,
    };
  }
}

// ============================================================================
// EVALUATION RUN YÖNETİMİ
// ============================================================================

/**
 * Yeni bir evaluation run oluştur
 * 
 * @param name - Run adı
 * @param type - Run tipi (full, quick, custom)
 * @param config - Konfigürasyon
 * @param createdBy - Oluşturan kullanıcı ID
 * @returns Run ID
 */
export async function createEvaluationRun(
  name: string,
  type: 'full' | 'quick' | 'custom',
  config: EvaluationRunConfig,
  createdBy?: string
): Promise<string> {
  try {
    // Supabase'e yeni tablolar henüz tanımlı değil, any cast kullanıyoruz
    const { data, error } = await (supabaseAdmin as any)
      .from('evaluation_runs')
      .insert({
        run_name: name,
        run_type: type,
        status: 'pending',
        config: config as any,
        total_samples: config.sampleSize,
        created_by: createdBy || null,
      })
      .select('id')
      .single();
    
    if (error) throw error;
    if (!data) throw new Error('Run oluşturulamadı');
    
    return data.id;
  } catch (error: any) {
    console.error('[createEvaluationRun] Hata:', error);
    throw new Error(`Evaluation run oluşturma hatası: ${error.message}`);
  }
}

/**
 * Evaluation run durumunu güncelle
 * 
 * @param runId - Run ID
 * @param status - Yeni durum
 * @param stats - Opsiyonel istatistikler
 */
export async function updateEvaluationRunStatus(
  runId: string,
  status: 'pending' | 'running' | 'completed' | 'failed',
  stats?: {
    completedSamples?: number;
    failedSamples?: number;
    avgMetrics?: RagasMetrics;
    totalCost?: number;
    totalLatencyMs?: number;
  }
): Promise<void> {
  try {
    const updateData: any = { status };
    
    if (status === 'running') {
      updateData.started_at = new Date().toISOString();
    }
    
    if (status === 'completed' || status === 'failed') {
      updateData.completed_at = new Date().toISOString();
    }
    
    if (stats) {
      if (stats.completedSamples !== undefined) {
        updateData.completed_samples = stats.completedSamples;
      }
      if (stats.failedSamples !== undefined) {
        updateData.failed_samples = stats.failedSamples;
      }
      if (stats.avgMetrics) {
        updateData.avg_context_precision = stats.avgMetrics.contextPrecision;
        updateData.avg_context_recall = stats.avgMetrics.contextRecall;
        updateData.avg_faithfulness = stats.avgMetrics.faithfulness;
        updateData.avg_answer_relevancy = stats.avgMetrics.answerRelevancy;
        updateData.avg_answer_correctness = stats.avgMetrics.answerCorrectness;
        updateData.overall_score = stats.avgMetrics.overallScore;
      }
      if (stats.totalCost !== undefined) {
        updateData.total_cost = stats.totalCost;
      }
      if (stats.totalLatencyMs !== undefined) {
        updateData.total_latency_ms = stats.totalLatencyMs;
        updateData.avg_latency_ms = stats.completedSamples 
          ? stats.totalLatencyMs / stats.completedSamples 
          : 0;
      }
    }

    // Supabase'e yeni tablolar henüz tanımlı değil, any cast kullanıyoruz
    const { error } = await (supabaseAdmin as any)
      .from('evaluation_runs')
      .update(updateData)
      .eq('id', runId);
    
    if (error) throw error;
  } catch (error: any) {
    console.error('[updateEvaluationRunStatus] Hata:', error);
    throw new Error(`Run durumu güncelleme hatası: ${error.message}`);
  }
}

/**
 * Evaluation sonucunu kaydet
 * 
 * @param result - Değerlendirme sonucu
 */
export async function saveEvaluationResult(
  result: Omit<EvaluationResult, 'id' | 'createdAt'>
): Promise<string> {
  try {
    // Database şemasına uygun insert - contexts JSON olarak, rag_metadata ayrı
    const { data, error } = await (supabaseAdmin as any)
      .from('evaluation_results')
      .insert({
        run_id: result.runId,
        mail_id: result.mailId,
        question: result.question,
        ground_truth: result.groundTruth || '',
        rag_answer: result.ragAnswer || '',
        retrieved_contexts: result.contexts ? JSON.stringify(result.contexts) : null,
        context_precision: result.metrics?.contextPrecision || 0,
        context_recall: result.metrics?.contextRecall || 0,
        faithfulness: result.metrics?.faithfulness || 0,
        answer_relevancy: result.metrics?.answerRelevancy || 0,
        answer_correctness: result.metrics?.answerCorrectness || 0,
        overall_score: result.metrics?.overallScore || 0,
        rag_metadata: {
          customerName: result.customerName,
          mailSentiment: result.mailSentiment,
          mailPriority: result.mailPriority,
          routingIntent: result.routingIntent,
          usedStructuredSearch: result.usedStructuredSearch,
          usedSemanticSearch: result.usedSemanticSearch,
          semanticResultsCount: result.semanticResultsCount,
        },
        processing_time_ms: result.responseLatencyMs || null,
        error_message: result.errorMessage || null,
      })
      .select('id')
      .single();
    
    if (error) throw error;
    if (!data) throw new Error('Sonuç kaydedilemedi');
    
    return data.id;
  } catch (error: any) {
    console.error('[saveEvaluationResult] Hata:', error);
    throw new Error(`Sonuç kaydetme hatası: ${error.message}`);
  }
}

// ============================================================================
// ANA EVALUATION FONKSİYONU
// ============================================================================

/**
 * Tam RAGAS değerlendirme sürecini çalıştır
 * 
 * Bu fonksiyon tüm değerlendirme adımlarını yönetir:
 * 1. Mail sample'larını çek
 * 2. Her mail için ground truth üret, RAG cevabı al, metrikleri hesapla
 * 3. Sonuçları kaydet ve özet oluştur
 * 
 * @param runName - Değerlendirme çalışması adı
 * @param config - Konfigürasyon (opsiyonel, varsayılan kullanılır)
 * @param onProgress - İlerleme callback'i
 * @param createdBy - Oluşturan kullanıcı ID
 * @returns Değerlendirme sonucu
 * 
 * @example
 * ```typescript
 * const result = await runFullEvaluation(
 *   'Haftalık RAG Değerlendirmesi',
 *   { sampleSize: 50, randomSampling: true },
 *   (progress) => console.log(`${progress.percentComplete}% tamamlandı`),
 *   'user-uuid'
 * );
 * // result.averageMetrics.overallScore = 0.78
 * ```
 */
export async function runFullEvaluation(
  runName: string,
  config: Partial<EvaluationRunConfig> = {},
  onProgress?: EvaluationProgressCallback,
  createdBy?: string
): Promise<EvaluationRunResult> {
  // Konfigürasyonu birleştir
  const fullConfig: EvaluationRunConfig = {
    ...DEFAULT_EVALUATION_CONFIG,
    ...config,
  };

  // İstatistik değişkenleri
  let completedSamples = 0;
  let failedSamples = 0;
  let totalCost = 0;
  let totalLatencyMs = 0;
  const allMetrics: RagasMetrics[] = [];
  
  let runId: string | null = null;
  
  try {
    // 1. Evaluation run oluştur
    runId = await createEvaluationRun(runName, 'full', fullConfig, createdBy);
    
    // 2. Durumu 'running' olarak güncelle
    await updateEvaluationRunStatus(runId, 'running');
    
    // 3. Mail sample'larını çek
    const mails = await fetchMailSamples(fullConfig);
    
    if (mails.length === 0) {
      await updateEvaluationRunStatus(runId, 'failed', {
        completedSamples: 0,
        failedSamples: 0,
      });
      throw new Error('Değerlendirilecek mail bulunamadı');
    }

    // 4. Her mail için değerlendirme yap
    for (let i = 0; i < mails.length; i++) {
      const mail = mails[i];
      const evaluationStartTime = Date.now();
      
      try {
        // Progress callback
        onProgress?.({
          currentIndex: i + 1,
          totalCount: mails.length,
          percentComplete: Math.round(((i + 1) / mails.length) * 100),
          currentMailId: mail.id,
          currentStatus: 'processing',
        });

        // a) İlişkili sipariş bilgisini al
        const orderStatus = await fetchRelatedOrder(mail);

        // b) Ground Truth üret
        const groundTruthResult = await generateGroundTruth({
          question: mail.message_text,
          customerName: mail.customer_name,
          sentiment: mail.ai_sentiment,
          priority: mail.ai_priority,
          orderStatus: orderStatus || undefined,
        });

        if (!groundTruthResult.success || !groundTruthResult.groundTruth) {
          throw new Error(groundTruthResult.error || 'Ground truth üretilemedi');
        }

        totalCost += groundTruthResult.cost || 0;

        // c) RAG cevabı al
        const ragResult = await getRagAnswer(mail.message_text);
        totalLatencyMs += ragResult.latencyMs;

        // d) Metrikleri hesapla
        const metricsResult = await calculateAllMetrics({
          question: mail.message_text,
          groundTruth: groundTruthResult.groundTruth,
          answer: ragResult.answer,
          contexts: ragResult.contexts,
        });

        if (!metricsResult.success || !metricsResult.metrics) {
          throw new Error(metricsResult.error || 'Metrikler hesaplanamadı');
        }

        totalCost += metricsResult.cost || 0;
        allMetrics.push(metricsResult.metrics);

        // e) Sonucu kaydet
        await saveEvaluationResult({
          runId,
          mailId: mail.id,
          question: mail.message_text,
          groundTruth: groundTruthResult.groundTruth,
          ragAnswer: ragResult.answer,
          contexts: ragResult.contexts,
          customerName: mail.customer_name,
          mailSentiment: mail.ai_sentiment,
          mailPriority: mail.ai_priority,
          metrics: metricsResult.metrics,
          routingIntent: ragResult.routingIntent as any,
          usedStructuredSearch: ragResult.usedStructuredSearch,
          usedSemanticSearch: ragResult.usedSemanticSearch,
          semanticResultsCount: ragResult.semanticResultsCount,
          responseLatencyMs: ragResult.latencyMs,
          tokenCost: (groundTruthResult.cost || 0) + (metricsResult.cost || 0),
          status: 'completed',
          errorMessage: null,
          evaluatedAt: new Date(),
        });

        completedSamples++;

        // Progress callback (completed)
        onProgress?.({
          currentIndex: i + 1,
          totalCount: mails.length,
          percentComplete: Math.round(((i + 1) / mails.length) * 100),
          currentMailId: mail.id,
          currentStatus: 'completed',
        });

      } catch (itemError: any) {
        console.error(`[runFullEvaluation] Mail #${mail.id} hatası:`, itemError);
        
        // Hatalı sonucu da kaydet
        await saveEvaluationResult({
          runId: runId!,
          mailId: mail.id,
          question: mail.message_text,
          groundTruth: null,
          ragAnswer: null,
          contexts: [],
          customerName: mail.customer_name,
          mailSentiment: mail.ai_sentiment,
          mailPriority: mail.ai_priority,
          metrics: null,
          routingIntent: null,
          usedStructuredSearch: false,
          usedSemanticSearch: false,
          semanticResultsCount: 0,
          responseLatencyMs: Date.now() - evaluationStartTime,
          tokenCost: null,
          status: 'failed',
          errorMessage: itemError.message,
          evaluatedAt: new Date(),
        });

        failedSamples++;

        // Progress callback (failed)
        onProgress?.({
          currentIndex: i + 1,
          totalCount: mails.length,
          percentComplete: Math.round(((i + 1) / mails.length) * 100),
          currentMailId: mail.id,
          currentStatus: 'failed',
          lastError: itemError.message,
        });
      }
    }

    // 5. Ortalama metrikleri hesapla
    const avgMetrics: RagasMetrics = {
      contextPrecision: 0,
      contextRecall: 0,
      faithfulness: 0,
      answerRelevancy: 0,
      answerCorrectness: 0,
      overallScore: 0,
    };

    if (allMetrics.length > 0) {
      avgMetrics.contextPrecision = allMetrics.reduce((sum, m) => sum + m.contextPrecision, 0) / allMetrics.length;
      avgMetrics.contextRecall = allMetrics.reduce((sum, m) => sum + m.contextRecall, 0) / allMetrics.length;
      avgMetrics.faithfulness = allMetrics.reduce((sum, m) => sum + m.faithfulness, 0) / allMetrics.length;
      avgMetrics.answerRelevancy = allMetrics.reduce((sum, m) => sum + m.answerRelevancy, 0) / allMetrics.length;
      avgMetrics.answerCorrectness = allMetrics.reduce((sum, m) => sum + m.answerCorrectness, 0) / allMetrics.length;
      avgMetrics.overallScore = allMetrics.reduce((sum, m) => sum + m.overallScore, 0) / allMetrics.length;
    }

    // 6. Run durumunu 'completed' olarak güncelle
    await updateEvaluationRunStatus(runId, 'completed', {
      completedSamples,
      failedSamples,
      avgMetrics,
      totalCost,
      totalLatencyMs,
    });

    // 7. Sonuç döndür
    return {
      runId,
      runName,
      runType: 'full',
      status: 'completed',
      totalSamples: mails.length,
      completedSamples,
      failedSamples,
      averageMetrics: avgMetrics,
      metricsByIntent: [], // TODO: Intent bazlı analiz eklenebilir
      totalCost,
      totalLatencyMs,
      avgLatencyMs: completedSamples > 0 ? totalLatencyMs / completedSamples : 0,
      startedAt: new Date(), // Gerçek değer DB'den alınabilir
      completedAt: new Date(),
      createdAt: new Date(),
    };

  } catch (error: any) {
    console.error('[runFullEvaluation] Kritik hata:', error);
    
    // Eğer run oluşturulduysa, hatalı olarak işaretle
    if (runId) {
      await updateEvaluationRunStatus(runId, 'failed', {
        completedSamples,
        failedSamples,
      });
    }
    
    throw error;
  }
}

// ============================================================================
// EXPORT
// ============================================================================

// NOT: Tüm fonksiyonlar zaten export function olarak tanımlandı.
// Tekrar export etmeye gerek yok.
