// =============================================================================
// RAGAS Test Case Evaluation Runner
// =============================================================================
// Evaluates AI responses using predefined test cases
// =============================================================================

import { EvaluationTestCase, TestCaseEvaluationResult } from '@/lib/types/test-cases';
import { getTestCasesByIds } from '@/lib/db/test-cases-queries';
import { executeHybridRAGPipeline, generateHybridReply } from '@/lib/ai/services';
import { calculateAllMetrics } from '@/lib/ai/evaluation/metrics-calculator';
import { supabaseAdmin } from '@/lib/db/supabase';
import { DEFAULT_EVALUATION_CONFIG } from '@/lib/ai/evaluation/types';

// Re-export for convenience
export type { TestCaseEvaluationResult } from '@/lib/types/test-cases';

// =============================================================================
// TYPES
// =============================================================================

export interface TestCaseEvaluationInput {
  testCaseIds: string[];
  runName?: string;
  createdBy?: string;
}

export interface TestCaseEvaluationRunResult {
  runId: string;
  runName: string;
  status: 'completed' | 'partial' | 'failed';
  
  // Summary
  totalCases: number;
  completedCases: number;
  failedCases: number;
  
  // Average Metrics
  averageScores: {
    faithfulness: number;
    answerRelevancy: number;
    answerCorrectness: number;
    contextPrecision: number;
    contextRecall: number;
    overall: number;
  };
  
  // Individual Results
  results: TestCaseEvaluationResult[];
  
  // Metadata
  processingTimeMs: number;
  startedAt: string;
  completedAt: string;
}

// =============================================================================
// HELPER: Get RAG Answer
// =============================================================================

/**
 * Generate RAG answer for a test question
 */
async function getRagAnswer(question: string): Promise<{
  answer: string;
  contexts: string[];
}> {
  // Execute hybrid RAG pipeline
  const { hybridContext, routingDecision } = await executeHybridRAGPipeline(question);
  
  // Generate reply using the context
  const replyResult = await generateHybridReply({
    customerMessage: question,
    customerName: 'Evaluation Customer',
    sentiment: 'neutral',
    priority: 'normal',
    ticketStatus: 'open',
  });
  
  // Collect contexts
  const contexts: string[] = [];
  
  // Add semantic search results
  if (hybridContext.semanticData?.results) {
    for (const result of hybridContext.semanticData.results) {
      if (result.chunk?.content) {
        contexts.push(result.maskedContent || result.chunk.content);
      }
    }
  }
  
  // Add combined context
  if (hybridContext.combinedContext) {
    contexts.push(hybridContext.combinedContext);
  }
  
  return {
    answer: replyResult.success && replyResult.data ? replyResult.data : 'Failed to generate response',
    contexts,
  };
}

// =============================================================================
// MAIN EVALUATION FUNCTION
// =============================================================================

/**
 * Run RAGAS evaluation on selected test cases
 * 
 * @param input - Test case IDs and run configuration
 * @returns Evaluation results with metrics
 */
export async function runTestCaseEvaluation(
  input: TestCaseEvaluationInput
): Promise<TestCaseEvaluationRunResult> {
  const startTime = Date.now();
  const startedAt = new Date().toISOString();
  
  console.log('[TestCaseEval] Starting evaluation for', input.testCaseIds.length, 'test cases');
  
  // Generate run ID and name
  const runId = crypto.randomUUID();
  const runName = input.runName || `Test Case Run ${new Date().toLocaleDateString('en-US')}`;
  
  // Fetch test cases
  const testCases = await getTestCasesByIds(input.testCaseIds);
  
  if (testCases.length === 0) {
    throw new Error('No test cases found for the provided IDs');
  }
  
  console.log('[TestCaseEval] Fetched', testCases.length, 'test cases');
  
  // Initialize result tracking
  const results: TestCaseEvaluationResult[] = [];
  const metrics = {
    faithfulness: [] as number[],
    answerRelevancy: [] as number[],
    answerCorrectness: [] as number[],
    contextPrecision: [] as number[],
    contextRecall: [] as number[],
    overall: [] as number[],
  };
  
  let failedCases = 0;
  
  // Create evaluation run record in database
  const { error: runError } = await supabaseAdmin
    .from('evaluation_runs')
    .insert({
      id: runId,
      run_name: runName,
      run_type: 'custom', // Using 'custom' for test case based evaluation
      status: 'running',
      total_samples: testCases.length,
      completed_samples: 0,
      failed_samples: 0,
      created_by: input.createdBy || null,
      started_at: startedAt,
    });
  
  if (runError) {
    console.error('[TestCaseEval] Failed to create run record:', runError);
  }
  
  // Process each test case
  for (const testCase of testCases) {
    const caseStartTime = Date.now();
    
    try {
      console.log(`[TestCaseEval] Processing: ${testCase.id} (${testCase.category})`);
      
      // Step 1: Generate AI response using RAG pipeline
      const ragResult = await getRagAnswer(testCase.question);
      
      const generatedAnswer = ragResult.answer;
      const retrievedContexts = ragResult.contexts;
      
      // Step 2: Calculate RAGAS metrics
      const metricsResult = await calculateAllMetrics({
        question: testCase.question,
        answer: generatedAnswer,
        groundTruth: testCase.ground_truth,
        contexts: retrievedContexts,
      });
      
      if (!metricsResult.success || !metricsResult.metrics) {
        throw new Error(metricsResult.error || 'Failed to calculate metrics');
      }
      
      const caseMetrics = metricsResult.metrics;
      
      // Step 3: Record result
      const result: TestCaseEvaluationResult = {
        test_case_id: testCase.id,
        question: testCase.question,
        ground_truth: testCase.ground_truth,
        generated_answer: generatedAnswer,
        retrieved_contexts: retrievedContexts,
        
        faithfulness: caseMetrics.faithfulness,
        answer_relevancy: caseMetrics.answerRelevancy,
        context_precision: caseMetrics.contextPrecision,
        context_recall: caseMetrics.contextRecall,
        overall_score: caseMetrics.overallScore,
        
        processing_time_ms: Date.now() - caseStartTime,
        evaluated_at: new Date().toISOString(),
      };
      
      results.push(result);
      
      // Collect metrics for averaging
      metrics.faithfulness.push(caseMetrics.faithfulness);
      metrics.answerRelevancy.push(caseMetrics.answerRelevancy);
      metrics.answerCorrectness.push(caseMetrics.answerCorrectness);
      metrics.contextPrecision.push(caseMetrics.contextPrecision);
      metrics.contextRecall.push(caseMetrics.contextRecall);
      metrics.overall.push(caseMetrics.overallScore);
      
      // Store individual result in database
      // Use test_case_id for test-case-based evaluations (mail_id is for mail-based)
      // Delete existing results for this test case (if any) to ensure fresh evaluation
      const { error: deleteError } = await supabaseAdmin
        .from('evaluation_results')
        .delete()
        .eq('test_case_id', testCase.id);
      
      if (deleteError) {
        console.warn('[TestCaseEval] Failed to delete old results:', deleteError);
      }
      
      // Insert new result
      const insertResult = await supabaseAdmin
        .from('evaluation_results')
        .insert({
          run_id: runId,
          test_case_id: testCase.id,
          mail_id: null, // Not used for test-case evaluation
          question: testCase.question,
          rag_answer: generatedAnswer,
          ground_truth: testCase.ground_truth,
          retrieved_contexts: retrievedContexts as any,
          faithfulness: caseMetrics.faithfulness,
          answer_relevancy: caseMetrics.answerRelevancy,
          context_precision: caseMetrics.contextPrecision,
          context_recall: caseMetrics.contextRecall,
          answer_correctness: caseMetrics.answerCorrectness,
          overall_score: caseMetrics.overallScore,
          processing_time_ms: Date.now() - caseStartTime,
          rag_metadata: { source: 'test_case' },
        });
      
      if (insertResult.error) {
        console.error('[TestCaseEval] Failed to save result:', insertResult.error);
      } else {
        console.log('[TestCaseEval] Result saved successfully for test case:', testCase.id);
      }
      
      // Update run progress
      await supabaseAdmin
        .from('evaluation_runs')
        .update({
          completed_samples: results.length,
          failed_samples: failedCases,
        })
        .eq('id', runId);
      
      console.log(`[TestCaseEval] Completed: ${testCase.id} - Overall: ${(caseMetrics.overallScore * 100).toFixed(1)}%`);
      
    } catch (error) {
      console.error(`[TestCaseEval] Failed: ${testCase.id}`, error);
      failedCases++;
      
      // Record failed result with zero scores
      results.push({
        test_case_id: testCase.id,
        question: testCase.question,
        ground_truth: testCase.ground_truth,
        generated_answer: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        retrieved_contexts: [],
        
        faithfulness: 0,
        answer_relevancy: 0,
        context_precision: 0,
        context_recall: 0,
        overall_score: 0,
        
        processing_time_ms: Date.now() - caseStartTime,
        evaluated_at: new Date().toISOString(),
      });
    }
  }
  
  // Calculate averages
  const average = (arr: number[]) => arr.length > 0 ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
  
  const averageScores = {
    faithfulness: average(metrics.faithfulness),
    answerRelevancy: average(metrics.answerRelevancy),
    answerCorrectness: average(metrics.answerCorrectness),
    contextPrecision: average(metrics.contextPrecision),
    contextRecall: average(metrics.contextRecall),
    overall: average(metrics.overall),
  };
  
  const completedAt = new Date().toISOString();
  const processingTimeMs = Date.now() - startTime;
  
  // Determine final status
  const status: 'completed' | 'partial' | 'failed' = 
    failedCases === 0 ? 'completed' :
    failedCases < testCases.length ? 'partial' : 'failed';
  
  // Update final run record
  await supabaseAdmin
    .from('evaluation_runs')
    .update({
      status: status === 'failed' ? 'failed' : 'completed',
      completed_samples: testCases.length - failedCases,
      failed_samples: failedCases,
      completed_at: completedAt,
      processing_time_ms: processingTimeMs,
      avg_faithfulness: averageScores.faithfulness,
      avg_answer_relevancy: averageScores.answerRelevancy,
      avg_context_precision: averageScores.contextPrecision,
      avg_context_recall: averageScores.contextRecall,
      avg_overall_score: averageScores.overall,
    })
    .eq('id', runId);
  
  console.log('[TestCaseEval] Evaluation complete:', {
    total: testCases.length,
    completed: testCases.length - failedCases,
    failed: failedCases,
    overallAvg: (averageScores.overall * 100).toFixed(1) + '%',
    processingTime: (processingTimeMs / 1000).toFixed(1) + 's',
  });
  
  return {
    runId,
    runName,
    status,
    totalCases: testCases.length,
    completedCases: testCases.length - failedCases,
    failedCases,
    averageScores,
    results,
    processingTimeMs,
    startedAt,
    completedAt,
  };
}

// =============================================================================
// HELPER: Quick Single Test
// =============================================================================

/**
 * Run quick evaluation on a single test case (without storing to DB)
 * Useful for testing new test cases before saving
 */
export async function quickEvaluateTestCase(
  question: string,
  groundTruth: string
): Promise<{
  success: boolean;
  generatedAnswer?: string;
  metrics?: {
    faithfulness: number;
    answerRelevancy: number;
    contextPrecision: number;
    contextRecall: number;
    overall: number;
  };
  error?: string;
}> {
  try {
    // Generate response using helper function
    const ragResult = await getRagAnswer(question);
    
    if (!ragResult.answer) {
      return { success: false, error: 'Failed to generate response' };
    }
    
    // Calculate metrics
    const metricsResult = await calculateAllMetrics({
      question,
      answer: ragResult.answer,
      groundTruth,
      contexts: ragResult.contexts,
    });
    
    if (!metricsResult.success || !metricsResult.metrics) {
      return { success: false, error: metricsResult.error || 'Failed to calculate metrics' };
    }
    
    return {
      success: true,
      generatedAnswer: ragResult.answer,
      metrics: {
        faithfulness: metricsResult.metrics.faithfulness,
        answerRelevancy: metricsResult.metrics.answerRelevancy,
        contextPrecision: metricsResult.metrics.contextPrecision,
        contextRecall: metricsResult.metrics.contextRecall,
        overall: metricsResult.metrics.overallScore,
      },
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}
