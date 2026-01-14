/**
 * Evaluation Results Actions
 * 
 * Server actions for fetching evaluation results from database.
 * Used to restore test results after page refresh.
 * 
 * NOT: supabaseAdmin kullanıyoruz çünkü RLS politikaları 
 * normal supabase client'ı engelliyor.
 */

'use server';

import { supabaseAdmin } from '@/lib/db/supabase';

// =============================================================================
// TYPES
// =============================================================================

export interface EvaluationRunWithResults {
  id: string;
  run_name: string;
  run_type: string;
  status: string;
  total_samples: number;
  completed_samples: number;
  failed_samples: number;
  avg_overall_score: number | null;
  avg_faithfulness: number | null;
  avg_answer_relevancy: number | null;
  avg_context_precision: number | null;
  avg_context_recall: number | null;
  processing_time_ms: number | null;
  started_at: string;
  completed_at: string | null;
  created_by: string | null;
  results: EvaluationResultRow[];
}

export interface EvaluationResultRow {
  id: string;
  run_id: string;
  mail_id: string; // Test case ID olarak kullanılıyor
  question: string;
  rag_answer: string;
  ground_truth: string;
  retrieved_contexts: string[] | null;
  faithfulness: number;
  answer_relevancy: number;
  context_precision: number;
  context_recall: number;
  answer_correctness: number;
  overall_score: number;
  processing_time_ms: number;
  created_at: string;
}

// =============================================================================
// ACTIONS
// =============================================================================

/**
 * Get latest evaluation run with results
 * Kullanıcının en son çalıştırdığı evaluation'ı getirir
 */
export async function getLatestEvaluationRun(): Promise<{
  success: boolean;
  data?: EvaluationRunWithResults;
  error?: string;
}> {
  try {
    console.log('[getLatestEvaluationRun] Starting query...');
    
    // En son custom run'ı çek (test case tabanlı)
    const { data: run, error: runError } = await supabaseAdmin
      .from('evaluation_runs')
      .select('*')
      .eq('run_type', 'custom')
      .order('started_at', { ascending: false })
      .limit(1)
      .single();
    
    console.log('[getLatestEvaluationRun] Run query result:', { run, error: runError });
    
    if (runError) {
      // Hiç run yoksa hata değil, boş dön
      if (runError.code === 'PGRST116') {
        console.log('[getLatestEvaluationRun] No runs found (PGRST116)');
        return { success: true, data: undefined };
      }
      console.error('[getLatestEvaluationRun] Run query error:', runError);
      throw runError;
    }
    
    if (!run) {
      console.log('[getLatestEvaluationRun] No run found (null)');
      return { success: true, data: undefined };
    }
    
    console.log('[getLatestEvaluationRun] Found run:', run.id);
    
    // Bu run'a ait tüm sonuçları çek
    const { data: results, error: resultsError } = await supabaseAdmin
      .from('evaluation_results')
      .select('*')
      .eq('run_id', run.id)
      .order('created_at', { ascending: true });
    
    console.log('[getLatestEvaluationRun] Results query:', { count: results?.length, error: resultsError });
    
    if (resultsError) {
      console.error('[getLatestEvaluationRun] Results query error:', resultsError);
      throw resultsError;
    }
    
    // Sonuçları map'le - test_case_id veya mail_id kullan
    const mappedResults: EvaluationResultRow[] = (results || []).map((r: any) => ({
      ...r,
      // test_case_id varsa onu kullan, yoksa mail_id'ye fallback yap
      test_case_id: r.test_case_id || r.mail_id || null,
      retrieved_contexts: Array.isArray(r.retrieved_contexts) 
        ? r.retrieved_contexts 
        : [],
    }));
    
    return {
      success: true,
      data: {
        ...run,
        results: mappedResults,
      } as EvaluationRunWithResults,
    };
  } catch (error) {
    console.error('[EvaluationResults] Failed to fetch latest run:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch evaluation results',
    };
  }
}

/**
 * Get specific evaluation run by ID
 */
export async function getEvaluationRunById(runId: string): Promise<{
  success: boolean;
  data?: EvaluationRunWithResults;
  error?: string;
}> {
  try {
    const { data: run, error: runError } = await supabaseAdmin
      .from('evaluation_runs')
      .select('*')
      .eq('id', runId)
      .single();
    
    if (runError) throw runError;
    if (!run) throw new Error('Run not found');
    
    const { data: results, error: resultsError } = await supabaseAdmin
      .from('evaluation_results')
      .select('*')
      .eq('run_id', runId)
      .order('created_at', { ascending: true });
    
    if (resultsError) throw resultsError;
    
    // Sonuçları map'le
    const mappedResults: EvaluationResultRow[] = (results || []).map((r: any) => ({
      ...r,
      retrieved_contexts: Array.isArray(r.retrieved_contexts) 
        ? r.retrieved_contexts 
        : [],
    }));
    
    return {
      success: true,
      data: {
        ...run,
        results: mappedResults,
      } as EvaluationRunWithResults,
    };
  } catch (error) {
    console.error('[EvaluationResults] Failed to fetch run:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch evaluation run',
    };
  }
}

/**
 * Get all evaluation runs (for history)
 */
export async function getAllEvaluationRuns(): Promise<{
  success: boolean;
  data?: Array<Omit<EvaluationRunWithResults, 'results'>>;
  error?: string;
}> {
  try {
    const { data: runs, error } = await supabaseAdmin
      .from('evaluation_runs')
      .select('*')
      .eq('run_type', 'custom')
      .order('started_at', { ascending: false })
      .limit(50);
    
    if (error) throw error;
    
    return {
      success: true,
      data: (runs || []) as any,
    };
  } catch (error) {
    console.error('[EvaluationResults] Failed to fetch runs:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch evaluation runs',
    };
  }
}

/**
 * Her test case için en son evaluation sonucunu getir
 * Question bazında eşleştirme yapar (daha güvenilir)
 * Bu fonksiyon sayfa yüklendiğinde çağrılır ve tüm mevcut sonuçları yükler
 */
export async function getAllTestCaseResults(): Promise<{
  success: boolean;
  data?: Map<string, EvaluationResultRow>;
  resultsByQuestion?: Map<string, EvaluationResultRow>;
  error?: string;
}> {
  try {
    console.log('[getAllTestCaseResults] Fetching all results...');
    
    // Tüm sonuçları çek (en yeniden en eskiye)
    const { data: allResults, error: resultsError } = await supabaseAdmin
      .from('evaluation_results')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (resultsError) {
      console.error('[getAllTestCaseResults] Query error:', resultsError);
      throw resultsError;
    }
    
    console.log('[getAllTestCaseResults] Found', allResults?.length || 0, 'total results');
    
    // Question bazında en son sonuçları bul (aynı question için birden fazla sonuç olabilir)
    // En yeni sonucu kullan
    const resultsByQuestion = new Map<string, EvaluationResultRow>();
    const resultsById = new Map<string, EvaluationResultRow>();
    
    (allResults || []).forEach((r: any) => {
      const result: EvaluationResultRow = {
        ...r,
        test_case_id: r.test_case_id || r.mail_id || null,
        retrieved_contexts: Array.isArray(r.retrieved_contexts) ? r.retrieved_contexts : [],
      };
      
      // Question bazında eşleştir - sadece ilk (en yeni) sonucu al
      const questionKey = r.question?.trim().toLowerCase();
      if (questionKey && !resultsByQuestion.has(questionKey)) {
        resultsByQuestion.set(questionKey, result);
      }
      
      // test_case_id bazında da sakla (eğer varsa)
      if (r.test_case_id && !resultsById.has(r.test_case_id)) {
        resultsById.set(r.test_case_id, result);
      }
    });
    
    console.log('[getAllTestCaseResults] Mapped', resultsByQuestion.size, 'unique questions');
    console.log('[getAllTestCaseResults] Mapped', resultsById.size, 'by test_case_id');
    
    return {
      success: true,
      data: resultsById,
      resultsByQuestion: resultsByQuestion,
    };
  } catch (error) {
    console.error('[getAllTestCaseResults] Failed:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch test case results',
    };
  }
}
