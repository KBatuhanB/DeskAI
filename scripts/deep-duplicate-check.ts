/**
 * Deep duplicate check - compares actual content
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

async function deepDuplicateCheck() {
  const supabase = createClient(supabaseUrl, supabaseKey);

  console.log('='.repeat(80));
  console.log('DEEP DUPLICATE CHECK - COMPARING ACTUAL CONTENT');
  console.log('='.repeat(80));

  // Get all chunks with full content
  const { data: chunks, error } = await supabase
    .from('document_chunks')
    .select('id, section_name, page_number, sequence_number, content')
    .order('sequence_number');

  if (error) {
    console.error('Error:', error);
    return;
  }

  console.log(`\nTotal chunks: ${chunks.length}\n`);

  // Create content hash map
  const contentHashes = new Map<string, any[]>();

  for (const chunk of chunks) {
    // Use full content as key (trimmed)
    const contentKey = chunk.content.trim();
    
    if (!contentHashes.has(contentKey)) {
      contentHashes.set(contentKey, []);
    }
    contentHashes.get(contentKey)!.push(chunk);
  }

  // Find exact duplicates
  console.log('EXACT CONTENT DUPLICATES:');
  console.log('-'.repeat(80));

  let foundDuplicates = false;
  const toDelete: string[] = [];

  for (const [content, matchingChunks] of contentHashes) {
    if (matchingChunks.length > 1) {
      foundDuplicates = true;
      console.log(`\n🔴 EXACT DUPLICATE (${matchingChunks.length} copies):`);
      console.log(`   Content (first 100 chars): "${content.substring(0, 100)}..."`);
      console.log(`   Content length: ${content.length} chars`);
      
      matchingChunks.forEach((chunk, idx) => {
        console.log(`   ${idx + 1}. ID: ${chunk.id}`);
        console.log(`      Section: ${chunk.section_name}`);
        console.log(`      Page: ${chunk.page_number}`);
        console.log(`      Seq: ${chunk.sequence_number}`);
        
        // Mark all but first for deletion
        if (idx > 0) {
          toDelete.push(chunk.id);
        }
      });
    }
  }

  if (!foundDuplicates) {
    console.log('\n✅ No exact content duplicates found!');
    console.log('\nThe problem must be in the SEARCH or ASSEMBLY phase, not in the database.');
    return;
  }

  // Delete duplicates
  console.log(`\n${'='.repeat(80)}`);
  console.log(`Deleting ${toDelete.length} duplicate chunks...`);

  for (const id of toDelete) {
    const { error: deleteError } = await supabase
      .from('document_chunks')
      .delete()
      .eq('id', id);

    if (deleteError) {
      console.error(`   ❌ Failed: ${id}`, deleteError);
    } else {
      console.log(`   ✅ Deleted: ${id}`);
    }
  }

  // Verify
  const { count } = await supabase
    .from('document_chunks')
    .select('*', { count: 'exact', head: true });

  console.log(`\n✅ Cleanup complete! Remaining chunks: ${count}`);
}

deepDuplicateCheck().catch(console.error);
