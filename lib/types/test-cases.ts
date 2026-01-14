// =============================================================================
// RAGAS Evaluation Test Cases - Type Definitions
// =============================================================================
// Types for preset and custom test cases used in RAGAS evaluation
// =============================================================================

/**
 * Test case category types
 */
export type TestCaseCategory = 
  | 'order_tracking'  // Questions about order status, tracking
  | 'policy'          // Questions about policies, procedures
  | 'combined'        // Both order-specific and policy questions
  | 'general'         // General inquiries, no specific order/policy
  | 'edge_case';      // Special scenarios, emotional, urgent

/**
 * Test case as stored in database
 */
export interface EvaluationTestCase {
  id: string;
  question: string;
  ground_truth: string;
  category: TestCaseCategory;
  order_id: string | null;
  is_preset: boolean;
  created_by: string | null;
  description: string | null;
  tags: string[];
  created_at: string;
  updated_at: string;
}

/**
 * Test case for display in UI with additional metadata
 */
export interface TestCaseWithMetadata extends EvaluationTestCase {
  is_selected: boolean;
  owner_name?: string;
}

/**
 * Input for creating a new custom test case
 */
export interface CreateTestCaseInput {
  question: string;
  ground_truth: string;
  category: TestCaseCategory;
  order_id?: string | null;
  description?: string | null;
  tags?: string[];
}

/**
 * Input for updating an existing custom test case
 */
export interface UpdateTestCaseInput {
  id: string;
  question?: string;
  ground_truth?: string;
  category?: TestCaseCategory;
  order_id?: string | null;
  description?: string | null;
  tags?: string[];
}

/**
 * Result of running evaluation on a single test case
 */
export interface TestCaseEvaluationResult {
  test_case_id: string;
  question: string;
  ground_truth: string;
  generated_answer: string;
  retrieved_contexts: string[];
  
  // RAGAS Metrics
  faithfulness: number;
  answer_relevancy: number;
  context_precision: number;
  context_recall: number;
  overall_score: number;
  
  // Metadata
  processing_time_ms: number;
  evaluated_at: string;
}

/**
 * Summary of an evaluation run
 */
export interface EvaluationRunSummary {
  id: string;
  run_name: string;
  total_cases: number;
  completed_cases: number;
  average_scores: {
    faithfulness: number;
    answer_relevancy: number;
    context_precision: number;
    context_recall: number;
    overall: number;
  };
  started_at: string;
  completed_at: string | null;
  status: 'pending' | 'running' | 'completed' | 'failed';
}

/**
 * Category metadata for UI display
 */
export const TEST_CASE_CATEGORIES: Record<TestCaseCategory, { label: string; description: string; color: string }> = {
  order_tracking: {
    label: 'Order Tracking',
    description: 'Questions about order status, tracking numbers, delivery',
    color: 'blue'
  },
  policy: {
    label: 'Policy',
    description: 'Questions about return policy, shipping rates, coverage',
    color: 'purple'
  },
  combined: {
    label: 'Combined',
    description: 'Order-specific questions with policy implications',
    color: 'green'
  },
  general: {
    label: 'General',
    description: 'General inquiries, onboarding, feedback',
    color: 'gray'
  },
  edge_case: {
    label: 'Edge Case',
    description: 'Special scenarios, urgent requests, emotional situations',
    color: 'orange'
  }
};

/**
 * Helper function to get category color class
 */
export function getCategoryColorClass(category: TestCaseCategory): string {
  const colors: Record<TestCaseCategory, string> = {
    order_tracking: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
    policy: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
    combined: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
    general: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200',
    edge_case: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200'
  };
  return colors[category] || colors.general;
}
