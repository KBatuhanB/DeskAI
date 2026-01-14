// =============================================================================
// RAGAS Evaluation Test Cases - Server Actions
// =============================================================================
// Next.js Server Actions for test case CRUD operations
// =============================================================================

'use server';

import { revalidatePath } from 'next/cache';
import { 
  getAllTestCases,
  getPresetTestCases,
  getUserTestCases,
  getTestCasesByIds,
  createTestCase,
  updateTestCase,
  deleteTestCase,
  getTestCaseStats
} from '@/lib/db/test-cases-queries';
import { 
  EvaluationTestCase, 
  CreateTestCaseInput, 
  UpdateTestCaseInput,
  TestCaseCategory 
} from '@/lib/types/test-cases';
import { supabase } from '@/lib/db/supabase';

// =============================================================================
// HELPER: Get Current User ID
// =============================================================================

async function getCurrentUserId(): Promise<string> {
  const { data: { user }, error } = await supabase.auth.getUser();
  
  if (error || !user) {
    throw new Error('Authentication required');
  }
  
  return user.id;
}

// =============================================================================
// READ ACTIONS
// =============================================================================

/**
 * Fetch all test cases (preset + user's custom)
 */
export async function fetchAllTestCases(): Promise<{
  success: boolean;
  data?: EvaluationTestCase[];
  error?: string;
}> {
  try {
    const testCases = await getAllTestCases();
    return { success: true, data: testCases };
  } catch (error) {
    console.error('[Action] fetchAllTestCases error:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to fetch test cases' 
    };
  }
}

/**
 * Fetch only preset test cases
 */
export async function fetchPresetTestCases(): Promise<{
  success: boolean;
  data?: EvaluationTestCase[];
  error?: string;
}> {
  try {
    const testCases = await getPresetTestCases();
    return { success: true, data: testCases };
  } catch (error) {
    console.error('[Action] fetchPresetTestCases error:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to fetch preset test cases' 
    };
  }
}

/**
 * Fetch current user's custom test cases
 */
export async function fetchMyTestCases(): Promise<{
  success: boolean;
  data?: EvaluationTestCase[];
  error?: string;
}> {
  try {
    const userId = await getCurrentUserId();
    const testCases = await getUserTestCases(userId);
    return { success: true, data: testCases };
  } catch (error) {
    console.error('[Action] fetchMyTestCases error:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to fetch your test cases' 
    };
  }
}

/**
 * Fetch specific test cases by IDs (for evaluation)
 */
export async function fetchTestCasesByIds(ids: string[]): Promise<{
  success: boolean;
  data?: EvaluationTestCase[];
  error?: string;
}> {
  try {
    const testCases = await getTestCasesByIds(ids);
    return { success: true, data: testCases };
  } catch (error) {
    console.error('[Action] fetchTestCasesByIds error:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to fetch test cases' 
    };
  }
}

/**
 * Fetch test case statistics
 */
export async function fetchTestCaseStats(): Promise<{
  success: boolean;
  data?: {
    total: number;
    preset: number;
    custom: number;
    by_category: Record<TestCaseCategory, number>;
  };
  error?: string;
}> {
  try {
    const stats = await getTestCaseStats();
    return { success: true, data: stats };
  } catch (error) {
    console.error('[Action] fetchTestCaseStats error:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to fetch statistics' 
    };
  }
}

// =============================================================================
// CREATE ACTIONS
// =============================================================================

/**
 * Create a new custom test case
 */
export async function createCustomTestCase(input: CreateTestCaseInput): Promise<{
  success: boolean;
  data?: EvaluationTestCase;
  error?: string;
}> {
  try {
    // Validate input
    if (!input.question?.trim()) {
      return { success: false, error: 'Question is required' };
    }
    if (!input.ground_truth?.trim()) {
      return { success: false, error: 'Ground truth is required' };
    }
    if (!input.category) {
      return { success: false, error: 'Category is required' };
    }

    const userId = await getCurrentUserId();
    const testCase = await createTestCase(input, userId);
    
    revalidatePath('/dashboard/evaluation');
    
    return { success: true, data: testCase };
  } catch (error) {
    console.error('[Action] createCustomTestCase error:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to create test case' 
    };
  }
}

// =============================================================================
// UPDATE ACTIONS
// =============================================================================

/**
 * Update an existing custom test case
 */
export async function updateCustomTestCase(input: UpdateTestCaseInput): Promise<{
  success: boolean;
  data?: EvaluationTestCase;
  error?: string;
}> {
  try {
    if (!input.id) {
      return { success: false, error: 'Test case ID is required' };
    }

    const userId = await getCurrentUserId();
    const testCase = await updateTestCase(input, userId);
    
    revalidatePath('/dashboard/evaluation');
    
    return { success: true, data: testCase };
  } catch (error) {
    console.error('[Action] updateCustomTestCase error:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to update test case' 
    };
  }
}

// =============================================================================
// DELETE ACTIONS
// =============================================================================

/**
 * Delete a custom test case
 */
export async function deleteCustomTestCase(id: string): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    if (!id) {
      return { success: false, error: 'Test case ID is required' };
    }

    const userId = await getCurrentUserId();
    await deleteTestCase(id, userId);
    
    revalidatePath('/dashboard/evaluation');
    
    return { success: true };
  } catch (error) {
    console.error('[Action] deleteCustomTestCase error:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to delete test case' 
    };
  }
}
