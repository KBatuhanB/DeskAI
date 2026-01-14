/**
 * RAGAS Metrics Calculator Module
 * 
 * Bu modül RAGAS (RAG Assessment) metriklerini hesaplar.
 * Her metrik, RAG sisteminin farklı bir kalite boyutunu ölçer.
 * 
 * METRİKLER:
 * 
 * 1. Context Precision (Bağlam Hassasiyeti)
 *    - Getirilen dökümanların kaçı gerçekten cevaba katkı sağlıyor?
 *    - Yüksek değer = az gürültü, alakalı dökümanlar
 * 
 * 2. Context Recall (Bağlam Kapsamı)
 *    - Ground truth'taki bilgilerin kaçı getirilen dökümanlarda var?
 *    - Yüksek değer = eksik bilgi yok
 * 
 * 3. Faithfulness (Sadakat)
 *    - Cevap sadece getirilen dökümanlara mı dayanıyor?
 *    - Yüksek değer = hallucination yok
 * 
 * 4. Answer Relevancy (Cevap Alakalılığı)
 *    - Cevap soruya ne kadar alakalı?
 *    - Yüksek değer = konu dışına çıkmıyor
 * 
 * 5. Answer Correctness (Cevap Doğruluğu)
 *    - Cevap ground truth ile ne kadar örtüşüyor?
 *    - Yüksek değer = doğru bilgi veriyor
 * 
 * @module lib/ai/evaluation/metrics-calculator
 */

import { openai, rateLimiter, AI_MODELS } from '../openai-client';
import {
  MetricCalculationInput,
  MetricCalculationResult,
  RagasMetrics,
  DEFAULT_EVALUATION_CONFIG,
} from './types';

// ============================================================================
// KONFİGÜRASYON
// ============================================================================

/**
 * Metrik hesaplama için model ayarları
 */
const METRICS_CONFIG = {
  model: AI_MODELS.FAST,          // gpt-4o-mini
  temperature: 0.1,               // Çok düşük: tutarlı skorlar için
  maxTokens: 300,                 // Kısa cevaplar yeterli
  // Token başına maliyet (gpt-4o-mini)
  inputCostPer1K: 0.00015,
  outputCostPer1K: 0.0006,
};

// ============================================================================
// METRİK HESAPLAMA PROMPT'LARI
// ============================================================================

/**
 * Faithfulness (Sadakat) metriği için prompt
 * Cevabın sadece context'e dayanıp dayanmadığını kontrol eder
 */
const FAITHFULNESS_PROMPT = `Sen bir değerlendirme uzmanısın. Görevin, bir cevabın sadece verilen kaynaklara dayanıp dayanmadığını değerlendirmek.

DEĞERLEME KRİTERLERİ:
- Cevaptaki her iddia kaynaklarda desteklenmeli
- Kaynaklarda olmayan bilgiler "hallucination" sayılır
- Mantıksal çıkarımlar kabul edilebilir (kaynaklardan çıkarılabiliyorsa)

KAYNAK DÖKÜMANLAR:
{contexts}

CEVAP:
{answer}

GÖREV: Bu cevabın kaynaklara sadakatini 0.0 ile 1.0 arasında puanla.
- 1.0 = Tüm iddialar kaynaklarda destekleniyor
- 0.5 = Bazı iddialar destekleniyor, bazıları hallucination
- 0.0 = Cevap kaynaklarla hiç ilgili değil

Yanıtını şu JSON formatında ver:
{
  "score": <0.0-1.0 arası sayı>,
  "reasoning": "<kısa açıklama>"
}`;

/**
 * Answer Relevancy (Cevap Alakalılığı) metriği için prompt
 */
const ANSWER_RELEVANCY_PROMPT = `Sen bir değerlendirme uzmanısın. Görevin, bir cevabın soruyla ne kadar alakalı olduğunu değerlendirmek.

SORU:
{question}

CEVAP:
{answer}

DEĞERLEME KRİTERLERİ:
- Cevap sorunun asıl amacına hitap ediyor mu?
- Gereksiz veya konu dışı bilgi var mı?
- Cevap müşterinin ihtiyacını karşılıyor mu?

GÖREV: Bu cevabın soruyla alakalılığını 0.0 ile 1.0 arasında puanla.
- 1.0 = Mükemmel alakalı, tam olarak soruyu cevaplıyor
- 0.5 = Kısmen alakalı, bazı kısımlar eksik veya fazla
- 0.0 = Tamamen alakasız, soruyla ilgisi yok

Yanıtını şu JSON formatında ver:
{
  "score": <0.0-1.0 arası sayı>,
  "reasoning": "<kısa açıklama>"
}`;

/**
 * Answer Correctness (Cevap Doğruluğu) metriği için prompt
 */
const ANSWER_CORRECTNESS_PROMPT = `Sen bir değerlendirme uzmanısın. Görevin, bir cevabın ideal cevapla (ground truth) ne kadar örtüştüğünü değerlendirmek.

İDEAL CEVAP (Ground Truth):
{groundTruth}

VERİLEN CEVAP:
{answer}

DEĞERLEME KRİTERLERİ:
- Verilen bilgiler doğru mu?
- Önemli bilgiler eksik mi?
- Yanlış veya yanıltıcı bilgi var mı?
- Ton ve yaklaşım uygun mu?

GÖREV: Bu cevabın doğruluğunu 0.0 ile 1.0 arasında puanla.
- 1.0 = Mükemmel örtüşme, aynı bilgileri içeriyor
- 0.5 = Kısmi örtüşme, bazı doğru bazı eksik/yanlış bilgiler
- 0.0 = Tamamen yanlış veya ilgisiz

Yanıtını şu JSON formatında ver:
{
  "score": <0.0-1.0 arası sayı>,
  "reasoning": "<kısa açıklama>"
}`;

/**
 * Context Precision (Bağlam Hassasiyeti) metriği için prompt
 */
const CONTEXT_PRECISION_PROMPT = `Sen bir değerlendirme uzmanısın. Görevin, getirilen dökümanların soruyla ne kadar alakalı olduğunu değerlendirmek.

SORU:
{question}

GETİRİLEN DÖKÜMANLAR:
{contexts}

DEĞERLEME KRİTERLERİ:
- Her döküman soruyla alakalı mı?
- Gereksiz/gürültü dökümanlar var mı?
- Dökümanlar cevap için faydalı bilgi içeriyor mu?

GÖREV: Getirilen dökümanların hassasiyetini 0.0 ile 1.0 arasında puanla.
- 1.0 = Tüm dökümanlar alakalı ve faydalı
- 0.5 = Bazı dökümanlar alakalı, bazıları gürültü
- 0.0 = Hiçbir döküman alakalı değil

Yanıtını şu JSON formatında ver:
{
  "score": <0.0-1.0 arası sayı>,
  "reasoning": "<kısa açıklama>"
}`;

/**
 * Context Recall (Bağlam Kapsamı) metriği için prompt
 */
const CONTEXT_RECALL_PROMPT = `Sen bir değerlendirme uzmanısın. Görevin, ideal cevaptaki bilgilerin getirilen dökümanlarda bulunup bulunmadığını değerlendirmek.

İDEAL CEVAP (Ground Truth):
{groundTruth}

GETİRİLEN DÖKÜMANLAR:
{contexts}

DEĞERLEME KRİTERLERİ:
- İdeal cevaptaki bilgiler dökümanlarda var mı?
- Eksik kritik bilgiler var mı?
- Dökümanlar yeterli bilgi sağlıyor mu?

GÖREV: Dökümanların kapsayıcılığını 0.0 ile 1.0 arasında puanla.
- 1.0 = Tüm gerekli bilgiler dökümanlarda mevcut
- 0.5 = Bazı bilgiler mevcut, bazıları eksik
- 0.0 = Hiçbir gerekli bilgi dökümanlarda yok

Yanıtını şu JSON formatında ver:
{
  "score": <0.0-1.0 arası sayı>,
  "reasoning": "<kısa açıklama>"
}`;

// ============================================================================
// METRİK HESAPLAMA FONKSİYONLARI
// ============================================================================

/**
 * Tek bir metrik için LLM çağrısı yap
 * 
 * @param prompt - Metrik prompt'u
 * @param variables - Prompt'a inject edilecek değişkenler
 * @returns Skor ve açıklama
 */
async function calculateSingleMetric(
  prompt: string,
  variables: Record<string, string>
): Promise<{ score: number; reasoning: string }> {
  // Prompt'taki değişkenleri değiştir
  let filledPrompt = prompt;
  for (const [key, value] of Object.entries(variables)) {
    filledPrompt = filledPrompt.replace(new RegExp(`\\{${key}\\}`, 'g'), value);
  }

  // OpenAI API çağrısı
  const response = await rateLimiter(async () => {
    return openai.chat.completions.create({
      model: METRICS_CONFIG.model,
      messages: [
        { role: 'user', content: filledPrompt },
      ],
      temperature: METRICS_CONFIG.temperature,
      max_tokens: METRICS_CONFIG.maxTokens,
      response_format: { type: 'json_object' },
    });
  });

  // Response'u parse et
  const content = response.choices[0]?.message?.content;
  if (!content) {
    throw new Error('OpenAI boş cevap döndü');
  }

  try {
    const parsed = JSON.parse(content);
    return {
      score: Math.max(0, Math.min(1, parsed.score || 0)),
      reasoning: parsed.reasoning || '',
    };
  } catch {
    // JSON parse hatası durumunda varsayılan değer
    console.warn('[calculateSingleMetric] JSON parse hatası:', content);
    return { score: 0.5, reasoning: 'Parse hatası' };
  }
}

/**
 * Tüm RAGAS metriklerini hesapla
 * 
 * @param input - Metrik hesaplama için gerekli veriler
 * @returns Tüm metrikler ve detayları
 * 
 * @example
 * ```typescript
 * const result = await calculateAllMetrics({
 *   question: "Kargom nerede?",
 *   groundTruth: "Kargonuz İstanbul'da, yarın teslim edilecek.",
 *   answer: "Siparişiniz dağıtımda.",
 *   contexts: ["Sipariş ORD-123 İstanbul'a ulaştı..."]
 * });
 * // result.metrics.faithfulness = 0.85
 * ```
 */
export async function calculateAllMetrics(
  input: MetricCalculationInput
): Promise<MetricCalculationResult> {
  const startTime = Date.now();
  let totalTokens = 0;
  
  try {
    // Input validation
    if (!input.question || !input.answer) {
      return {
        success: false,
        error: 'Soru ve cevap zorunludur',
      };
    }

    // Context'leri string'e çevir
    const contextsString = input.contexts.length > 0
      ? input.contexts.map((c, i) => `[Döküman ${i + 1}]: ${c}`).join('\n\n')
      : '[Döküman yok]';

    // Tüm metrikleri paralel hesapla (maliyet ve süre optimizasyonu)
    const [
      faithfulnessResult,
      answerRelevancyResult,
      answerCorrectnessResult,
      contextPrecisionResult,
      contextRecallResult,
    ] = await Promise.all([
      // Faithfulness - context varsa hesapla
      input.contexts.length > 0
        ? calculateSingleMetric(FAITHFULNESS_PROMPT, {
            contexts: contextsString,
            answer: input.answer,
          })
        : Promise.resolve({ score: 1.0, reasoning: 'Context yok, varsayılan skor' }),
      
      // Answer Relevancy
      calculateSingleMetric(ANSWER_RELEVANCY_PROMPT, {
        question: input.question,
        answer: input.answer,
      }),
      
      // Answer Correctness - ground truth varsa hesapla
      input.groundTruth
        ? calculateSingleMetric(ANSWER_CORRECTNESS_PROMPT, {
            groundTruth: input.groundTruth,
            answer: input.answer,
          })
        : Promise.resolve({ score: 0.5, reasoning: 'Ground truth yok, varsayılan skor' }),
      
      // Context Precision - context varsa hesapla
      input.contexts.length > 0
        ? calculateSingleMetric(CONTEXT_PRECISION_PROMPT, {
            question: input.question,
            contexts: contextsString,
          })
        : Promise.resolve({ score: 1.0, reasoning: 'Context yok, varsayılan skor' }),
      
      // Context Recall - hem ground truth hem context varsa hesapla
      input.groundTruth && input.contexts.length > 0
        ? calculateSingleMetric(CONTEXT_RECALL_PROMPT, {
            groundTruth: input.groundTruth,
            contexts: contextsString,
          })
        : Promise.resolve({ score: 0.5, reasoning: 'Ground truth veya context yok, varsayılan skor' }),
    ]);

    // Overall score hesapla (ağırlıklı ortalama)
    const weights = DEFAULT_EVALUATION_CONFIG.metricWeights;
    const overallScore = 
      contextPrecisionResult.score * weights.contextPrecision +
      contextRecallResult.score * weights.contextRecall +
      faithfulnessResult.score * weights.faithfulness +
      answerRelevancyResult.score * weights.answerRelevancy +
      answerCorrectnessResult.score * weights.answerCorrectness;

    // Metrikleri oluştur
    const metrics: RagasMetrics = {
      contextPrecision: contextPrecisionResult.score,
      contextRecall: contextRecallResult.score,
      faithfulness: faithfulnessResult.score,
      answerRelevancy: answerRelevancyResult.score,
      answerCorrectness: answerCorrectnessResult.score,
      overallScore: Math.round(overallScore * 10000) / 10000, // 4 ondalık
    };

    // Maliyet tahmini (5 API çağrısı)
    // Her çağrı ortalama 500 input + 100 output token
    const estimatedTokens = 5 * (500 + 100);
    const estimatedCost = 
      (estimatedTokens * 0.8 / 1000) * METRICS_CONFIG.inputCostPer1K +
      (estimatedTokens * 0.2 / 1000) * METRICS_CONFIG.outputCostPer1K;

    return {
      success: true,
      metrics,
      details: {
        contextPrecisionDetails: contextPrecisionResult.reasoning,
        faithfulnessDetails: faithfulnessResult.reasoning,
        answerRelevancyDetails: answerRelevancyResult.reasoning,
        answerCorrectnessDetails: answerCorrectnessResult.reasoning,
      },
      tokensUsed: estimatedTokens,
      cost: estimatedCost,
    };

  } catch (error: any) {
    console.error('[calculateAllMetrics] Hata:', error);
    
    return {
      success: false,
      error: error.message || 'Metrik hesaplama başarısız',
    };
  }
}

// ============================================================================
// YARDIMCI FONKSİYONLAR
// ============================================================================

/**
 * Metrik skorunu kategorize et
 * 
 * @param score - 0-1 arası skor
 * @returns Kategori string'i
 */
export function categorizeScore(score: number): 'excellent' | 'good' | 'fair' | 'poor' {
  if (score >= 0.8) return 'excellent';
  if (score >= 0.6) return 'good';
  if (score >= 0.4) return 'fair';
  return 'poor';
}

/**
 * Metrik skorunu renk koduna çevir
 * 
 * @param score - 0-1 arası skor
 * @returns Tailwind renk sınıfı
 */
export function scoreToColor(score: number): string {
  if (score >= 0.8) return 'text-green-500';
  if (score >= 0.6) return 'text-blue-500';
  if (score >= 0.4) return 'text-yellow-500';
  return 'text-red-500';
}

/**
 * Metrik adını Türkçeye çevir
 * 
 * @param metricName - İngilizce metrik adı
 * @returns Türkçe açıklama
 */
export function translateMetricName(metricName: keyof RagasMetrics): string {
  const translations: Record<keyof RagasMetrics, string> = {
    contextPrecision: 'Bağlam Hassasiyeti',
    contextRecall: 'Bağlam Kapsamı',
    faithfulness: 'Kaynak Sadakati',
    answerRelevancy: 'Cevap Alakalılığı',
    answerCorrectness: 'Cevap Doğruluğu',
    overallScore: 'Genel Skor',
  };
  return translations[metricName] || metricName;
}

/**
 * Metrikleri özet string'e çevir
 * 
 * @param metrics - RAGAS metrikleri
 * @returns Özet string
 */
export function metricsToSummary(metrics: RagasMetrics): string {
  const category = categorizeScore(metrics.overallScore);
  const categoryText = {
    excellent: 'Mükemmel',
    good: 'İyi',
    fair: 'Orta',
    poor: 'Zayıf',
  };
  
  return `Genel Skor: ${(metrics.overallScore * 100).toFixed(1)}% (${categoryText[category]})
- Kaynak Sadakati: ${(metrics.faithfulness * 100).toFixed(1)}%
- Cevap Alakalılığı: ${(metrics.answerRelevancy * 100).toFixed(1)}%
- Cevap Doğruluğu: ${(metrics.answerCorrectness * 100).toFixed(1)}%`;
}
