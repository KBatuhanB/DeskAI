# Test Case Based Evaluation System

**Status:** ✅ Active (as of January 2026)  
**Previous System:** [Mail-based evaluation](./mail-based-deprecated.md) (deprecated)

## Overview

The Test Case Based Evaluation System is the **active** RAGAS evaluation approach for desk-ai. This system uses predefined and custom test cases instead of relying on test emails, providing consistent and reliable evaluation results.

### Why We Switched

The previous mail-based system had critical limitations:
- ❌ Test emails often contained invalid order IDs
- ❌ Inconsistent ground truth generation
- ❌ Difficult to reproduce results
- ❌ No control over test coverage

The new test case system solves these issues:
- ✅ 15 preset test cases covering all scenarios
- ✅ Real order IDs from production database
- ✅ Consistent and repeatable results
- ✅ Comprehensive test coverage
- ✅ User-defined custom test cases

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│              TEST CASE BASED EVALUATION FLOW                        │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  ┌──────────────────────────────────────────────────────┐          │
│  │              TEST CASE DATABASE                      │          │
│  │  ┌────────────────┐        ┌────────────────┐        │          │
│  │  │ 15 Preset      │        │ User Custom    │        │          │
│  │  │ Cases          │        │ Cases          │        │          │
│  │  │ (Read-Only)    │        │ (CRUD)         │        │          │
│  │  └────────────────┘        └────────────────┘        │          │
│  └──────────────────────────────────────────────────────┘          │
│          │                              │                           │
│          └──────────────┬───────────────┘                           │
│                         ▼                                           │
│           ┌────────────────────────────┐                            │
│           │   Checkbox Selection UI    │                            │
│           └────────────────────────────┘                            │
│                         │                                           │
│                         ▼                                           │
│           ┌────────────────────────────┐                            │
│           │   Run Evaluation           │                            │
│           │   (Selected Cases)         │                            │
│           └────────────────────────────┘                            │
│                         │                                           │
│          ┌──────────────┴──────────────┐                            │
│          ▼                              ▼                           │
│  ┌──────────────┐              ┌──────────────┐                    │
│  │   Generate   │              │   Check DB   │                    │
│  │   RAG Answer │              │   Cache      │                    │
│  │  (If Needed) │              │              │                    │
│  └──────────────┘              └──────────────┘                    │
│          │                              │                           │
│          └──────────────┬───────────────┘                           │
│                         ▼                                           │
│           ┌────────────────────────────┐                            │
│           │   Calculate RAGAS Metrics  │                            │
│           │   - Faithfulness           │                            │
│           │   - Answer Relevancy       │                            │
│           │   - Context Precision      │                            │
│           │   - Context Recall         │                            │
│           │   - Answer Correctness     │                            │
│           └────────────────────────────┘                            │
│                         │                                           │
│                         ▼                                           │
│           ┌────────────────────────────┐                            │
│           │   Save to Database         │                            │
│           │   evaluation_results       │                            │
│           └────────────────────────────┘                            │
│                         │                                           │
│                         ▼                                           │
│           ┌────────────────────────────┐                            │
│           │   Display Results          │                            │
│           │   (Persistent on Reload)   │                            │
│           └────────────────────────────┘                            │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Database Schema

### evaluation_test_cases

Stores both preset and custom test cases.

```sql
CREATE TABLE evaluation_test_cases (
  id UUID PRIMARY KEY,
  question TEXT NOT NULL,              -- Customer question
  ground_truth TEXT NOT NULL,          -- Expected ideal answer
  category TEXT NOT NULL,              -- Test case category
  order_id TEXT,                       -- Referenced order (if applicable)
  is_preset BOOLEAN DEFAULT FALSE,     -- System preset (read-only)
  created_by UUID REFERENCES users(id),
  description TEXT,
  tags TEXT[],
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Categories:**
- `order_tracking` - Order status inquiries
- `policy` - Policy and procedure questions
- `combined` - Order + policy questions
- `general` - General inquiries
- `edge_case` - Special/challenging scenarios

### evaluation_runs

Tracks each evaluation execution.

```sql
CREATE TABLE evaluation_runs (
  id UUID PRIMARY KEY,
  run_name TEXT NOT NULL,
  run_type TEXT NOT NULL,              -- 'custom' for test case runs
  status TEXT NOT NULL,                -- running, completed, failed
  total_samples INTEGER,
  completed_samples INTEGER,
  failed_samples INTEGER,
  avg_faithfulness FLOAT,
  avg_answer_relevancy FLOAT,
  avg_context_precision FLOAT,
  avg_context_recall FLOAT,
  avg_overall_score FLOAT,
  processing_time_ms INTEGER,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_by UUID REFERENCES users(id)
);
```

### evaluation_results

Stores individual test case results.

```sql
CREATE TABLE evaluation_results (
  id UUID PRIMARY KEY,
  run_id UUID REFERENCES evaluation_runs(id),
  mail_id TEXT,                        -- Test case ID
  question TEXT,
  rag_answer TEXT,                     -- Generated answer
  ground_truth TEXT,
  retrieved_contexts TEXT[],
  faithfulness FLOAT,
  answer_relevancy FLOAT,
  context_precision FLOAT,
  context_recall FLOAT,
  answer_correctness FLOAT,
  overall_score FLOAT,
  processing_time_ms INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

---

## Performance Optimization

### Result Caching

**Problem:** Repeatedly testing the same cases would waste OpenAI API calls.

**Solution:** Results are stored in `evaluation_results` table:

1. When a test case is evaluated, the RAG answer and all metrics are saved to DB
2. On page reload, previous results are automatically restored from DB
3. Users can re-run tests only when needed (e.g., after RAG model changes)

**Benefits:**
- ✅ No unnecessary API calls
- ✅ Fast page loads
- ✅ Persistent results across sessions
- ✅ Historical tracking of performance

### Code Implementation

```typescript
// app/actions/evaluation-results-actions.ts
export async function getLatestEvaluationRun() {
  // Fetch most recent custom evaluation run
  const { data: run } = await supabase
    .from('evaluation_runs')
    .select('*')
    .eq('run_type', 'custom')
    .order('started_at', { ascending: false })
    .limit(1)
    .single();
  
  // Fetch all results for this run
  const { data: results } = await supabase
    .from('evaluation_results')
    .select('*')
    .eq('run_id', run.id);
  
  return { run, results };
}
```

---

## Features

### 1. Preset Test Cases (15 cases)

Read-only system test cases covering comprehensive scenarios:

**Order Tracking (3 cases):**
- Delayed order (angry customer)
- Lost order (investigation)
- In-transit order (neutral)

**Policy Questions (3 cases):**
- Return policy inquiry
- International shipping rates
- Delivery coverage zones

**Combined (3 cases):**
- Delayed order with refund options
- Delivered but not received (claims)
- Address change request

**General (3 cases):**
- New customer onboarding
- Contact information
- Positive feedback

**Edge Cases (3 cases):**
- Already cancelled order
- Urgent emotional complaint
- Business/corporate inquiry

### 2. Custom Test Cases

Users can:
- ✅ Create new test cases
- ✅ Edit their own cases
- ✅ Delete their own cases
- ❌ Cannot modify preset cases

### 3. Selective Evaluation

- Checkbox selection for each test case
- "Select All / Deselect All" functionality
- Run evaluation only on selected cases
- Real-time progress tracking

### 4. Results Display

- Detailed metrics for each test case
- Color-coded scores (green/blue/yellow/red)
- Collapsible details (question, ground truth, answer)
- Overall run summary with averages

---

## Access Control

### Admin Only

The evaluation system is restricted to admin users only:

```typescript
// Admin kontrolü - sayfa seviyesinde
useEffect(() => {
  if (!isAdmin && currentUser) {
    router.push('/dashboard');
  }
}, [isAdmin, currentUser, router]);
```

**Security Layers:**
1. **UI Layer:** Evaluation menu item hidden for non-admins
2. **Route Layer:** Non-admins redirected to dashboard
3. **Data Layer:** Only admins can load test cases
4. **Database Layer:** RLS policies enforce permissions

---

## Usage Example

### Basic Workflow

1. **Navigate to Evaluation Page**
   - Admin users see "Evaluation" in sidebar
   - Click to open evaluation dashboard

2. **Review Test Cases**
   - 15 preset cases are displayed
   - Filter by category, type, or search
   - View details (question, ground truth)

3. **Select Cases to Test**
   - Check boxes next to cases
   - Or use "Select All"
   - See selection count in stats

4. **Run Evaluation**
   - Click "Run Evaluation" button
   - Progress shown in real-time
   - Processing time tracked

5. **Review Results**
   - Metrics displayed for each case
   - Overall averages shown
   - Results persist on reload

### Creating Custom Test Cases

```typescript
// Example: Create a new test case
const newCase: CreateTestCaseInput = {
  question: "What is the status of my bulk order?",
  ground_truth: "Dear Customer, I'll check your bulk order...",
  category: "order_tracking",
  order_id: "ORD-BULK-001",
  description: "Bulk order status inquiry",
  tags: ["bulk", "business"]
};

await createCustomTestCase(newCase);
```

---

## API Reference

### Server Actions

```typescript
// Test Case Management
fetchAllTestCases()        // Get all test cases
createCustomTestCase()     // Create new case
updateCustomTestCase()     // Edit existing case
deleteCustomTestCase()     // Delete case

// Evaluation Execution
runEvaluation()           // Run full evaluation
quickTestCase()           // Quick test without saving

// Results Retrieval
getLatestEvaluationRun()  // Get last run results
getEvaluationRunById()    // Get specific run
getAllEvaluationRuns()    // Get run history
```

### Test Case Types

```typescript
interface EvaluationTestCase {
  id: string;
  question: string;
  ground_truth: string;
  category: TestCaseCategory;
  order_id?: string;
  is_preset: boolean;
  created_by?: string;
  description?: string;
  tags?: string[];
  created_at: string;
  updated_at: string;
}

type TestCaseCategory = 
  | 'order_tracking'
  | 'policy'
  | 'combined'
  | 'general'
  | 'edge_case';
```

---

## Migration from Old System

If you were using the mail-based system:

1. **No Action Required:** Old data remains in database
2. **Deprecated Code:** See `page.deprecated.tsx` for reference
3. **Documentation:** Old system docs moved to `mail-based-deprecated.md`

---

## Best Practices

### When to Run Evaluations

- ✅ After RAG model changes
- ✅ After prompt engineering updates
- ✅ After knowledge base updates
- ✅ Weekly/monthly quality checks
- ❌ Not needed on every page load (results cached)

### Creating Quality Test Cases

1. **Realistic Questions:** Use actual customer language
2. **Comprehensive Ground Truth:** Include all expected elements
3. **Diverse Scenarios:** Cover happy path + edge cases
4. **Real Order IDs:** Use actual order numbers for accuracy
5. **Clear Categories:** Tag appropriately for filtering

### Interpreting Results

**Score Ranges:**
- 🟢 **80-100%:** Excellent - Production ready
- 🔵 **60-80%:** Good - Minor improvements needed
- 🟡 **40-60%:** Fair - Significant improvements needed
- 🔴 **0-40%:** Poor - Major issues to address

**Key Metrics:**
- **Faithfulness:** Is answer grounded in retrieved context?
- **Answer Relevancy:** Does answer address the question?
- **Context Precision:** Are retrieved chunks relevant?
- **Context Recall:** Are all necessary contexts retrieved?
- **Answer Correctness:** Does answer match ground truth?

---

## Troubleshooting

### Results Not Appearing

**Problem:** Test results disappear on page reload.

**Solution:** This is now fixed! Results are loaded from database on page mount. If issues persist:

```typescript
// Check browser console for errors
console.log('[Evaluation] Loaded previous results:', resultsMap.size);

// Verify database connection
const result = await getLatestEvaluationRun();
console.log('Latest run:', result);
```

### OpenAI Usage Concerns

**Problem:** Worried about API costs when re-testing.

**Solution:** Results are cached in database. Re-running the same test cases will:
- ✅ Use cached RAG answers if available
- ✅ Only regenerate when explicitly requested
- ✅ Calculate metrics using GPT-4o-mini (cheap)

### Admin Access Issues

**Problem:** Can't see Evaluation menu.

**Solution:** 
1. Check user role: `SELECT role FROM users WHERE id = 'your-id'`
2. Must be `'admin'` (not `'agent'`)
3. Clear browser cache and re-login

---

## Related Documentation

- [Metrics Calculation](./metrics.md) - RAGAS metrics explained
- [API Reference](./api.md) - Complete API documentation
- [Usage Guide](./usage.md) - Step-by-step tutorials
- [Deprecated Mail System](./mail-based-deprecated.md) - Old approach reference

---

## Future Enhancements

Planned improvements:
- [ ] Bulk import test cases from CSV
- [ ] Test case versioning
- [ ] A/B testing between RAG configurations
- [ ] Automated regression testing
- [ ] Scheduled evaluation runs
- [ ] Email notifications for failed runs
- [ ] Export results to PDF/Excel

---

**Last Updated:** January 2026  
**Maintainer:** DeskAI Team  
**Status:** Active Production System
