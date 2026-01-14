/**
 * RAGAS Evaluation System
 * 
 * Bu modül RAG sisteminin kalitesini ölçmek için RAGAS framework'ünü entegre eder.
 * 
 * KULLANIM:
 * ```typescript
 * import { runFullEvaluation, calculateAllMetrics } from '@/lib/ai/evaluation';
 * 
 * // Tam değerlendirme çalıştır
 * const result = await runFullEvaluation('Haftalık Test', { sampleSize: 50 });
 * console.log(`Genel Skor: ${result.averageMetrics.overallScore}`);
 * 
 * // Tek bir cevap için metrik hesapla
 * const metrics = await calculateAllMetrics({
 *   question: "Kargom nerede?",
 *   groundTruth: "Kargonuz dağıtımda.",
 *   answer: "Siparişiniz yolda.",
 *   contexts: ["Sipariş dağıtım aşamasında..."]
 * });
 * ```
 * 
 * @module lib/ai/evaluation
 */

// Tip tanımlamaları
export * from './types';

// Ground Truth üretimi
export {
  generateGroundTruth,
  batchGenerateGroundTruths,
  mailToGroundTruthInput,
  validateGroundTruth,
} from './ground-truth-generator';

// Metrik hesaplama
export {
  calculateAllMetrics,
  categorizeScore,
  scoreToColor,
  translateMetricName,
  metricsToSummary,
} from './metrics-calculator';

// Evaluation runner
export {
  fetchMailSamples,
  fetchRelatedOrder,
  getRagAnswer,
  createEvaluationRun,
  updateEvaluationRunStatus,
  saveEvaluationResult,
  runFullEvaluation,
} from './evaluation-runner';
