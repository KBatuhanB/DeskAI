// =============================================================================
// RAGAS Evaluation - Server Actions
// =============================================================================
// Server actions for running RAGAS evaluation with test cases
// =============================================================================

'use server';

import { revalidatePath } from 'next/cache';
import { supabase } from '@/lib/db/supabase';
import { 
  runTestCaseEvaluation, 
  quickEvaluateTestCase,
  TestCaseEvaluationRunResult 
} from '@/lib/ai/evaluation/test-case-runner';

// =============================================================================
// HELPER
// =============================================================================

async function getCurrentUserId(): Promise<string | null> {
  const { data: { user } } = await supabase.auth.getUser();
  return user?.id || null;
}

// =============================================================================
// EVALUATION ACTIONS
// =============================================================================

/**
 * Run RAGAS evaluation on selected test cases
 */
export async function runEvaluation(
  testCaseIds: string[],
  runName?: string
): Promise<{
  success: boolean;
  data?: TestCaseEvaluationRunResult;
  error?: string;
}> {
  try {
    if (!testCaseIds || testCaseIds.length === 0) {
      return { success: false, error: 'Please select at least one test case' };
    }

    const userId = await getCurrentUserId();
    
    const result = await runTestCaseEvaluation({
      testCaseIds,
      runName,
      createdBy: userId || undefined,
    });

    revalidatePath('/dashboard/evaluation');
    
    return { success: true, data: result };
  } catch (error) {
    console.error('[Action] runEvaluation error:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Evaluation failed' 
    };
  }
}

/**
 * Quick test a single test case (without saving to DB)
 */
export async function quickTestCase(
  question: string,
  groundTruth: string
): Promise<{
  success: boolean;
  data?: {
    generatedAnswer: string;
    metrics: {
      faithfulness: number;
      answerRelevancy: number;
      contextPrecision: number;
      contextRecall: number;
      overall: number;
    };
  };
  error?: string;
}> {
  try {
    if (!question?.trim()) {
      return { success: false, error: 'Question is required' };
    }
    if (!groundTruth?.trim()) {
      return { success: false, error: 'Ground truth is required' };
    }

    const result = await quickEvaluateTestCase(question, groundTruth);
    
    if (!result.success) {
      return { success: false, error: result.error };
    }

    return { 
      success: true, 
      data: {
        generatedAnswer: result.generatedAnswer!,
        metrics: result.metrics!,
      }
    };
  } catch (error) {
    console.error('[Action] quickTestCase error:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Quick test failed' 
    };
  }
}
