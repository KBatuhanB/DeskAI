/**
 * RAGAS verilerini Supabase'den çekip analiz eden script
 * Çalıştırma: npx tsx scripts/fetch-ragas-data.ts
 */

import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';

// .env.local dosyasını manuel olarak oku
const envPath = path.join(__dirname, '..', '.env.local');
const envContent = fs.readFileSync(envPath, 'utf-8');
const envVars: Record<string, string> = {};
envContent.split('\n').forEach(line => {
  const [key, ...valueParts] = line.split('=');
  if (key && valueParts.length > 0) {
    envVars[key.trim()] = valueParts.join('=').trim();
  }
});

const supabase = createClient(
  envVars.NEXT_PUBLIC_SUPABASE_URL,
  envVars.SUPABASE_SERVICE_ROLE_KEY
);

async function fetchData() {
  console.log('Fetching data from Supabase...\n');
  
  // Test cases
  const { data: testCases, error: e1 } = await supabase
    .from('evaluation_test_cases')
    .select('id, question, ground_truth, category, order_id')
    .order('category');
  
  if (e1) {
    console.error('Test cases error:', e1);
    return;
  }
  
  // Results (en son olanlar - unique question bazında)
  const { data: results, error: e2 } = await supabase
    .from('evaluation_results')
    .select('question, rag_answer, ground_truth, faithfulness, answer_relevancy, context_precision, context_recall, overall_score, created_at')
    .order('created_at', { ascending: false });
  
  if (e2) {
    console.error('Results error:', e2);
    return;
  }
  
  // Unique question bazında en son sonuçları al
  const uniqueResults = new Map<string, any>();
  results?.forEach(r => {
    const key = r.question?.trim().toLowerCase();
    if (key && !uniqueResults.has(key)) {
      uniqueResults.set(key, r);
    }
  });
  
  console.log('='.repeat(80));
  console.log('TEST CASES VE SONUÇLAR ANALİZİ');
  console.log('='.repeat(80));
  console.log(`Toplam Test Case: ${testCases?.length || 0}`);
  console.log(`Toplam Unique Sonuç: ${uniqueResults.size}`);
  console.log('='.repeat(80));
  
  // Her test case için sonuçları eşleştir ve analiz et
  testCases?.forEach((tc, index) => {
    const questionKey = tc.question?.trim().toLowerCase();
    const result = uniqueResults.get(questionKey);
    
    console.log(`\n${'─'.repeat(80)}`);
    console.log(`TEST #${index + 1} | Kategori: ${tc.category.toUpperCase()} | Order: ${tc.order_id || 'N/A'}`);
    console.log(`${'─'.repeat(80)}`);
    
    console.log('\n📝 SORU (Customer Message):');
    console.log(tc.question);
    
    console.log('\n✅ GROUND TRUTH (Beklenen Cevap):');
    console.log(tc.ground_truth);
    
    if (result) {
      console.log('\n🤖 RAG CEVABI (Sistem Cevabı):');
      console.log(result.rag_answer);
      
      console.log('\n📊 METRIKLER:');
      console.log(`   Faithfulness:      ${(result.faithfulness * 100).toFixed(1)}%`);
      console.log(`   Answer Relevancy:  ${(result.answer_relevancy * 100).toFixed(1)}%`);
      console.log(`   Context Precision: ${(result.context_precision * 100).toFixed(1)}%`);
      console.log(`   Context Recall:    ${(result.context_recall * 100).toFixed(1)}%`);
      console.log(`   OVERALL SCORE:     ${(result.overall_score * 100).toFixed(1)}%`);
      
      // Düşük skor analizi
      if (result.overall_score < 0.6) {
        console.log('\n⚠️  DÜŞÜK SKOR - İNCELEME GEREKLİ');
      }
    } else {
      console.log('\n❌ SONUÇ BULUNAMADI (Henüz test edilmemiş)');
    }
  });
  
  // Genel istatistikler
  console.log(`\n${'='.repeat(80)}`);
  console.log('GENEL İSTATİSTİKLER');
  console.log('='.repeat(80));
  
  const allResults = Array.from(uniqueResults.values());
  if (allResults.length > 0) {
    const avgFaithfulness = allResults.reduce((sum, r) => sum + r.faithfulness, 0) / allResults.length;
    const avgRelevancy = allResults.reduce((sum, r) => sum + r.answer_relevancy, 0) / allResults.length;
    const avgPrecision = allResults.reduce((sum, r) => sum + r.context_precision, 0) / allResults.length;
    const avgRecall = allResults.reduce((sum, r) => sum + r.context_recall, 0) / allResults.length;
    const avgOverall = allResults.reduce((sum, r) => sum + r.overall_score, 0) / allResults.length;
    
    console.log(`Ortalama Faithfulness:      ${(avgFaithfulness * 100).toFixed(1)}%`);
    console.log(`Ortalama Answer Relevancy:  ${(avgRelevancy * 100).toFixed(1)}%`);
    console.log(`Ortalama Context Precision: ${(avgPrecision * 100).toFixed(1)}%`);
    console.log(`Ortalama Context Recall:    ${(avgRecall * 100).toFixed(1)}%`);
    console.log(`Ortalama OVERALL:           ${(avgOverall * 100).toFixed(1)}%`);
    
    const passed = allResults.filter(r => r.overall_score >= 0.6).length;
    const failed = allResults.filter(r => r.overall_score < 0.6).length;
    console.log(`\nPassed (≥60%): ${passed}`);
    console.log(`Failed (<60%): ${failed}`);
  }
}

fetchData().catch(console.error);
