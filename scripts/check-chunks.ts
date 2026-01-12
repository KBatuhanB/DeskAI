/**
 * Quick chunk checker
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

async function checkChunks() {
  const supabase = createClient(supabaseUrl, supabaseKey);
  
  console.log('\n=== CHUNK ANALİZİ ===\n');
  
  // Get sample chunks
  const { data, error } = await supabase
    .from('document_chunks')
    .select('id, content, embedding, metadata, section_name')
    .limit(3);
  
  if (error) {
    console.error('❌ Error:', error.message);
    return;
  }
  
  console.log(`📦 Total sample: ${data.length} chunks\n`);
  
  data.forEach((chunk, i) => {
    console.log(`Chunk ${i + 1}:`);
    console.log(`  ID: ${chunk.id}`);
    console.log(`  Section: ${chunk.section_name || 'N/A'}`);
    console.log(`  Content (first 150 char): ${chunk.content.substring(0, 150)}...`);
    console.log(`  Embedding: ${chunk.embedding ? '✅ EXISTS' : '❌ MISSING'}`);
    
    if (chunk.embedding) {
      const embStr = chunk.embedding.toString();
      console.log(`  Embedding format: ${embStr.substring(0, 50)}...`);
      
      // Check if it's array or string
      if (embStr.startsWith('[')) {
        const parsed = JSON.parse(embStr);
        console.log(`  Embedding size: ${parsed.length}`);
      } else {
        console.log(`  ⚠️  Embedding is in string format!`);
      }
    }
    
    console.log(`  Metadata:`, chunk.metadata);
    console.log('');
  });
  
  // Now test manual similarity
  console.log('\n=== MANUAL SIMILARITY TEST ===\n');
  
  // Generate test embedding
  const { generateEmbedding } = await import('../lib/ai/vector/embeddings.js');
  const testQuery = 'damaged package return policy';
  console.log(`Query: "${testQuery}"`);
  
  const { embedding: queryEmbedding } = await generateEmbedding({
    text: testQuery,
    model: 'text-embedding-3-small'
  });
  
  console.log(`Query embedding size: ${queryEmbedding.length}`);
  
  // Try RPC with lower threshold
  const { data: results, error: searchError } = await supabase.rpc('match_documents', {
    query_embedding: queryEmbedding,
    match_threshold: 0.1,  // Very low threshold
    match_count: 5
  });
  
  if (searchError) {
    console.error('❌ Search error:', searchError.message);
  } else {
    console.log(`\n✅ ${results.length} results found (threshold: 0.1):\n`);
    
    results.forEach((r: any, i: number) => {
      console.log(`${i + 1}. Similarity: ${(r.similarity * 100).toFixed(1)}%`);
      console.log(`   Content: ${r.content.substring(0, 100)}...`);
      console.log('');
    });
  }
}

checkChunks().catch(console.error);
