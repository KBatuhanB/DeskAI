/**
 * @deprecated DEPRECATED - Mail-Based RAGAS Evaluation Dashboard
 * 
 * This file contains the OLD mail-based evaluation approach.
 * It has been replaced by the new test-case based approach in page.tsx
 * 
 * REASON FOR DEPRECATION:
 * - Test mails did not contain valid/real order IDs
 * - Made it impossible to properly test RAG pipeline with order lookup
 * - New approach uses predefined test cases with controlled data
 * 
 * NEW APPROACH (page.tsx):
 * - 15 preset test cases with real order IDs
 * - Custom test cases support
 * - Better evaluation accuracy
 * 
 * DO NOT USE THIS FILE - Kept for reference only.
 * 
 * @page /dashboard/evaluation (DEPRECATED)
 * @see page.tsx for the current implementation
 */

// THIS FILE IS DEPRECATED - DO NOT MODIFY
// See page.tsx for the active implementation

/*
'use client';

import React, { useState, useEffect } from 'react';
import {
  Activity,
  BarChart3,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  CheckCircle,
  Clock,
  Play,
  RefreshCw,
  ChevronRight,
  Loader2,
  Info,
  XCircle,
  Target,
  Zap,
  FileText,
  Settings,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { useToast } from '@/components/ui/use-toast';
import { cn } from '@/lib/utils';
import {
  getDashboardStatsAction,
  getEvaluationRunsAction,
  startEvaluationAction,
  quickEvaluationAction,
} from '@/actions/evaluation-actions';
import type { 
  EvaluationDashboardStats, 
  EvaluationRunResult,
  RagasMetrics,
} from '@/lib/ai/evaluation/types';

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Determine score color
 */
function getScoreColor(score: number): string {
  if (score >= 0.8) return 'text-green-500';
  if (score >= 0.6) return 'text-blue-500';
  if (score >= 0.4) return 'text-yellow-500';
  return 'text-red-500';
}

/**
 * Determine score badge variant
 */
function getScoreBadgeVariant(score: number): 'default' | 'secondary' | 'destructive' | 'outline' {
  if (score >= 0.8) return 'default';
  if (score >= 0.6) return 'secondary';
  return 'destructive';
}

/**
 * Convert score to percentage
 */
function toPercent(score: number): string {
  return `${(score * 100).toFixed(1)}%`;
}

/**
 * Format date
 */
function formatDate(date: Date | null): string {
  if (!date) return '-';
  return new Date(date).toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Status badge
 */
function StatusBadge({ status }: { status: string }) {
  const config: Record<string, { variant: any; icon: any; label: string }> = {
    pending: { variant: 'outline', icon: Clock, label: 'Pending' },
    running: { variant: 'secondary', icon: Loader2, label: 'Running' },
    completed: { variant: 'default', icon: CheckCircle, label: 'Completed' },
    failed: { variant: 'destructive', icon: XCircle, label: 'Failed' },
  };
  
  const { variant, icon: Icon, label } = config[status] || config.pending;
  
  return (
    <Badge variant={variant} className="gap-1">
      <Icon className={cn('w-3 h-3', status === 'running' && 'animate-spin')} />
      {label}
    </Badge>
  );
}

// ============================================================================
// METRIC CARD COMPONENT
// ============================================================================

interface MetricCardProps {
  title: string;
  value: number;
  description: string;
  icon: React.ElementType;
  trend?: 'up' | 'down' | 'stable';
  trendValue?: string;
}

function MetricCard({ title, value, description, icon: Icon, trend, trendValue }: MetricCardProps) {
  const TrendIcon = trend === 'up' ? TrendingUp : trend === 'down' ? TrendingDown : null;
  
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="flex items-baseline gap-2">
          <div className={cn('text-2xl font-bold', getScoreColor(value))}>
            {toPercent(value)}
          </div>
          {TrendIcon && trendValue && (
            <span className={cn(
              'text-xs flex items-center',
              trend === 'up' ? 'text-green-500' : 'text-red-500'
            )}>
              <TrendIcon className="w-3 h-3 mr-0.5" />
              {trendValue}
            </span>
          )}
        </div>
        <p className="text-xs text-muted-foreground mt-1">{description}</p>
        <Progress 
          value={value * 100} 
          className="mt-3 h-1"
        />
      </CardContent>
    </Card>
  );
}

// ============================================================================
// NEW EVALUATION DIALOG
// ============================================================================

interface NewEvaluationDialogProps {
  onSuccess: () => void;
}

function NewEvaluationDialog({ onSuccess }: NewEvaluationDialogProps) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [name, setName] = useState('');
  const [sampleSize, setSampleSize] = useState(50);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!name.trim()) {
      toast({
        title: 'Error',
        description: 'Run name is required',
        variant: 'destructive',
      });
      return;
    }

    setIsLoading(true);
    
    try {
      const result = await startEvaluationAction(name, { sampleSize });
      
      if (result.success) {
        toast({
          title: 'Evaluation Completed',
          description: `Overall Score: ${toPercent(result.data!.averageMetrics.overallScore)}`,
        });
        setOpen(false);
        setName('');
        setSampleSize(50);
        onSuccess();
      } else {
        toast({
          title: 'Error',
          description: result.error || 'Failed to start evaluation',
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
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2">
          <Play className="w-4 h-4" />
          New Evaluation
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>New RAGAS Evaluation</DialogTitle>
            <DialogDescription>
              Start a new evaluation to measure RAG system quality.
              This will test {sampleSize} mails and take ~{Math.ceil(sampleSize / 5)} minutes.
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">Run Name</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Weekly RAG Evaluation"
                disabled={isLoading}
              />
            </div>
            
            <div className="space-y-2">
              <Label>Sample Size: {sampleSize}</Label>
              <Slider
                value={[sampleSize]}
                onValueChange={(values: number[]) => setSampleSize(values[0])}
                min={5}
                max={100}
                step={5}
                disabled={isLoading}
              />
              <p className="text-xs text-muted-foreground">
                Estimated Cost: ~${(sampleSize * 0.02).toFixed(2)} USD
              </p>
            </div>
          </div>
          
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={isLoading}>
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Evaluating...
                </>
              ) : (
                'Start'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================================
// MAIN PAGE COMPONENT
// ============================================================================

export default function EvaluationDashboardPage() {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState<EvaluationDashboardStats | null>(null);
  const [runs, setRuns] = useState<EvaluationRunResult[]>([]);
  const [isQuickTestRunning, setIsQuickTestRunning] = useState(false);

  // Verileri yükle
  const loadData = async () => {
    setIsLoading(true);
    try {
      const [statsResult, runsResult] = await Promise.all([
        getDashboardStatsAction(),
        getEvaluationRunsAction(1, 10),
      ]);

      if (statsResult.success && statsResult.data) {
        setStats(statsResult.data);
      }
      
      if (runsResult.success && runsResult.data) {
        setRuns(runsResult.data.runs);
      }
    } catch (error) {
      console.error('Data loading error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Quick test
  const handleQuickTest = async () => {
    setIsQuickTestRunning(true);
    try {
      const result = await quickEvaluationAction(5);
      
      if (result.success) {
        toast({
          title: 'Quick Test Completed',
          description: `Overall Score: ${toPercent(result.data!.averageMetrics.overallScore)}`,
        });
        loadData();
      } else {
        toast({
          title: 'Error',
          description: result.error || 'Test failed',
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
      setIsQuickTestRunning(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-200px)]">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 px-4 max-w-7xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Activity className="w-6 h-6" />
            RAG Evaluation Dashboard
          </h1>
          <p className="text-muted-foreground mt-1">
            Measure RAG system quality with RAGAS metrics
          </p>
        </div>
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            size="sm"
            onClick={handleQuickTest}
            disabled={isQuickTestRunning}
          >
            {isQuickTestRunning ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Zap className="w-4 h-4 mr-2" />
            )}
            Quick Test
          </Button>
          <Button variant="outline" size="sm" onClick={loadData}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
          <NewEvaluationDialog onSuccess={loadData} />
        </div>
      </div>

      {/* No tables warning */}
      {!stats && (
        <Card className="mb-6 border-yellow-200 bg-yellow-50 dark:border-yellow-800 dark:bg-yellow-950">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-yellow-600">
              <AlertTriangle className="w-5 h-5" />
              Setup Required
            </CardTitle>
            <CardDescription>
              RAGAS evaluation tables have not been created yet.
              <br />
              Run <code className="text-xs bg-muted p-1 rounded">
                scripts/sql/create-evaluation-tables.sql
              </code> in Supabase SQL Editor.
            </CardDescription>
          </CardHeader>
        </Card>
      )}

      {/* Metric Cards */}
      {stats?.lastRun && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-6">
          <MetricCard
            title="Overall Score"
            value={stats.lastRun.overallScore}
            description="Weighted average of all metrics"
            icon={Target}
          />
          <MetricCard
            title="Average Score"
            value={stats.averageOverallScore}
            description={`Average of ${stats.totalRuns} runs`}
            icon={BarChart3}
          />
          <MetricCard
            title="Total Evaluations"
            value={stats.totalEvaluations / Math.max(stats.totalEvaluations, 1)}
            description={`${stats.totalEvaluations} tickets evaluated`}
            icon={FileText}
          />
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Score Distribution</CardTitle>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex items-center">
                  <div className="w-16 text-xs text-muted-foreground">Excellent</div>
                  <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-green-500" 
                      style={{ 
                        width: `${(stats.metricDistribution.excellent / Math.max(stats.totalEvaluations, 1)) * 100}%` 
                      }} 
                    />
                  </div>
                  <div className="w-8 text-xs text-right">{stats.metricDistribution.excellent}</div>
                </div>
                <div className="flex items-center">
                  <div className="w-16 text-xs text-muted-foreground">Good</div>
                  <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-blue-500" 
                      style={{ 
                        width: `${(stats.metricDistribution.good / Math.max(stats.totalEvaluations, 1)) * 100}%` 
                      }} 
                    />
                  </div>
                  <div className="w-8 text-xs text-right">{stats.metricDistribution.good}</div>
                </div>
                <div className="flex items-center">
                  <div className="w-16 text-xs text-muted-foreground">Fair</div>
                  <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-yellow-500" 
                      style={{ 
                        width: `${(stats.metricDistribution.fair / Math.max(stats.totalEvaluations, 1)) * 100}%` 
                      }} 
                    />
                  </div>
                  <div className="w-8 text-xs text-right">{stats.metricDistribution.fair}</div>
                </div>
                <div className="flex items-center">
                  <div className="w-16 text-xs text-muted-foreground">Poor</div>
                  <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-red-500" 
                      style={{ 
                        width: `${(stats.metricDistribution.poor / Math.max(stats.totalEvaluations, 1)) * 100}%` 
                      }} 
                    />
                  </div>
                  <div className="w-8 text-xs text-right">{stats.metricDistribution.poor}</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Recent Runs */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Evaluation Runs</CardTitle>
          <CardDescription>
            Last 10 RAGAS evaluation runs
          </CardDescription>
        </CardHeader>
        <CardContent>
          {runs.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Activity className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No evaluation runs yet</p>
              <p className="text-sm mt-2">Use the button above to start your first evaluation</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Run</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Samples</TableHead>
                  <TableHead>Overall Score</TableHead>
                  <TableHead>Faithfulness</TableHead>
                  <TableHead>Relevancy</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {runs.map((run) => (
                  <TableRow key={run.runId}>
                    <TableCell className="font-medium">{run.runName}</TableCell>
                    <TableCell>
                      <StatusBadge status={run.status} />
                    </TableCell>
                    <TableCell>
                      <span className="text-muted-foreground">
                        {run.completedSamples}/{run.totalSamples}
                      </span>
                      {run.failedSamples > 0 && (
                        <span className="text-red-500 ml-1">
                          ({run.failedSamples} failed)
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      <span className={getScoreColor(run.averageMetrics.overallScore)}>
                        {toPercent(run.averageMetrics.overallScore)}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className={getScoreColor(run.averageMetrics.faithfulness)}>
                        {toPercent(run.averageMetrics.faithfulness)}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className={getScoreColor(run.averageMetrics.answerRelevancy)}>
                        {toPercent(run.averageMetrics.answerRelevancy)}
                      </span>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDate(run.completedAt || run.createdAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Low Performing Intents */}
      {stats?.lowPerformingIntents && stats.lowPerformingIntents.length > 0 && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-yellow-500" />
              Areas Needing Improvement
            </CardTitle>
            <CardDescription>
              Low-scoring intents and recommendations
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {stats.lowPerformingIntents.map((item) => (
                <div key={item.intent} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                  <div>
                    <div className="font-medium">{item.intent}</div>
                    <div className="text-sm text-muted-foreground">
                      {item.sampleCount} samples evaluated
                    </div>
                  </div>
                  <div className="text-right">
                    <Badge variant={getScoreBadgeVariant(item.avgOverallScore)}>
                      {toPercent(item.avgOverallScore)}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Info Card */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Info className="w-5 h-5" />
            About RAGAS Metrics
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <div className="p-3 bg-muted rounded-lg">
              <h4 className="font-medium mb-1">Faithfulness</h4>
              <p className="text-sm text-muted-foreground">
                Is the answer based only on retrieved sources? Hallucination check.
              </p>
            </div>
            <div className="p-3 bg-muted rounded-lg">
              <h4 className="font-medium mb-1">Answer Relevancy</h4>
              <p className="text-sm text-muted-foreground">
                How relevant is the answer to the question? Off-topic check.
              </p>
            </div>
            <div className="p-3 bg-muted rounded-lg">
              <h4 className="font-medium mb-1">Answer Correctness</h4>
              <p className="text-sm text-muted-foreground">
                How well does the answer match the ideal answer? Accuracy check.
              </p>
            </div>
            <div className="p-3 bg-muted rounded-lg">
              <h4 className="font-medium mb-1">Context Precision</h4>
              <p className="text-sm text-muted-foreground">
                Are the retrieved documents relevant? Noise check.
              </p>
            </div>
            <div className="p-3 bg-muted rounded-lg">
              <h4 className="font-medium mb-1">Context Recall</h4>
              <p className="text-sm text-muted-foreground">
                Was all necessary information retrieved? Missing info check.
              </p>
            </div>
            <div className="p-3 bg-muted rounded-lg">
              <h4 className="font-medium mb-1">Overall Score</h4>
              <p className="text-sm text-muted-foreground">
                Weighted average of all metrics. Target: 70%+
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
*/

// Empty export to prevent TypeScript errors
export {};