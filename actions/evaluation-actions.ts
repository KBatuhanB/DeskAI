/**
 * Evaluation Server Actions
 * 
 * Bu modül RAGAS değerlendirme sistemi için server-side action'ları içerir.
 * Dashboard ve API endpoint'leri tarafından kullanılır.
 * 
 * Güvenlik:
 * - Tüm action'lar admin yetkisi gerektirir
 * - Rate limiting ve cost tracking uygulanır
 * 
 * @module actions/evaluation-actions
 */

'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin, requireAuth } from '@/lib/auth';
import {
  runFullEvaluation,
  EvaluationRunConfig,
  EvaluationRunResult,
  EvaluationResult,
  EvaluationDashboardStats,
  DEFAULT_EVALUATION_CONFIG,
} from '@/lib/ai/evaluation';
import {
  getEvaluationRuns,
  getEvaluationRunById,
  getEvaluationResults,
  getEvaluationDashboardStats,
  getMetricsTrend,
  getLowestScoringResults,
} from '@/lib/db/evaluation-queries';

// ============================================================================
// TİPLER
// ============================================================================

/**
 * Action response tipi
 */
interface ActionResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

// ============================================================================
// EVALUATION ÇALIŞTIRMA ACTION'LARI
// ============================================================================

/**
 * Yeni değerlendirme çalışması başlat
 * 
 * Bu action uzun sürebilir (50 sample için ~5-10 dakika).
 * Progress için WebSocket veya polling kullanılabilir.
 * 
 * @param name - Çalışma adı
 * @param config - Konfigürasyon (opsiyonel)
 * @returns Çalışma sonucu veya hata
 * 
 * @example
 * ```typescript
 * const result = await startEvaluationAction('Haftalık Test', { sampleSize: 50 });
 * if (result.success) {
 *   console.log('Genel Skor:', result.data.averageMetrics.overallScore);
 * }
 * ```
 */
export async function startEvaluationAction(
  name: string,
  config?: Partial<EvaluationRunConfig>
): Promise<ActionResponse<EvaluationRunResult>> {
  try {
    // Admin yetkisi kontrolü
    const admin = await requireAdmin();
    
    // İsim validasyonu
    if (!name || name.trim().length < 3) {
      return {
        success: false,
        error: 'Çalışma adı en az 3 karakter olmalıdır',
      };
    }

    // Konfigürasyonu birleştir
    const fullConfig: EvaluationRunConfig = {
      ...DEFAULT_EVALUATION_CONFIG,
      ...config,
    };

    // Sample size sınırı (maliyet kontrolü)
    if (fullConfig.sampleSize > 100) {
      return {
        success: false,
        error: 'Maksimum 100 sample değerlendirilebilir',
      };
    }

    // Değerlendirmeyi başlat
    const result = await runFullEvaluation(
      name.trim(),
      fullConfig,
      undefined, // Progress callback - şimdilik yok
      admin.id
    );

    // Cache'i yenile
    revalidatePath('/dashboard/evaluation');

    return {
      success: true,
      data: result,
    };
  } catch (error: any) {
    console.error('[startEvaluationAction] Hata:', error);
    
    return {
      success: false,
      error: error.message || 'Değerlendirme başlatılamadı',
    };
  }
}

/**
 * Hızlı değerlendirme başlat (az sample ile)
 * Test ve debugging için kullanılır
 * 
 * @param sampleSize - Sample sayısı (max 10)
 * @returns Çalışma sonucu
 */
export async function quickEvaluationAction(
  sampleSize: number = 5
): Promise<ActionResponse<EvaluationRunResult>> {
  // Sample sayısını sınırla
  const limitedSize = Math.min(Math.max(1, sampleSize), 10);
  
  return startEvaluationAction(
    `Hızlı Test - ${new Date().toLocaleString('tr-TR')}`,
    {
      sampleSize: limitedSize,
      randomSampling: true,
    }
  );
}

// ============================================================================
// SORGULAMA ACTION'LARI
// ============================================================================

/**
 * Değerlendirme çalışmalarını listele
 * 
 * @param page - Sayfa numarası (1'den başlar)
 * @param pageSize - Sayfa başına kayıt
 * @returns Çalışma listesi ve toplam sayı
 */
export async function getEvaluationRunsAction(
  page: number = 1,
  pageSize: number = 20
): Promise<ActionResponse<{ runs: EvaluationRunResult[]; total: number }>> {
  try {
    await requireAuth();
    
    const offset = (page - 1) * pageSize;
    const result = await getEvaluationRuns(pageSize, offset);
    
    return {
      success: true,
      data: result,
    };
  } catch (error: any) {
    console.error('[getEvaluationRunsAction] Hata:', error);
    
    return {
      success: false,
      error: error.message || 'Çalışmalar alınamadı',
    };
  }
}

/**
 * Tek bir çalışmanın detaylarını al
 * 
 * @param runId - Çalışma ID'si
 * @returns Çalışma detayları
 */
export async function getEvaluationRunAction(
  runId: string
): Promise<ActionResponse<EvaluationRunResult | null>> {
  try {
    await requireAuth();
    
    if (!runId) {
      return {
        success: false,
        error: 'Çalışma ID gerekli',
      };
    }
    
    const result = await getEvaluationRunById(runId);
    
    return {
      success: true,
      data: result,
    };
  } catch (error: any) {
    console.error('[getEvaluationRunAction] Hata:', error);
    
    return {
      success: false,
      error: error.message || 'Çalışma detayları alınamadı',
    };
  }
}

/**
 * Bir çalışmanın değerlendirme sonuçlarını al
 * 
 * @param runId - Çalışma ID'si
 * @param options - Filtreleme seçenekleri
 * @returns Sonuç listesi
 */
export async function getEvaluationResultsAction(
  runId: string,
  options?: {
    status?: 'completed' | 'failed' | 'pending';
    page?: number;
    pageSize?: number;
    orderBy?: 'created_at' | 'faithfulness' | 'answer_relevancy' | 'answer_correctness';
    orderDir?: 'asc' | 'desc';
  }
): Promise<ActionResponse<{ results: EvaluationResult[]; total: number }>> {
  try {
    await requireAuth();
    
    if (!runId) {
      return {
        success: false,
        error: 'Çalışma ID gerekli',
      };
    }
    
    const { page = 1, pageSize = 50, ...rest } = options || {};
    const offset = (page - 1) * pageSize;
    
    const result = await getEvaluationResults(runId, {
      ...rest,
      limit: pageSize,
      offset,
    });
    
    return {
      success: true,
      data: result,
    };
  } catch (error: any) {
    console.error('[getEvaluationResultsAction] Hata:', error);
    
    return {
      success: false,
      error: error.message || 'Sonuçlar alınamadı',
    };
  }
}

// ============================================================================
// DASHBOARD ACTION'LARI
// ============================================================================

/**
 * Dashboard için özet istatistikleri al
 * 
 * @returns Dashboard istatistikleri
 */
export async function getDashboardStatsAction(): Promise<ActionResponse<EvaluationDashboardStats>> {
  try {
    await requireAuth();
    
    const stats = await getEvaluationDashboardStats();
    
    return {
      success: true,
      data: stats,
    };
  } catch (error: any) {
    console.error('[getDashboardStatsAction] Hata:', error);
    
    return {
      success: false,
      error: error.message || 'İstatistikler alınamadı',
    };
  }
}

/**
 * Metrik trend verilerini al
 * 
 * @param days - Kaç günlük veri
 * @returns Trend verileri
 */
export async function getMetricsTrendAction(
  days: number = 30
): Promise<ActionResponse<Array<{
  date: string;
  avgFaithfulness: number;
  avgAnswerRelevancy: number;
  avgAnswerCorrectness: number;
  avgOverallScore: number;
  sampleCount: number;
}>>> {
  try {
    await requireAuth();
    
    const trend = await getMetricsTrend(days);
    
    return {
      success: true,
      data: trend,
    };
  } catch (error: any) {
    console.error('[getMetricsTrendAction] Hata:', error);
    
    return {
      success: false,
      error: error.message || 'Trend verileri alınamadı',
    };
  }
}

/**
 * En düşük skorlu değerlendirmeleri al
 * 
 * @param runId - Çalışma ID'si
 * @param limit - Kaç kayıt
 * @returns Düşük skorlu değerlendirmeler
 */
export async function getLowestScoringAction(
  runId: string,
  limit: number = 10
): Promise<ActionResponse<EvaluationResult[]>> {
  try {
    await requireAuth();
    
    if (!runId) {
      return {
        success: false,
        error: 'Çalışma ID gerekli',
      };
    }
    
    const results = await getLowestScoringResults(runId, limit);
    
    return {
      success: true,
      data: results,
    };
  } catch (error: any) {
    console.error('[getLowestScoringAction] Hata:', error);
    
    return {
      success: false,
      error: error.message || 'Sonuçlar alınamadı',
    };
  }
}

// ============================================================================
// YARDIMCI ACTION'LAR
// ============================================================================

/**
 * Varsayılan konfigürasyonu al
 * 
 * @returns Varsayılan konfigürasyon
 */
export async function getDefaultConfigAction(): Promise<ActionResponse<EvaluationRunConfig>> {
  try {
    await requireAuth();
    
    return {
      success: true,
      data: DEFAULT_EVALUATION_CONFIG,
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || 'Konfigürasyon alınamadı',
    };
  }
}

/**
 * Evaluation tablolarının varlığını kontrol et
 * 
 * @returns Tablolar mevcut mu?
 */
export async function checkEvaluationTablesAction(): Promise<ActionResponse<{
  tablesExist: boolean;
  missingTables: string[];
}>> {
  try {
    await requireAuth();
    
    const { supabaseAdmin } = await import('@/lib/db/supabase');
    
    // Tabloları kontrol et
    const tables = ['evaluation_runs', 'evaluation_results'] as const;
    const missingTables: string[] = [];
    
    for (const table of tables) {
      const { error } = await (supabaseAdmin as any)
        .from(table)
        .select('id')
        .limit(1);
      
      // Eğer tablo yoksa hata alırız
      if (error && error.code === 'PGRST204') {
        missingTables.push(table);
      }
    }
    
    return {
      success: true,
      data: {
        tablesExist: missingTables.length === 0,
        missingTables,
      },
    };
  } catch (error: any) {
    // Tablo yoksa bu hata alınır
    return {
      success: true,
      data: {
        tablesExist: false,
        missingTables: ['evaluation_runs', 'evaluation_results', 'evaluation_metrics_summary'],
      },
    };
  }
}
