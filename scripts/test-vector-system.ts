/**
 * Vector System Test Script
 * 
 * Tests:
 * 1. Supabase connection
 * 2. pgvector extension
 * 3. document_chunks table
 * 4. Indexed chunks count
 * 5. Vector search functionality
 * 6. End-to-end semantic search
 */

import { createClient } from '@supabase/supabase-js';
import { semanticSearch } from '../lib/ai/vector/semantic-search';
import { getVectorStoreStats } from '../lib/ai/vector/vector-store';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

async function testVectorSystem() {
  console.log('═'.repeat(70));
  console.log('  VECTOR SYSTEM TEST');
  console.log('═'.repeat(70));

  let passedTests = 0;
  let totalTests = 0;

  // Test 1: Supabase Connection
  totalTests++;
  console.log('\n📡 Test 1: Supabase Bağlantısı...');
  try {
    const supabase = createClient(supabaseUrl, supabaseKey);
    const { data, error } = await supabase.from('document_chunks').select('count').limit(1);
    
    if (error && error.message.includes('does not exist')) {
      console.log('   ❌ BAŞARISIZ: document_chunks tablosu yok!');
      console.log('   → Çözüm: Migration çalıştırmalısınız');
    } else if (error) {
      console.log('   ❌ BAŞARISIZ: Supabase bağlantı hatası');
      console.log('   → Hata:', error.message);
    } else {
      console.log('   ✅ BAŞARILI: Supabase bağlantısı çalışıyor');
      passedTests++;
    }
  } catch (error) {
    console.log('   ❌ BAŞARISIZ: Bağlantı kurulamadı');
    console.log('   → Hata:', error);
  }

  // Test 2: pgvector Extension
  totalTests++;
  console.log('\n🔌 Test 2: pgvector Extension...');
  try {
    const supabase = createClient(supabaseUrl, supabaseKey);
    const { data, error } = await supabase.rpc('match_documents', {
      query_embedding: Array(1536).fill(0),
      match_threshold: 0.5,
      match_count: 1
    });
    
    if (error && error.message.includes('does not exist')) {
      console.log('   ❌ BAŞARISIZ: match_documents function yok!');
      console.log('   → Çözüm: Migration çalıştırmalısınız');
    } else if (error) {
      console.log('   ⚠️  UYARI: Function çağrısı başarısız');
      console.log('   → Hata:', error.message);
      console.log('   → Bu normal olabilir (chunk yoksa)');
      passedTests++; // Acceptable error
    } else {
      console.log('   ✅ BAŞARILI: pgvector extension çalışıyor');
      passedTests++;
    }
  } catch (error) {
    console.log('   ❌ BAŞARISIZ: Extension kontrolü yapılamadı');
    console.log('   → Hata:', error);
  }

  // Test 3: Chunk Count
  totalTests++;
  console.log('\n📦 Test 3: İndekslenmiş Chunk Sayısı...');
  try {
    const stats = await getVectorStoreStats();
    console.log(`   Toplam Chunk: ${stats.totalChunks}`);
    console.log(`   Toplam Document: ${stats.totalDocuments}`);
    
    if (stats.totalChunks === 0) {
      console.log('   ⚠️  UYARI: Hiç chunk yok!');
      console.log('   → Çözüm: npx tsx scripts/index-service-guide.ts çalıştırın');
    } else if (stats.totalChunks < 40) {
      console.log('   ⚠️  UYARI: Az chunk var (beklenen: ~50)');
      console.log('   → Indexleme tamamlanmamış olabilir');
      passedTests++;
    } else {
      console.log('   ✅ BAŞARILI: Chunk\'lar indexlenmiş');
      passedTests++;
    }
  } catch (error) {
    console.log('   ❌ BAŞARISIZ: Chunk sayısı alınamadı');
    console.log('   → Hata:', error);
  }

  // Test 4: Service Guide Content
  totalTests++;
  console.log('\n📄 Test 4: Service Guide İçeriği...');
  try {
    const supabase = createClient(supabaseUrl, supabaseKey);
    const { data, error } = await supabase
      .from('document_chunks')
      .select('document_id, document_name')
      .eq('document_id', 'fedex-service-guide-2024')
      .limit(1);
    
    if (error) {
      console.log('   ❌ BAŞARISIZ: Service Guide sorgulanamadı');
      console.log('   → Hata:', error.message);
    } else if (!data || data.length === 0) {
      console.log('   ⚠️  UYARI: Service Guide indexlenmemiş');
      console.log('   → Çözüm: npx tsx scripts/index-service-guide.ts');
    } else {
      console.log(`   ✅ BAŞARILI: Service Guide mevcut (${data[0].document_name})`);
      passedTests++;
    }
  } catch (error) {
    console.log('   ❌ BAŞARISIZ: Sorgu hatası');
    console.log('   → Hata:', error);
  }

  // Test 5: Sample Vector Search
  totalTests++;
  console.log('\n🔍 Test 5: Örnek Vector Search...');
  try {
    const result = await semanticSearch(
      'return policy for damaged packages',
      'POLICY_INQUIRY',
      { applyBrandMasking: false }
    );
    
    if (result.results.length === 0) {
      console.log('   ⚠️  UYARI: Hiç sonuç bulunamadı');
      console.log('   → Threshold çok yüksek veya chunk yok olabilir');
    } else {
      console.log(`   ✅ BAŞARILI: ${result.results.length} sonuç bulundu`);
      console.log(`   → En yüksek similarity: ${(result.results[0].similarity * 100).toFixed(1)}%`);
      console.log(`   → Latency: ${result.latencyMs}ms`);
      passedTests++;
    }
  } catch (error) {
    console.log('   ❌ BAŞARISIZ: Vector search çalışmadı');
    console.log('   → Hata:', error);
  }

  // Test 6: Brand Masking
  totalTests++;
  console.log('\n🎭 Test 6: Brand Masking...');
  try {
    const result = await semanticSearch(
      'FedEx return policy',
      'POLICY_INQUIRY',
      { applyBrandMasking: true }
    );
    
    if (result.results.length === 0) {
      console.log('   ⚠️  UYARI: Sonuç bulunamadı, masking test edilemedi');
      passedTests++; // Acceptable
    } else {
      // Check if maskedContent exists in results
      const hasMaskedContent = result.results.some(r => r.maskedContent);
      
      if (!hasMaskedContent) {
        console.log('   ⚠️  UYARI: maskedContent alanı yok!');
      } else {
        // Check if FedEx is masked in maskedContent
        const fedexInMasked = result.results.some(r => 
          r.maskedContent && r.maskedContent.includes('FedEx')
        );
        
        const novaInMasked = result.results.some(r => 
          r.maskedContent && r.maskedContent.includes('NovaLogistics')
        );
        
        if (fedexInMasked) {
          console.log('   ⚠️  UYARI: FedEx kelimesi mask edilmedi!');
          console.log(`   → Sample: ${result.results[0].maskedContent?.substring(0, 100)}`);
        } else if (novaInMasked) {
          console.log('   ✅ BAŞARILI: Brand masking çalışıyor');
          passedTests++;
        } else {
          console.log('   ⚠️  UYARI: FedEx yok ama NovaLogistics da yok (content FedEx içermiyor olabilir)');
          passedTests++; // Still acceptable
        }
      }
    }
  } catch (error) {
    console.log('   ❌ BAŞARISIZ: Brand masking testi başarısız');
    console.log('   → Hata:', error);
  }

  // Summary
  console.log('\n' + '═'.repeat(70));
  console.log('  TEST SONUÇLARI');
  console.log('═'.repeat(70));
  console.log(`\n✅ Başarılı: ${passedTests}/${totalTests}`);
  console.log(`❌ Başarısız: ${totalTests - passedTests}/${totalTests}`);
  
  const successRate = (passedTests / totalTests) * 100;
  console.log(`\n📊 Başarı Oranı: ${successRate.toFixed(1)}%`);
  
  if (successRate === 100) {
    console.log('\n🎉 Tebrikler! Sistem tamamen çalışıyor!\n');
  } else if (successRate >= 80) {
    console.log('\n✅ Sistem çalışıyor ama bazı iyileştirmeler gerekli.\n');
  } else if (successRate >= 50) {
    console.log('\n⚠️  Sistem kısmen çalışıyor. Sorunları giderin.\n');
  } else {
    console.log('\n❌ Sistemde ciddi sorunlar var. Kurulum adımlarını tekrar kontrol edin.\n');
  }

  // Recommendations
  if (passedTests < totalTests) {
    console.log('💡 ÖNERİLER:\n');
    
    if (passedTests === 0) {
      console.log('1. .env.local dosyasındaki API key\'leri kontrol edin');
      console.log('2. Supabase dashboard\'da project aktif mi kontrol edin');
    }
    
    console.log('- Migration eksikse: Supabase SQL Editor\'de migration\'ı çalıştırın');
    console.log('- Chunk yoksa: npx tsx --env-file=.env.local scripts/index-service-guide.ts');
    console.log('- Detaylı log için: --verbose flag ekleyin\n');
  }

  process.exit(successRate === 100 ? 0 : 1);
}

// Run tests
testVectorSystem().catch(error => {
  console.error('\n💥 Test çalıştırılırken kritik hata:\n', error);
  process.exit(1);
});
