/**
 * RAGAS Evaluation Dashboard - Test Case Based
 * 
 * New evaluation system using predefined and custom test cases.
 * 
 * Features:
 * - 15 preset test cases (read-only)
 * - Custom test case management (CRUD)
 * - Checkbox selection for evaluation
 * - Run RAGAS evaluation on selected cases
 * - Results display with metrics
 * 
 * @page /dashboard/evaluation
 * 
 * NOTE: Previous mail-based evaluation is deprecated.
 * See page.deprecated.tsx for legacy code.
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  Plus,
  Play,
  Trash2,
  Edit,
  CheckCircle,
  Clock,
  Loader2,
  XCircle,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  Lock,
  User,
  AlertTriangle,
  Target,
  Zap,
  FileText,
  BarChart3,
  Search,
  Filter,
  TestTube,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useToast } from '@/components/ui/use-toast';
import { cn } from '@/lib/utils';
import { useAuth, useIsAdmin } from '@/context/AuthContext';

// Types
import { 
  EvaluationTestCase, 
  TestCaseCategory,
  CreateTestCaseInput,
  TEST_CASE_CATEGORIES,
  getCategoryColorClass,
} from '@/lib/types/test-cases';
import type { TestCaseEvaluationResult } from '@/lib/ai/evaluation/test-case-runner';

// Actions
import {
  fetchAllTestCases,
  createCustomTestCase,
  updateCustomTestCase,
  deleteCustomTestCase,
} from '@/app/actions/test-case-actions';
import { runEvaluation, quickTestCase } from '@/app/actions/evaluation-actions';
import { getAllTestCaseResults } from '@/app/actions/evaluation-results-actions';

// =============================================================================
// SECURITY CONFIGURATION
// =============================================================================

/**
 * RAGAS Evaluation Security Lock
 * 
 * REASON: RAGAS evaluation consumes significant OpenAI API tokens (5 requests per test case).
 * When deployed publicly, this could lead to:
 * - Unauthorized API usage and high costs
 * - Potential abuse by malicious users
 * - Budget exhaustion
 * 
 * SOLUTION: Evaluation and test case creation are disabled in production.
 * To enable, set NEXT_PUBLIC_ENABLE_EVALUATION=true in environment variables.
 * 
 * BEST PRACTICE:
 * - Keep evaluation features behind authentication
 * - Implement rate limiting on evaluation endpoints
 * - Monitor API usage and set budget alerts
 * - Use IP-based rate limiting for public deployments
 */
const EVALUATION_ENABLED = process.env.NEXT_PUBLIC_ENABLE_EVALUATION === 'true';

// =============================================================================
// HELPER FUNCTIONS
// =============================================================================

function getScoreColor(score: number): string {
  if (score >= 0.8) return 'text-green-500';
  if (score >= 0.6) return 'text-blue-500';
  if (score >= 0.4) return 'text-yellow-500';
  return 'text-red-500';
}

function toPercent(score: number): string {
  return `${(score * 100).toFixed(1)}%`;
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// =============================================================================
// TEST CASE CARD COMPONENT
// =============================================================================

interface TestCaseCardProps {
  testCase: EvaluationTestCase;
  isSelected: boolean;
  onSelect: (id: string, selected: boolean) => void;
  onEdit: (testCase: EvaluationTestCase) => void;
  onDelete: (id: string) => void;
  result?: TestCaseEvaluationResult;
}

function TestCaseCard({ 
  testCase, 
  isSelected, 
  onSelect, 
  onEdit, 
  onDelete,
  result 
}: TestCaseCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  
  const categoryInfo = TEST_CASE_CATEGORIES[testCase.category];
  
  // Debug: Check if result exists for this test case
  React.useEffect(() => {
    console.log(`[TestCaseCard] ${testCase.id} - Result:`, result ? 'EXISTS' : 'NULL');
  }, [testCase.id, result]);
  
  return (
    <Card className={cn(
      'transition-all duration-300 bg-card/50 backdrop-blur-sm border-border/50 hover:shadow-lg',
      isSelected && 'ring-2 ring-primary shadow-lg shadow-primary/10',
      result && 'border-l-4',
      result && result.overall_score >= 0.8 && 'border-l-green-500',
      result && result.overall_score >= 0.6 && result.overall_score < 0.8 && 'border-l-blue-500',
      result && result.overall_score < 0.6 && 'border-l-red-500'
    )}>
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3">
            <Checkbox
              checked={isSelected}
              onCheckedChange={(checked) => onSelect(testCase.id, checked as boolean)}
            />
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <Badge 
                  variant="secondary" 
                  className={cn('text-xs', getCategoryColorClass(testCase.category))}
                >
                  {categoryInfo.label}
                </Badge>
                {testCase.is_preset ? (
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger>
                        <Badge variant="outline" className="gap-1">
                          <Lock className="w-3 h-3" />
                          Preset
                        </Badge>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>System preset - cannot be modified</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                ) : (
                  <Badge variant="outline" className="gap-1">
                    <User className="w-3 h-3" />
                    Custom
                  </Badge>
                )}
                {testCase.order_id && (
                  <Badge variant="secondary" className="text-xs">
                    {testCase.order_id}
                  </Badge>
                )}
              </div>
              <CardTitle className="text-sm font-medium line-clamp-1">
                {testCase.question.substring(0, 80)}...
              </CardTitle>
            </div>
          </div>
          
          {/* Result Score */}
          {result && (
            <div className="text-right">
              <div className={cn('text-lg font-bold', getScoreColor(result.overall_score))}>
                {toPercent(result.overall_score)}
              </div>
              <span className="text-xs text-muted-foreground">Overall</span>
            </div>
          )}
        </div>
      </CardHeader>
      
      <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
        <CollapsibleTrigger asChild>
          <Button variant="ghost" size="sm" className="w-full py-1">
            {isExpanded ? (
              <>
                <ChevronUp className="w-4 h-4 mr-1" />
                Hide Details
              </>
            ) : (
              <>
                <ChevronDown className="w-4 h-4 mr-1" />
                Show Details
              </>
            )}
          </Button>
        </CollapsibleTrigger>
        
        <CollapsibleContent>
          <CardContent className="pt-2 space-y-4">
            {/* Question */}
            <div>
              <Label className="text-xs font-semibold text-muted-foreground">
                QUESTION (Customer Message)
              </Label>
              <div className="mt-1 p-3 bg-muted rounded-md text-sm whitespace-pre-wrap">
                {testCase.question}
              </div>
            </div>
            
            {/* Ground Truth */}
            <div>
              <Label className="text-xs font-semibold text-muted-foreground">
                GROUND TRUTH (Expected Response)
              </Label>
              <div className="mt-1 p-3 bg-muted rounded-md text-sm whitespace-pre-wrap max-h-48 overflow-y-auto">
                {testCase.ground_truth}
              </div>
            </div>
            
            {/* Generated Answer (if evaluated) */}
            {result && (
              <>
                <div>
                  <Label className="text-xs font-semibold text-muted-foreground">
                    GENERATED ANSWER (AI Response)
                  </Label>
                  <div className="mt-1 p-3 bg-muted rounded-md text-sm whitespace-pre-wrap max-h-48 overflow-y-auto">
                    {result.generated_answer}
                  </div>
                </div>
                
                {/* Detailed Metrics */}
                <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                  <MetricBadge label="Faithfulness" value={result.faithfulness} />
                  <MetricBadge label="Relevancy" value={result.answer_relevancy} />
                  <MetricBadge label="Precision" value={result.context_precision} />
                  <MetricBadge label="Recall" value={result.context_recall} />
                  <MetricBadge label="Overall" value={result.overall_score} highlight />
                </div>
              </>
            )}
            
            {/* Description */}
            {testCase.description && (
              <div className="text-xs text-muted-foreground">
                {testCase.description}
              </div>
            )}
          </CardContent>
          
          {/* Actions (only for custom cases) */}
          {!testCase.is_preset && (
            <CardFooter className="pt-0 gap-2">
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => onEdit(testCase)}
              >
                <Edit className="w-3 h-3 mr-1" />
                Edit
              </Button>
              <Button 
                variant="destructive" 
                size="sm"
                onClick={() => onDelete(testCase.id)}
              >
                <Trash2 className="w-3 h-3 mr-1" />
                Delete
              </Button>
            </CardFooter>
          )}
        </CollapsibleContent>
      </Collapsible>
    </Card>
  );
}

// =============================================================================
// METRIC BADGE COMPONENT
// =============================================================================

function MetricBadge({ 
  label, 
  value, 
  highlight = false 
}: { 
  label: string; 
  value: number; 
  highlight?: boolean;
}) {
  return (
    <div className={cn(
      'text-center p-2 rounded-md',
      highlight ? 'bg-primary/10' : 'bg-muted'
    )}>
      <div className={cn('text-sm font-bold', getScoreColor(value))}>
        {toPercent(value)}
      </div>
      <div className="text-xs text-muted-foreground">{label}</div>
    </div>
  );
}

// =============================================================================
// CREATE/EDIT DIALOG
// =============================================================================

interface TestCaseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingCase: EvaluationTestCase | null;
  onSuccess: () => void;
}

function TestCaseDialog({ open, onOpenChange, editingCase, onSuccess }: TestCaseDialogProps) {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    generatedAnswer: string;
    metrics: { faithfulness: number; answerRelevancy: number; contextPrecision: number; contextRecall: number; overall: number; };
  } | null>(null);
  
  // Form state
  const [question, setQuestion] = useState('');
  const [groundTruth, setGroundTruth] = useState('');
  const [category, setCategory] = useState<TestCaseCategory>('general');
  const [orderId, setOrderId] = useState('');
  const [description, setDescription] = useState('');
  
  // Reset form when dialog opens/closes
  useEffect(() => {
    if (open && editingCase) {
      setQuestion(editingCase.question);
      setGroundTruth(editingCase.ground_truth);
      setCategory(editingCase.category);
      setOrderId(editingCase.order_id || '');
      setDescription(editingCase.description || '');
    } else if (open) {
      setQuestion('');
      setGroundTruth('');
      setCategory('general');
      setOrderId('');
      setDescription('');
    }
    setTestResult(null);
  }, [open, editingCase]);
  
  const handleQuickTest = async () => {
    if (!question.trim() || !groundTruth.trim()) {
      toast({
        title: 'Validation Error',
        description: 'Both question and ground truth are required for testing',
        variant: 'destructive',
      });
      return;
    }
    
    setIsTesting(true);
    setTestResult(null);
    
    try {
      const result = await quickTestCase(question, groundTruth);
      
      if (result.success && result.data) {
        setTestResult(result.data);
        toast({
          title: 'Quick Test Complete',
          description: `Overall Score: ${toPercent(result.data.metrics.overall)}`,
        });
      } else {
        toast({
          title: 'Test Failed',
          description: result.error || 'Unknown error',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to run quick test',
        variant: 'destructive',
      });
    } finally {
      setIsTesting(false);
    }
  };
  
  const handleSubmit = async () => {
    if (!question.trim() || !groundTruth.trim()) {
      toast({
        title: 'Validation Error',
        description: 'Question and ground truth are required',
        variant: 'destructive',
      });
      return;
    }
    
    setIsLoading(true);
    
    try {
      const input: CreateTestCaseInput = {
        question: question.trim(),
        ground_truth: groundTruth.trim(),
        category,
        order_id: orderId.trim() || null,
        description: description.trim() || null,
      };
      
      let result;
      
      if (editingCase) {
        result = await updateCustomTestCase({
          id: editingCase.id,
          ...input,
        });
      } else {
        result = await createCustomTestCase(input);
      }
      
      if (result.success) {
        toast({
          title: editingCase ? 'Test Case Updated' : 'Test Case Created',
          description: 'Your test case has been saved successfully',
        });
        onOpenChange(false);
        onSuccess();
      } else {
        toast({
          title: 'Error',
          description: result.error || 'Failed to save test case',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'An unexpected error occurred',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {editingCase ? 'Edit Test Case' : 'Create New Test Case'}
          </DialogTitle>
          <DialogDescription>
            {editingCase 
              ? 'Modify your custom test case'
              : 'Create a new test case for RAGAS evaluation'}
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          {/* Category & Order ID */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Category</Label>
              <Select value={category} onValueChange={(v) => setCategory(v as TestCaseCategory)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(TEST_CASE_CATEGORIES).map(([key, info]) => (
                    <SelectItem key={key} value={key}>
                      {info.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Order ID (optional)</Label>
              <Input
                placeholder="e.g., ORD-12121"
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
              />
            </div>
          </div>
          
          {/* Question */}
          <div className="space-y-2">
            <Label>Question (Customer Message)</Label>
            <Textarea
              placeholder="Enter the customer's message or question..."
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              rows={4}
            />
          </div>
          
          {/* Ground Truth */}
          <div className="space-y-2">
            <Label>Ground Truth (Expected Response)</Label>
            <Textarea
              placeholder="Enter the ideal/expected response..."
              value={groundTruth}
              onChange={(e) => setGroundTruth(e.target.value)}
              rows={6}
            />
          </div>
          
          {/* Description */}
          <div className="space-y-2">
            <Label>Description (optional)</Label>
            <Input
              placeholder="Brief description of this test case"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          
          {/* Quick Test Section */}
          <div className="border rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-semibold">Quick Test (Preview)</Label>
              <Button
                variant="outline"
                size="sm"
                onClick={handleQuickTest}
                disabled={isTesting || !question.trim() || !groundTruth.trim()}
              >
                {isTesting ? (
                  <>
                    <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                    Testing...
                  </>
                ) : (
                  <>
                    <TestTube className="w-3 h-3 mr-1" />
                    Run Quick Test
                  </>
                )}
              </Button>
            </div>
            
            {testResult && (
              <div className="space-y-3 pt-2 border-t">
                <div className="grid grid-cols-5 gap-2">
                  <MetricBadge label="Faithfulness" value={testResult.metrics.faithfulness} />
                  <MetricBadge label="Relevancy" value={testResult.metrics.answerRelevancy} />
                  <MetricBadge label="Precision" value={testResult.metrics.contextPrecision} />
                  <MetricBadge label="Recall" value={testResult.metrics.contextRecall} />
                  <MetricBadge label="Overall" value={testResult.metrics.overall} highlight />
                </div>
                <div>
                  <Label className="text-xs">Generated Answer Preview:</Label>
                  <div className="mt-1 p-2 bg-muted rounded text-xs max-h-32 overflow-y-auto whitespace-pre-wrap">
                    {testResult.generatedAnswer}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
        
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={isLoading}>
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              editingCase ? 'Update Test Case' : 'Create Test Case'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// =============================================================================
// RESULTS SUMMARY COMPONENT
// =============================================================================

interface ResultsSummaryProps {
  results: TestCaseEvaluationResult[];
  averageScores: {
    faithfulness: number;
    answerRelevancy: number;
    contextPrecision: number;
    contextRecall: number;
    overall: number;
  };
  processingTime: number;
}

function ResultsSummary({ results, averageScores, processingTime }: ResultsSummaryProps) {
  const passedCount = results.filter(r => r.overall_score >= 0.6).length;
  const failedCount = results.length - passedCount;
  
  return (
    <Card className="border-primary">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BarChart3 className="w-5 h-5" />
          Evaluation Results
        </CardTitle>
        <CardDescription>
          {results.length} test cases evaluated in {(processingTime / 1000).toFixed(1)}s
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {/* Overall Score */}
          <div className="text-center p-4 bg-muted rounded-lg">
            <div className={cn('text-4xl font-bold', getScoreColor(averageScores.overall))}>
              {toPercent(averageScores.overall)}
            </div>
            <div className="text-sm text-muted-foreground mt-1">Overall Average Score</div>
            <Progress value={averageScores.overall * 100} className="mt-3" />
          </div>
          
          {/* Pass/Fail Stats */}
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center gap-3 p-3 bg-green-50 dark:bg-green-950 rounded-lg">
              <CheckCircle className="w-8 h-8 text-green-500" />
              <div>
                <div className="text-2xl font-bold text-green-600">{passedCount}</div>
                <div className="text-sm text-muted-foreground">Passed (≥60%)</div>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 bg-red-50 dark:bg-red-950 rounded-lg">
              <XCircle className="w-8 h-8 text-red-500" />
              <div>
                <div className="text-2xl font-bold text-red-600">{failedCount}</div>
                <div className="text-sm text-muted-foreground">Failed (&lt;60%)</div>
              </div>
            </div>
          </div>
          
          {/* Individual Metrics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className={cn('text-xl font-bold', getScoreColor(averageScores.faithfulness))}>
                {toPercent(averageScores.faithfulness)}
              </div>
              <div className="text-xs text-muted-foreground">Faithfulness</div>
            </div>
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className={cn('text-xl font-bold', getScoreColor(averageScores.answerRelevancy))}>
                {toPercent(averageScores.answerRelevancy)}
              </div>
              <div className="text-xs text-muted-foreground">Answer Relevancy</div>
            </div>
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className={cn('text-xl font-bold', getScoreColor(averageScores.contextPrecision))}>
                {toPercent(averageScores.contextPrecision)}
              </div>
              <div className="text-xs text-muted-foreground">Context Precision</div>
            </div>
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className={cn('text-xl font-bold', getScoreColor(averageScores.contextRecall))}>
                {toPercent(averageScores.contextRecall)}
              </div>
              <div className="text-xs text-muted-foreground">Context Recall</div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// =============================================================================
// MAIN PAGE COMPONENT
// =============================================================================

export default function EvaluationPage() {
  const router = useRouter();
  const { user: currentUser } = useAuth();
  const isAdmin = useIsAdmin();
  const { toast } = useToast();
  
  // Admin kontrolü - admin değilse dashboard'a yönlendir
  useEffect(() => {
    if (!isAdmin && currentUser) {
      router.push('/dashboard');
    }
  }, [isAdmin, currentUser, router]);
  
  // State
  const [testCases, setTestCases] = useState<EvaluationTestCase[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(true);
  const [isRunning, setIsRunning] = useState(false);
  const [results, setResults] = useState<Map<string, TestCaseEvaluationResult>>(new Map());
  // Question bazında sonuçları tutan map (daha güvenilir eşleştirme için)
  const [resultsByQuestion, setResultsByQuestion] = useState<Map<string, TestCaseEvaluationResult>>(new Map());
  const [lastRunSummary, setLastRunSummary] = useState<{
    averageScores: ResultsSummaryProps['averageScores'];
    processingTime: number;
  } | null>(null);
  
  // Force re-evaluate checkbox - bu seçiliyse mevcut sonuçları görmezden gel ve yeniden test yap
  const [forceReEvaluate, setForceReEvaluate] = useState(false);
  
  // Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<TestCaseCategory | 'all'>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'preset' | 'custom'>('all');
  
  // Dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCase, setEditingCase] = useState<EvaluationTestCase | null>(null);
  
  // Load test cases
  const loadTestCases = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await fetchAllTestCases();
      if (result.success && result.data) {
        console.log('[Evaluation] Loaded', result.data.length, 'test cases');
        console.log('[Evaluation] Test case IDs:', result.data.map(tc => tc.id));
        setTestCases(result.data);
      } else {
        toast({
          title: 'Error',
          description: result.error || 'Failed to load test cases',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'An unexpected error occurred',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  }, [toast]);
  
  /**
   * DB'den tüm evaluation sonuçlarını yükle
   * Question bazında eşleştirme yapar - daha güvenilir çünkü test_case_id bazen NULL olabiliyor
   */
  const loadPreviousResults = useCallback(async () => {
    try {
      console.log('[Evaluation] Loading all previous results...');
      const result = await getAllTestCaseResults();
      
      console.log('[Evaluation] API response:', result);
      
      if (result.success) {
        // Question bazında sonuçları kaydet
        if (result.resultsByQuestion) {
          console.log('[Evaluation] Found', result.resultsByQuestion.size, 'results by question');
          
          // Map'i TestCaseEvaluationResult formatına dönüştür
          const questionMap = new Map<string, TestCaseEvaluationResult>();
          result.resultsByQuestion.forEach((dbResult: any, key: string) => {
            questionMap.set(key, {
              test_case_id: dbResult.test_case_id || dbResult.id,
              question: dbResult.question,
              ground_truth: dbResult.ground_truth,
              generated_answer: dbResult.rag_answer,
              retrieved_contexts: dbResult.retrieved_contexts || [],
              faithfulness: dbResult.faithfulness,
              answer_relevancy: dbResult.answer_relevancy,
              context_precision: dbResult.context_precision,
              context_recall: dbResult.context_recall,
              overall_score: dbResult.overall_score,
              processing_time_ms: dbResult.processing_time_ms,
              evaluated_at: dbResult.created_at,
            });
          });
          setResultsByQuestion(questionMap);
        }
        
        // test_case_id bazında sonuçları da kaydet (eğer varsa)
        if (result.data && result.data.size > 0) {
          console.log('[Evaluation] Found', result.data.size, 'results by test_case_id');
          const idMap = new Map<string, TestCaseEvaluationResult>();
          result.data.forEach((dbResult: any, key: string) => {
            idMap.set(key, {
              test_case_id: key,
              question: dbResult.question,
              ground_truth: dbResult.ground_truth,
              generated_answer: dbResult.rag_answer,
              retrieved_contexts: dbResult.retrieved_contexts || [],
              faithfulness: dbResult.faithfulness,
              answer_relevancy: dbResult.answer_relevancy,
              context_precision: dbResult.context_precision,
              context_recall: dbResult.context_recall,
              overall_score: dbResult.overall_score,
              processing_time_ms: dbResult.processing_time_ms,
              evaluated_at: dbResult.created_at,
            });
          });
          setResults(idMap);
        }
        
        console.log('[Evaluation] Results loaded successfully');
      } else {
        console.log('[Evaluation] No previous results found');
      }
    } catch (error) {
      console.error('[Evaluation] Failed to load previous results:', error);
    }
  }, []);
  
  // Load test cases ve results sadece admin kullanıcılar için
  useEffect(() => {
    if (isAdmin) {
      loadTestCases();
      loadPreviousResults();
    }
  }, [loadTestCases, loadPreviousResults, isAdmin]);
  
  /**
   * Test case için sonucu bul
   * Önce test_case_id ile dene, sonra question ile eşleştir
   */
  const getResultForTestCase = useCallback((testCase: EvaluationTestCase): TestCaseEvaluationResult | undefined => {
    // Önce ID bazında ara
    if (results.has(testCase.id)) {
      return results.get(testCase.id);
    }
    
    // ID bulunamadıysa question bazında ara
    const questionKey = testCase.question?.trim().toLowerCase();
    if (questionKey && resultsByQuestion.has(questionKey)) {
      return resultsByQuestion.get(questionKey);
    }
    
    return undefined;
  }, [results, resultsByQuestion]);
  
  // Filter test cases
  const filteredTestCases = testCases.filter(tc => {
    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      if (
        !tc.question.toLowerCase().includes(query) &&
        !tc.ground_truth.toLowerCase().includes(query) &&
        !(tc.order_id?.toLowerCase().includes(query))
      ) {
        return false;
      }
    }
    
    // Category filter
    if (categoryFilter !== 'all' && tc.category !== categoryFilter) {
      return false;
    }
    
    // Type filter
    if (typeFilter === 'preset' && !tc.is_preset) return false;
    if (typeFilter === 'custom' && tc.is_preset) return false;
    
    return true;
  });
  
  // Selection handlers
  const handleSelect = (id: string, selected: boolean) => {
    const newSelected = new Set(selectedIds);
    if (selected) {
      newSelected.add(id);
    } else {
      newSelected.delete(id);
    }
    setSelectedIds(newSelected);
  };
  
  const handleSelectAll = () => {
    if (selectedIds.size === filteredTestCases.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredTestCases.map(tc => tc.id)));
    }
  };
  
  /**
   * Evaluation çalıştır
   * forceReEvaluate true ise: Seçili tüm test case'leri sıfırdan test et
   * forceReEvaluate false ise: Sadece sonucu olmayan test case'leri test et
   */
  const handleRunEvaluation = async () => {
    if (selectedIds.size === 0) {
      toast({
        title: 'No Test Cases Selected',
        description: 'Please select at least one test case to evaluate',
        variant: 'destructive',
      });
      return;
    }
    
    // Force re-evaluate kapalıysa, sadece sonucu olmayan test case'leri filtrele
    let testCaseIdsToEvaluate = Array.from(selectedIds);
    
    if (!forceReEvaluate) {
      testCaseIdsToEvaluate = testCaseIdsToEvaluate.filter(id => {
        const testCase = testCases.find(tc => tc.id === id);
        if (!testCase) return true;
        
        // Bu test case için sonuç var mı kontrol et
        const existingResult = getResultForTestCase(testCase);
        return !existingResult; // Sonuç yoksa evaluate et
      });
      
      // Tüm seçili test case'lerin sonucu varsa
      if (testCaseIdsToEvaluate.length === 0) {
        toast({
          title: 'All Selected Cases Already Evaluated',
          description: 'Enable "Force Re-evaluate" to re-run evaluation on existing results',
        });
        return;
      }
    }
    
    setIsRunning(true);
    
    try {
      const result = await runEvaluation(
        testCaseIdsToEvaluate,
        `Manual Run - ${new Date().toLocaleString('en-US')}`
      );
      
      if (result.success && result.data) {
        // Yeni sonuçları mevcut sonuçlarla birleştir
        const newResultsMap = new Map(results);
        const newQuestionMap = new Map(resultsByQuestion);
        
        result.data.results.forEach(r => {
          // ID bazında kaydet
          newResultsMap.set(r.test_case_id, r);
          
          // Question bazında da kaydet
          const questionKey = r.question?.trim().toLowerCase();
          if (questionKey) {
            newQuestionMap.set(questionKey, r);
          }
        });
        
        setResults(newResultsMap);
        setResultsByQuestion(newQuestionMap);
        
        setLastRunSummary({
          averageScores: result.data.averageScores,
          processingTime: result.data.processingTimeMs,
        });
        
        // Sonuçları yeniden yükle (DB'den güncel veriyi al)
        await loadPreviousResults();
        
        toast({
          title: 'Evaluation Complete',
          description: `Evaluated ${result.data.results.length} test cases. Overall Score: ${toPercent(result.data.averageScores.overall)}`,
        });
      } else {
        toast({
          title: 'Evaluation Failed',
          description: result.error || 'Unknown error',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'An unexpected error occurred',
        variant: 'destructive',
      });
    } finally {
      setIsRunning(false);
    }
  };
  
  // Delete handler
  const handleDelete = async (id: string) => {
    const confirmed = window.confirm('Are you sure you want to delete this test case?');
    if (!confirmed) return;
    
    try {
      const result = await deleteCustomTestCase(id);
      if (result.success) {
        toast({
          title: 'Test Case Deleted',
          description: 'The test case has been removed',
        });
        loadTestCases();
        selectedIds.delete(id);
        setSelectedIds(new Set(selectedIds));
      } else {
        toast({
          title: 'Error',
          description: result.error || 'Failed to delete test case',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'An unexpected error occurred',
        variant: 'destructive',
      });
    }
  };
  
  // Stats
  const presetCount = testCases.filter(tc => tc.is_preset).length;
  const customCount = testCases.filter(tc => !tc.is_preset).length;
  
  /**
   * Mevcut test case'ler için sonuç sayısını ve ortalama skorları hesapla
   * Question bazında eşleştirme kullanır
   */
  const evaluatedResults = testCases
    .map(tc => getResultForTestCase(tc))
    .filter((r): r is TestCaseEvaluationResult => r !== undefined);
  
  const evaluatedCount = evaluatedResults.length;
  const passedCount = evaluatedResults.filter(r => r.overall_score >= 0.6).length;
  const failedCount = evaluatedResults.filter(r => r.overall_score < 0.6).length;
  
  // Ortalama skorları hesapla (sonuç varsa)
  const averageScores = evaluatedResults.length > 0 ? {
    faithfulness: evaluatedResults.reduce((sum, r) => sum + r.faithfulness, 0) / evaluatedResults.length,
    answerRelevancy: evaluatedResults.reduce((sum, r) => sum + r.answer_relevancy, 0) / evaluatedResults.length,
    contextPrecision: evaluatedResults.reduce((sum, r) => sum + r.context_precision, 0) / evaluatedResults.length,
    contextRecall: evaluatedResults.reduce((sum, r) => sum + r.context_recall, 0) / evaluatedResults.length,
    overall: evaluatedResults.reduce((sum, r) => sum + r.overall_score, 0) / evaluatedResults.length,
  } : {
    faithfulness: 0,
    answerRelevancy: 0,
    contextPrecision: 0,
    contextRecall: 0,
    overall: 0,
  };
  
  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-primary/20 to-purple-500/20">
              <TestTube className="w-6 h-6 text-primary" />
            </div>
            <span className="bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text">RAGAS Evaluation</span>
          </h1>
          <p className="text-muted-foreground">
            Evaluate AI response quality using predefined test cases
          </p>
          
          {/* Security Warning Banner */}
          {!EVALUATION_ENABLED && (
            <div className="flex items-start gap-3 p-4 bg-amber-500/10 border border-amber-500/20 rounded-xl backdrop-blur-sm">
              <div className="p-2 rounded-lg bg-amber-500/20">
                <AlertTriangle className="w-5 h-5 text-amber-500" />
              </div>
              <div className="flex-1 space-y-1">
                <p className="text-sm font-medium text-amber-700 dark:text-amber-200">
                  Evaluation Features Disabled for Security
                </p>
                <p className="text-xs text-amber-600 dark:text-amber-300">
                  RAGAS evaluation consumes significant API tokens (~5 OpenAI requests per test case). 
                  To prevent unauthorized usage and unexpected costs in public deployments, 
                  evaluation and test case creation features are currently disabled.
                </p>
                <p className="text-xs text-amber-500 dark:text-amber-400 mt-1">
                  <span className="font-mono bg-amber-500/20 px-1.5 py-0.5 rounded">
                    Contact administrator to enable these features
                  </span>
                </p>
              </div>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => { loadTestCases(); loadPreviousResults(); }} disabled={isLoading} className="backdrop-blur-sm">

            <RefreshCw className={cn('w-4 h-4 mr-2', isLoading && 'animate-spin')} />
            Refresh
          </Button>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button 
                  onClick={() => { setEditingCase(null); setDialogOpen(true); }}
                  disabled={!EVALUATION_ENABLED}
                  className="bg-gradient-to-r from-primary to-purple-500 hover:opacity-90 transition-opacity"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  New Test Case
                </Button>
              </TooltipTrigger>
              {!EVALUATION_ENABLED && (
                <TooltipContent>
                  <p className="text-xs max-w-xs">
                    Test case creation disabled for security.<br />
                    Contact administrator to enable.
                  </p>
                </TooltipContent>
              )}
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>
      
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-card/50 backdrop-blur-sm border-border/50 hover:shadow-lg transition-all duration-300">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-primary/10">
                <FileText className="w-4 h-4 text-primary" />
              </div>
              Total Test Cases
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{testCases.length}</div>
          </CardContent>
        </Card>
        
        <Card className="bg-card/50 backdrop-blur-sm border-border/50 hover:shadow-lg transition-all duration-300">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-blue-500/10">
                <Lock className="w-4 h-4 text-blue-500" />
              </div>
              Preset Cases
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-500">{presetCount}</div>
          </CardContent>
        </Card>
        
        <Card className="bg-card/50 backdrop-blur-sm border-border/50 hover:shadow-lg transition-all duration-300">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-purple-500/10">
                <User className="w-4 h-4 text-purple-500" />
              </div>
              Custom Cases
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-500">{customCount}</div>
          </CardContent>
        </Card>
        
        <Card className="bg-card/50 backdrop-blur-sm border-border/50 hover:shadow-lg transition-all duration-300">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-green-500/10">
                <CheckCircle className="w-4 h-4 text-green-500" />
              </div>
              Selected
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-500">{selectedIds.size}</div>
          </CardContent>
        </Card>
      </div>
      
      {/* Results Summary - DB'den gelen tüm sonuçları göster */}
      {evaluatedCount > 0 && (
        <ResultsSummary
          results={evaluatedResults}
          averageScores={averageScores}
          processingTime={lastRunSummary?.processingTime || 0}
        />
      )}
      
      {/* Filters & Actions */}
      <Card className="bg-card/50 backdrop-blur-sm border-border/50">
        <CardHeader>
          <CardTitle className="text-lg">Test Cases</CardTitle>
          <CardDescription>
            Select test cases and run RAGAS evaluation
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Filter Bar */}
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search test cases..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 bg-background/50"
                />
              </div>
            </div>
            
            <Select value={categoryFilter} onValueChange={(v) => setCategoryFilter(v as TestCaseCategory | 'all')}>
              <SelectTrigger className="w-[180px] bg-background/50">
                <Filter className="w-4 h-4 mr-2" />
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {Object.entries(TEST_CASE_CATEGORIES).map(([key, info]) => (
                  <SelectItem key={key} value={key}>{info.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v as 'all' | 'preset' | 'custom')}>
              <SelectTrigger className="w-[150px] bg-background/50">
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="preset">Preset Only</SelectItem>
                <SelectItem value="custom">Custom Only</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          {/* Action Bar */}
          <div className="flex items-center justify-between py-3 px-4 border border-border/50 rounded-xl bg-muted/30">
            <div className="flex items-center gap-4">
              <div
                onClick={handleSelectAll}
                className="flex items-center gap-2 px-3 py-2 text-sm font-medium cursor-pointer hover:bg-accent rounded-lg transition-colors"
              >
                <Checkbox
                  checked={selectedIds.size === filteredTestCases.length && filteredTestCases.length > 0}
                />
                <span>
                  {selectedIds.size === filteredTestCases.length ? 'Deselect All' : 'Select All'}
                </span>
              </div>
              <Badge variant="secondary" className="bg-muted">
                {filteredTestCases.length} test cases
              </Badge>
              
              {/* Force Re-evaluate Checkbox - seçiliyse mevcut sonuçları sıfırla ve yeniden test et */}
              <div className="flex items-center gap-2 ml-4 pl-4 border-l border-border/50">
                <Checkbox
                  id="force-reevaluate"
                  checked={forceReEvaluate}
                  onCheckedChange={(checked) => setForceReEvaluate(checked as boolean)}
                />
                <Label 
                  htmlFor="force-reevaluate" 
                  className="text-sm font-medium cursor-pointer flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Force Re-evaluate
                </Label>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger>
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                    </TooltipTrigger>
                    <TooltipContent className="max-w-xs">
                      <p>When enabled, selected test cases will be re-evaluated from scratch, overwriting existing results.</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
            </div>
            
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    onClick={handleRunEvaluation}
                    disabled={!EVALUATION_ENABLED || isRunning || selectedIds.size === 0}
                    size="lg"
                    className="bg-gradient-to-r from-primary to-purple-500 hover:opacity-90 transition-opacity shadow-lg shadow-primary/20"
                  >
                    {isRunning ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Evaluating...
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4 mr-2" />
                        Run Evaluation ({selectedIds.size})
                      </>
                    )}
                  </Button>
                </TooltipTrigger>
                {!EVALUATION_ENABLED && (
                  <TooltipContent>
                    <p className="text-xs max-w-xs">
                      Evaluation disabled: Each test case uses ~5 OpenAI API requests.<br />
                      High token cost risk in public deployment.
                    </p>
                  </TooltipContent>
                )}
              </Tooltip>
            </TooltipProvider>
          </div>
          
          {/* Test Cases List */}
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : filteredTestCases.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-muted/50 flex items-center justify-center">
                <FileText className="w-8 h-8 opacity-50" />
              </div>
              <p className="font-medium">No test cases found</p>
              {(searchQuery || categoryFilter !== 'all' || typeFilter !== 'all') && (
                <p className="text-sm mt-1">Try adjusting your filters</p>
              )}
            </div>
          ) : (
            <div className="grid gap-4">
              {filteredTestCases.map((testCase) => (
                <TestCaseCard
                  key={testCase.id}
                  testCase={testCase}
                  isSelected={selectedIds.has(testCase.id)}
                  onSelect={handleSelect}
                  onEdit={(tc) => { setEditingCase(tc); setDialogOpen(true); }}
                  onDelete={handleDelete}
                  result={getResultForTestCase(testCase)}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
      
      {/* Create/Edit Dialog */}
      <TestCaseDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editingCase={editingCase}
        onSuccess={loadTestCases}
      />
    </div>
  );
}
