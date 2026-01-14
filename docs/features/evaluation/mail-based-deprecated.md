# Mail-Based Evaluation System (DEPRECATED)

⚠️ **Status:** DEPRECATED (as of January 2026)  
✅ **Current System:** [Test Case Based Evaluation](./test-case-system.md)

---

## Why This System Was Deprecated

The mail-based evaluation approach had several critical limitations that made it unsuitable for production use:

### 1. Invalid Order IDs
**Problem:** Test emails were written manually and often contained fake or non-existent order IDs.

**Impact:**
- RAG system couldn't retrieve real order data
- Ground truth generation was inconsistent
- Evaluation results were unreliable

**Example:**
```
Test Email: "Where is my order ORD-12345?"
Reality: Order ORD-12345 doesn't exist in database
Result: Poor evaluation scores due to missing context
```

### 2. Inconsistent Ground Truth
**Problem:** Ground truth was generated on-the-fly using GPT-4o-mini, leading to variations.

**Impact:**
- Same question could produce different ground truths
- Impossible to compare results over time
- No baseline for improvements

### 3. Limited Test Coverage
**Problem:** Relied on existing test emails in database, which were:
- Randomly written
- Not comprehensive
- Missing edge cases
- Duplicate scenarios

### 4. No Reproducibility
**Problem:** Couldn't reliably reproduce evaluation runs.

**Impact:**
- Debugging was difficult
- A/B testing was impossible
- Performance tracking was unreliable

---

## How It Worked (Historical Reference)

### Architecture

```
┌─────────────────────────────────────────────────────────────┐
│           OLD: MAIL-BASED EVALUATION FLOW                   │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌──────────────┐                                           │
│  │   Test       │ (Randomly selected from database)        │
│  │   Emails     │                                           │
│  └──────────────┘                                           │
│        │                                                     │
│        ▼                                                     │
│  ┌──────────────┐                                           │
│  │  Generate    │ (GPT-4o-mini, inconsistent)              │
│  │  Ground      │                                           │
│  │  Truth       │                                           │
│  └──────────────┘                                           │
│        │                                                     │
│        ▼                                                     │
│  ┌──────────────┐                                           │
│  │  Generate    │ (Often used fake order IDs)              │
│  │  RAG Answer  │                                           │
│  └──────────────┘                                           │
│        │                                                     │
│        ▼                                                     │
│  ┌──────────────┐                                           │
│  │  Calculate   │                                           │
│  │  Metrics     │                                           │
│  └──────────────┘                                           │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### Database Tables (Still Exist)

These tables are still in the database but are no longer actively used for new evaluations:

```sql
-- Still used for tracking runs
evaluation_runs (
  run_type: 'full' | 'quick' -- Old types
)

-- Still used for storing results
evaluation_results (
  mail_id: References actual mail table
)
```

### Code Location

Deprecated code is preserved in:
```
app/dashboard/evaluation/page.deprecated.tsx
```

**DO NOT USE THIS FILE.** It's kept for reference only.

---

## What Replaced It

### New Test Case System

The new system addresses all issues:

| Old Problem | New Solution |
|-------------|-------------|
| Invalid order IDs | 15 preset cases with real order IDs from database |
| Inconsistent ground truth | Pre-written ground truths, stored in database |
| Limited coverage | Comprehensive scenarios across 5 categories |
| No reproducibility | Consistent test cases, reproducible results |
| No control | User can create custom test cases |

### Feature Comparison

| Feature | Mail-Based (Old) | Test Case (New) |
|---------|------------------|-----------------|
| Test data source | Emails from DB | Predefined test cases |
| Ground truth | Generated on-fly | Pre-written, stored |
| Order IDs | Often invalid | Real production IDs |
| Reproducibility | ❌ Low | ✅ High |
| Coverage | ❌ Random | ✅ Comprehensive |
| Custom tests | ❌ No | ✅ Yes |
| Result persistence | ❌ No | ✅ Yes |
| Admin only | ❌ No | ✅ Yes |

---

## Migration Guide

### If You Used the Old System

1. **Existing Data:** All old evaluation runs and results remain in the database. You can still view them if needed.

2. **Access Old Code:** Reference implementation is in `page.deprecated.tsx`

3. **Switch to New System:**
   - Navigate to `/dashboard/evaluation` (new page)
   - Use preset test cases or create custom ones
   - Run evaluation as normal

4. **No Data Migration Needed:** The systems use the same underlying tables (`evaluation_runs`, `evaluation_results`). The main difference is the `run_type`:
   - Old: `'full'` or `'quick'`
   - New: `'custom'`

### For Developers

If you need to reference the old implementation:

```typescript
// Old approach (DON'T USE)
import { page as OldEvaluationPage } from './page.deprecated';

// New approach (USE THIS)
import EvaluationPage from './page';
```

---

## Key Differences in Implementation

### Old: Ground Truth Generation

```typescript
// OLD: Generate on-the-fly (inconsistent)
const groundTruth = await generateGroundTruth({
  mailContent: email.content,
  orderDetails: orderData, // Often null/invalid
});
```

### New: Pre-written Ground Truth

```sql
-- NEW: Stored in database (consistent)
INSERT INTO evaluation_test_cases (question, ground_truth, order_id)
VALUES (
  'Where is my order ORD-12121?',
  'Dear Customer, I sincerely apologize for the delays...',
  'ORD-12121' -- Real order ID
);
```

### Old: Random Email Selection

```typescript
// OLD: Pick random emails (uncontrolled)
const emails = await getRandomTestEmails(10);
```

### New: Controlled Test Case Selection

```typescript
// NEW: User selects specific test cases
const selectedCases = await getTestCasesByIds(selectedIds);
```

---

## Why We Kept the Old Code

The deprecated code (`page.deprecated.tsx`) is kept for:

1. **Historical Reference:** Understanding how the system evolved
2. **Learning:** Comparing old vs new approaches
3. **Emergency Fallback:** In case critical issues with new system (unlikely)
4. **Documentation:** Explaining why changes were made

**However, it should NOT be used in production.**

---

## Common Questions

### Q: Can I still see old evaluation results?

**A:** Yes, they're still in the `evaluation_results` table. You can query them:

```sql
SELECT * FROM evaluation_runs 
WHERE run_type IN ('full', 'quick')
ORDER BY started_at DESC;
```

### Q: Will the old system be deleted?

**A:** The deprecated page file will remain for reference. The database tables are shared with the new system, so they won't be deleted.

### Q: What if I prefer the old approach?

**A:** The new system is mandatory for all new evaluations. The old approach is fundamentally flawed and produces unreliable results. If you have concerns about the new system, please discuss with the team.

### Q: Can I import old test emails as test cases?

**A:** Not automatically, but you can manually create test cases based on old emails if they had valid scenarios.

---

## Lessons Learned

### What Worked

✅ **RAGAS Metrics:** The metric calculation approach was solid and is reused in the new system.

✅ **Database Schema:** The `evaluation_results` table design was good enough to be reused.

✅ **UI Concept:** Displaying results with color-coded scores worked well.

### What Didn't Work

❌ **Data Source:** Using test emails was fundamentally flawed.

❌ **Dynamic Ground Truth:** Generated ground truths were inconsistent.

❌ **No Caching:** Re-running tests wasted API calls.

❌ **No Persistence:** Results disappeared on reload.

---

## Timeline

- **December 2025:** Mail-based system deployed
- **December 2025:** Issues identified (invalid order IDs, inconsistent results)
- **January 2026:** Test case system designed and developed
- **January 2026:** Test case system deployed, mail system deprecated
- **Current:** Test case system is production standard

---

## Related Documentation

- [Current System](./test-case-system.md) - Active evaluation approach
- [Metrics](./metrics.md) - RAGAS metrics (unchanged)
- [API Reference](./api.md) - Current API documentation

---

**Deprecation Date:** January 2026  
**Reason:** Invalid test data, inconsistent results, poor reproducibility  
**Replacement:** [Test Case Based Evaluation](./test-case-system.md)
