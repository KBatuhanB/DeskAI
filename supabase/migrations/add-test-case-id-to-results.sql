-- Migration: Add test_case_id to evaluation_results
-- Date: 2026-01-13
-- Purpose: Support test-case-based evaluation alongside mail-based evaluation

-- Step 1: Add test_case_id column (nullable)
ALTER TABLE evaluation_results 
ADD COLUMN IF NOT EXISTS test_case_id UUID REFERENCES evaluation_test_cases(id) ON DELETE SET NULL;

-- Step 2: Make mail_id nullable (it was required before)
ALTER TABLE evaluation_results 
ALTER COLUMN mail_id DROP NOT NULL;

-- Step 3: Add constraint to ensure at least one of mail_id or test_case_id is set
-- (Optional - can be added later if needed)
-- ALTER TABLE evaluation_results
-- ADD CONSTRAINT check_mail_or_test_case 
-- CHECK (mail_id IS NOT NULL OR test_case_id IS NOT NULL);

-- Step 4: Create index for test_case_id queries
CREATE INDEX IF NOT EXISTS idx_evaluation_results_test_case_id 
ON evaluation_results(test_case_id);

-- Verify the changes
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'evaluation_results' 
AND column_name IN ('mail_id', 'test_case_id');
