/**
 * Ground Truth Generator Module
 * 
 * Bu modül RAGAS değerlendirmesi için "ideal cevaplar" (ground truth) üretir.
 * Ground truth, RAG sisteminin ürettiği cevapları karşılaştırmak için
 * kullanılan referans cevaplardır.
 * 
 * ÖNEMLİ: Ground truth üretimi, RAG sisteminden bağımsız olarak yapılır.
 * AI'a sadece müşteri sorusu ve gerçek sipariş durumu verilir,
 * RAG'ın getirdiği dökümanlar verilmez.
 * 
 * Strateji:
 * 1. Mail tablosundan müşteri sorusu al
 * 2. Orders tablosundan gerçek sipariş durumunu al (varsa)
 * 3. GPT-4o-mini'ye "ideal müşteri temsilcisi cevabı üret" de
 * 4. Üretilen cevabı ground_truth olarak kaydet
 * 
 * @module lib/ai/evaluation/ground-truth-generator
 */

import { openai, rateLimiter, AI_MODELS } from '../openai-client';
import { 
  GroundTruthInput, 
  GroundTruthGenerationResult,
  RawMailData,
} from './types';

// ============================================================================
// KONFİGÜRASYON
// ============================================================================

/**
 * Ground Truth üretimi için model ayarları
 */
const GROUND_TRUTH_CONFIG = {
  model: AI_MODELS.FAST,          // gpt-4o-mini (maliyet optimize)
  temperature: 0.3,               // Düşük: tutarlı cevaplar için
  maxTokens: 500,                 // Orta uzunlukta cevaplar
  // Token başına maliyet (gpt-4o-mini)
  inputCostPer1K: 0.00015,
  outputCostPer1K: 0.0006,
};

// ============================================================================
// PROMPT TEMPLATES
// ============================================================================

/**
 * Ground Truth üretimi için sistem prompt'u
 * Bu prompt, AI'ın ideal bir müşteri temsilcisi gibi davranmasını sağlar
 */
const GROUND_TRUTH_SYSTEM_PROMPT = `You are an experienced customer service representative at NovaLogistics.
Your task is to generate ideal answers to customer questions.

ANSWER WRITING RULES:
1. Be professional and polite
2. Give short and concise answers (2-4 sentences ideal)
3. Answer based on real data
4. Don't make things up; tell the customer you can help them
5. Guide the customer (tell them how to proceed)

ANSWER FORMAT:
- Start with greeting (optional, if situation requires)
- Give clear answer to the question
- Provide additional information or next steps if necessary`;

/**
 * Build user prompt for ground truth generation
 * @param input - Required data for ground truth
 * @returns Formatted prompt
 */
function buildGroundTruthPrompt(input: GroundTruthInput): string {
  let prompt = `CUSTOMER INFORMATION:
- Name: ${input.customerName}
- Sentiment: ${input.sentiment || 'Unknown'}
- Priority: ${input.priority || 'Normal'}

CUSTOMER QUESTION:
"${input.question}"`;

  // Add order information if available
  if (input.orderStatus) {
    prompt += `

REAL ORDER STATUS (From System):
- Order No: ${input.orderStatus.orderId}
- Status: ${input.orderStatus.status}
- Description: ${input.orderStatus.statusDescription}
- Tracking No: ${input.orderStatus.trackingNumber || 'Not assigned yet'}`;
  }

  prompt += `

TASK: Write an ideal customer service representative response to this customer question.
The response should be professional, concise, and helpful.

IDEAL RESPONSE:`;

  return prompt;
}

// ============================================================================
// GROUND TRUTH GENERATION
// ============================================================================

/**
 * Tek bir müşteri sorusu için ground truth üret
 * 
 * @param input - Ground truth için gerekli veriler
 * @returns Ground truth üretim sonucu
 * 
 * @example
 * ```typescript
 * const result = await generateGroundTruth({
 *   question: "Kargom nerede?",
 *   customerName: "Ahmet Yılmaz",
 *   sentiment: "angry",
 *   priority: "high",
 *   orderStatus: {
 *     orderId: "ORD-12345",
 *     status: "IN_TRANSIT",
 *     statusDescription: "Kargo dağıtıma çıktı",
 *     trackingNumber: "TRK-789"
 *   }
 * });
 * // result.groundTruth = "Merhaba Ahmet Bey, siparişiniz şu an dağıtımda..."
 * ```
 */
export async function generateGroundTruth(
  input: GroundTruthInput
): Promise<GroundTruthGenerationResult> {
  const startTime = Date.now();
  
  try {
    // Input validation
    if (!input.question || input.question.trim().length === 0) {
      return {
        success: false,
        error: 'Customer question cannot be empty',
      };
    }

    // Build prompt
    const userPrompt = buildGroundTruthPrompt(input);

    // OpenAI API çağrısı (rate limiting ile)
    const response = await rateLimiter(async () => {
      return openai.chat.completions.create({
        model: GROUND_TRUTH_CONFIG.model,
        messages: [
          { role: 'system', content: GROUND_TRUTH_SYSTEM_PROMPT },
          { role: 'user', content: userPrompt },
        ],
        temperature: GROUND_TRUTH_CONFIG.temperature,
        max_tokens: GROUND_TRUTH_CONFIG.maxTokens,
      });
    });

    // Response'u parse et
    const groundTruth = response.choices[0]?.message?.content?.trim();
    
    if (!groundTruth) {
      return {
        success: false,
        error: 'OpenAI boş cevap döndü',
      };
    }

    // Token kullanımı ve maliyet hesapla
    const inputTokens = response.usage?.prompt_tokens || 0;
    const outputTokens = response.usage?.completion_tokens || 0;
    const cost = 
      (inputTokens / 1000) * GROUND_TRUTH_CONFIG.inputCostPer1K +
      (outputTokens / 1000) * GROUND_TRUTH_CONFIG.outputCostPer1K;

    return {
      success: true,
      groundTruth,
      tokensUsed: inputTokens + outputTokens,
      cost,
    };

  } catch (error: any) {
    console.error('[generateGroundTruth] Hata:', error);
    
    return {
      success: false,
      error: error.message || 'Ground truth üretimi başarısız',
    };
  }
}

/**
 * Batch ground truth üretimi
 * Birden fazla mail için paralel olarak ground truth üretir
 * 
 * @param mails - Mail listesi
 * @param orderLookup - Mail ID'ye göre sipariş bilgisi çeken fonksiyon
 * @param concurrency - Paralel istek sayısı (varsayılan: 3)
 * @param onProgress - İlerleme callback'i
 * @returns Ground truth sonuçları
 */
export async function batchGenerateGroundTruths(
  mails: RawMailData[],
  orderLookup: (mailId: string) => Promise<GroundTruthInput['orderStatus'] | null>,
  concurrency: number = 3,
  onProgress?: (completed: number, total: number, currentMail: RawMailData) => void
): Promise<Map<string, GroundTruthGenerationResult>> {
  const results = new Map<string, GroundTruthGenerationResult>();
  
  // Concurrency control için basit bir implementasyon
  // p-limit yerine manuel kontrol (bağımlılık azaltmak için)
  const queue = [...mails];
  let completed = 0;
  const total = mails.length;
  
  // İşlemci fonksiyonu
  const processItem = async (mail: RawMailData): Promise<void> => {
    try {
      // Order bilgisini al (varsa)
      const orderStatus = await orderLookup(mail.id);
      
      // Ground truth üret
      const result = await generateGroundTruth({
        question: mail.message_text,
        customerName: mail.customer_name,
        sentiment: mail.ai_sentiment,
        priority: mail.ai_priority,
        orderStatus: orderStatus || undefined,
      });
      
      results.set(mail.id, result);
      
    } catch (error: any) {
      results.set(mail.id, {
        success: false,
        error: error.message || 'Bilinmeyen hata',
      });
    }
    
    completed++;
    onProgress?.(completed, total, mail);
  };
  
  // Paralel işleme (basit batch processing)
  for (let i = 0; i < queue.length; i += concurrency) {
    const batch = queue.slice(i, i + concurrency);
    await Promise.all(batch.map(processItem));
  }
  
  return results;
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Create GroundTruthInput from Mail
 * 
 * @param mail - Raw mail data
 * @param orderStatus - Optional order status
 * @returns Ready input for ground truth
 */
export function mailToGroundTruthInput(
  mail: RawMailData,
  orderStatus?: GroundTruthInput['orderStatus']
): GroundTruthInput {
  return {
    question: mail.message_text,
    customerName: mail.customer_name,
    sentiment: mail.ai_sentiment,
    priority: mail.ai_priority,
    orderStatus,
  };
}

/**
 * Check ground truth quality
 * Evaluate generated ground truth quality with simple heuristics
 * 
 * @param groundTruth - Generated ground truth
 * @returns Quality score (0-1) and warnings
 */
export function validateGroundTruth(groundTruth: string): {
  score: number;
  warnings: string[];
} {
  const warnings: string[] = [];
  let score = 1.0;
  
  // Empty check
  if (!groundTruth || groundTruth.trim().length === 0) {
    return { score: 0, warnings: ['Ground truth is empty'] };
  }
  
  // Minimum length check (too short answers may be low quality)
  if (groundTruth.length < 20) {
    score -= 0.3;
    warnings.push('Too short answer');
  }
  
  // Maximum length check (too long answers are also problematic)
  if (groundTruth.length > 1000) {
    score -= 0.2;
    warnings.push('Too long answer');
  }
  
  // Placeholder check
  const placeholders = /\[.*?\]|\{.*?\}|<.*?>/g;
  if (placeholders.test(groundTruth)) {
    score -= 0.3;
    warnings.push('Contains placeholders');
  }
  
  // "I don't know" or uncertain expressions
  const uncertainPatterns = /(I don't know|not sure|unfortunately no information|unable to|cannot provide)/gi;
  if (uncertainPatterns.test(groundTruth)) {
    score -= 0.1;
    warnings.push('Contains uncertain expressions');
  }
  
  return {
    score: Math.max(0, score),
    warnings,
  };
}
