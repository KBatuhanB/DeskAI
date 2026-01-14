// =============================================================================
// RAGAS Evaluation Test Cases - Database Queries
// =============================================================================
// Server-side database operations for test cases
// =============================================================================

import { supabaseAdmin } from '@/lib/db/supabase';
import { 
  EvaluationTestCase, 
  CreateTestCaseInput, 
  UpdateTestCaseInput,
  TestCaseCategory 
} from '@/lib/types/test-cases';

// =============================================================================
// READ OPERATIONS
// =============================================================================

/**
 * Fetch all test cases (preset + custom)
 */
export async function getAllTestCases(): Promise<EvaluationTestCase[]> {
  const { data, error } = await supabaseAdmin
    .from('evaluation_test_cases')
    .select('*')
    .order('is_preset', { ascending: false }) // Presets first
    .order('category', { ascending: true })
    .order('created_at', { ascending: true });

  if (error) {
    console.error('[DB] Failed to fetch test cases:', error);
    throw new Error(`Failed to fetch test cases: ${error.message}`);
  }

  return data || [];
}

/**
 * Fetch only preset test cases
 */
export async function getPresetTestCases(): Promise<EvaluationTestCase[]> {
  const { data, error } = await supabaseAdmin
    .from('evaluation_test_cases')
    .select('*')
    .eq('is_preset', true)
    .order('category', { ascending: true })
    .order('created_at', { ascending: true });

  if (error) {
    console.error('[DB] Failed to fetch preset test cases:', error);
    throw new Error(`Failed to fetch preset test cases: ${error.message}`);
  }

  return data || [];
}

/**
 * Fetch custom test cases for a specific user
 */
export async function getUserTestCases(userId: string): Promise<EvaluationTestCase[]> {
  const { data, error } = await supabaseAdmin
    .from('evaluation_test_cases')
    .select('*')
    .eq('created_by', userId)
    .eq('is_preset', false)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('[DB] Failed to fetch user test cases:', error);
    throw new Error(`Failed to fetch user test cases: ${error.message}`);
  }

  return data || [];
}

/**
 * Fetch test cases by category
 */
export async function getTestCasesByCategory(category: TestCaseCategory): Promise<EvaluationTestCase[]> {
  const { data, error } = await supabaseAdmin
    .from('evaluation_test_cases')
    .select('*')
    .eq('category', category)
    .order('is_preset', { ascending: false })
    .order('created_at', { ascending: true });

  if (error) {
    console.error('[DB] Failed to fetch test cases by category:', error);
    throw new Error(`Failed to fetch test cases by category: ${error.message}`);
  }

  return data || [];
}

/**
 * Fetch specific test cases by IDs
 */
export async function getTestCasesByIds(ids: string[]): Promise<EvaluationTestCase[]> {
  if (ids.length === 0) return [];

  const { data, error } = await supabaseAdmin
    .from('evaluation_test_cases')
    .select('*')
    .in('id', ids);

  if (error) {
    console.error('[DB] Failed to fetch test cases by IDs:', error);
    throw new Error(`Failed to fetch test cases by IDs: ${error.message}`);
  }

  return data || [];
}

/**
 * Fetch a single test case by ID
 */
export async function getTestCaseById(id: string): Promise<EvaluationTestCase | null> {
  const { data, error } = await supabaseAdmin
    .from('evaluation_test_cases')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      return null; // Not found
    }
    console.error('[DB] Failed to fetch test case:', error);
    throw new Error(`Failed to fetch test case: ${error.message}`);
  }

  return data;
}

// =============================================================================
// CREATE OPERATIONS
// =============================================================================

/**
 * Create a new custom test case
 */
export async function createTestCase(
  input: CreateTestCaseInput,
  userId: string
): Promise<EvaluationTestCase> {
  const { data, error } = await supabaseAdmin
    .from('evaluation_test_cases')
    .insert({
      question: input.question,
      ground_truth: input.ground_truth,
      category: input.category,
      order_id: input.order_id || null,
      description: input.description || null,
      tags: input.tags || [],
      is_preset: false,
      created_by: userId
    })
    .select()
    .single();

  if (error) {
    console.error('[DB] Failed to create test case:', error);
    throw new Error(`Failed to create test case: ${error.message}`);
  }

  return data;
}

// =============================================================================
// UPDATE OPERATIONS
// =============================================================================

/**
 * Update an existing custom test case (user must own it)
 */
export async function updateTestCase(
  input: UpdateTestCaseInput,
  userId: string
): Promise<EvaluationTestCase> {
  // First verify ownership and that it's not a preset
  const existing = await getTestCaseById(input.id);
  
  if (!existing) {
    throw new Error('Test case not found');
  }
  
  if (existing.is_preset) {
    throw new Error('Cannot modify preset test cases');
  }
  
  if (existing.created_by !== userId) {
    throw new Error('You can only modify your own test cases');
  }

  // Build update object with only provided fields
  const updateData: Partial<EvaluationTestCase> = {};
  if (input.question !== undefined) updateData.question = input.question;
  if (input.ground_truth !== undefined) updateData.ground_truth = input.ground_truth;
  if (input.category !== undefined) updateData.category = input.category;
  if (input.order_id !== undefined) updateData.order_id = input.order_id;
  if (input.description !== undefined) updateData.description = input.description;
  if (input.tags !== undefined) updateData.tags = input.tags;

  const { data, error } = await supabaseAdmin
    .from('evaluation_test_cases')
    .update(updateData)
    .eq('id', input.id)
    .eq('created_by', userId) // Double-check ownership
    .eq('is_preset', false)   // Double-check not preset
    .select()
    .single();

  if (error) {
    console.error('[DB] Failed to update test case:', error);
    throw new Error(`Failed to update test case: ${error.message}`);
  }

  return data;
}

// =============================================================================
// DELETE OPERATIONS
// =============================================================================

/**
 * Delete a custom test case (user must own it)
 */
export async function deleteTestCase(id: string, userId: string): Promise<void> {
  // First verify ownership and that it's not a preset
  const existing = await getTestCaseById(id);
  
  if (!existing) {
    throw new Error('Test case not found');
  }
  
  if (existing.is_preset) {
    throw new Error('Cannot delete preset test cases');
  }
  
  if (existing.created_by !== userId) {
    throw new Error('You can only delete your own test cases');
  }

  const { error } = await supabaseAdmin
    .from('evaluation_test_cases')
    .delete()
    .eq('id', id)
    .eq('created_by', userId) // Double-check ownership
    .eq('is_preset', false);  // Double-check not preset

  if (error) {
    console.error('[DB] Failed to delete test case:', error);
    throw new Error(`Failed to delete test case: ${error.message}`);
  }
}

// =============================================================================
// STATISTICS
// =============================================================================

/**
 * Get test case statistics
 */
export async function getTestCaseStats(): Promise<{
  total: number;
  preset: number;
  custom: number;
  by_category: Record<TestCaseCategory, number>;
}> {
  const { data, error } = await supabaseAdmin
    .from('evaluation_test_cases')
    .select('is_preset, category');

  if (error) {
    console.error('[DB] Failed to get test case stats:', error);
    throw new Error(`Failed to get test case stats: ${error.message}`);
  }

  const stats = {
    total: data?.length || 0,
    preset: 0,
    custom: 0,
    by_category: {
      order_tracking: 0,
      policy: 0,
      combined: 0,
      general: 0,
      edge_case: 0
    } as Record<TestCaseCategory, number>
  };

  data?.forEach(item => {
    if (item.is_preset) {
      stats.preset++;
    } else {
      stats.custom++;
    }
    
    const category = item.category as TestCaseCategory;
    if (category in stats.by_category) {
      stats.by_category[category]++;
    }
  });

  return stats;
}
