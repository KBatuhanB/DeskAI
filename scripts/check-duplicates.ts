/**
 * Check for duplicate chunks in the database
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

async function checkDuplicates() {
  const supabase = createClient(supabaseUrl, supabaseKey);

  console.log('='.repeat(80));
  console.log('CHECKING FOR DUPLICATE CHUNKS IN DATABASE');
  console.log('='.repeat(80));

  // Get all chunks
  const { data: chunks, error } = await supabase
    .from('document_chunks')
    .select('id, document_id, section_name, page_number, sequence_number, content')
    .order('sequence_number');

  if (error) {
    console.error('Error fetching chunks:', error);
    return;
  }

  console.log(`\nTotal chunks in database: ${chunks.length}\n`);

  // Check for duplicates by content hash
  const contentMap = new Map<string, any[]>();
  
  for (const chunk of chunks) {
    // Create a content signature (first 100 chars + length)
    const signature = `${chunk.content.substring(0, 100)}|${chunk.content.length}`;
    
    if (!contentMap.has(signature)) {
      contentMap.set(signature, []);
    }
    contentMap.get(signature)!.push(chunk);
  }

  // Find duplicates
  console.log('DUPLICATE ANALYSIS:');
  console.log('-'.repeat(80));
  
  let duplicateCount = 0;
  const duplicateIds: string[] = [];

  for (const [signature, chunks] of contentMap) {
    if (chunks.length > 1) {
      duplicateCount++;
      console.log(`\n🔴 DUPLICATE FOUND (${chunks.length} copies):`);
      console.log(`   Content preview: "${signature.substring(0, 80)}..."`);
      
      for (const chunk of chunks) {
        console.log(`   - ID: ${chunk.id}`);
        console.log(`     Section: ${chunk.section_name}`);
        console.log(`     Page: ${chunk.page_number}`);
        console.log(`     Sequence: ${chunk.sequence_number}`);
        
        // Keep the first one, mark others for deletion
        if (chunks.indexOf(chunk) > 0) {
          duplicateIds.push(chunk.id);
        }
      }
    }
  }

  if (duplicateCount === 0) {
    console.log('\n✅ No duplicates found in database!');
  } else {
    console.log('\n' + '='.repeat(80));
    console.log(`SUMMARY: Found ${duplicateCount} duplicate groups`);
    console.log(`Total chunks to remove: ${duplicateIds.length}`);
    console.log('='.repeat(80));

    // Ask to delete
    console.log('\nDuplicate IDs to delete:');
    console.log(duplicateIds);

    // Delete duplicates
    console.log('\n🗑️  Deleting duplicates...');
    
    for (const id of duplicateIds) {
      const { error: deleteError } = await supabase
        .from('document_chunks')
        .delete()
        .eq('id', id);
      
      if (deleteError) {
        console.error(`   Failed to delete ${id}:`, deleteError);
      } else {
        console.log(`   ✅ Deleted: ${id}`);
      }
    }

    console.log('\n✅ Duplicate cleanup complete!');
    
    // Verify
    const { count } = await supabase
      .from('document_chunks')
      .select('*', { count: 'exact', head: true });
    
    console.log(`\nRemaining chunks: ${count}`);
  }

  // Also check for same section_name appearing multiple times
  console.log('\n' + '='.repeat(80));
  console.log('SECTION ANALYSIS:');
  console.log('-'.repeat(80));

  const sectionMap = new Map<string, number>();
  for (const chunk of chunks) {
    const key = chunk.section_name || 'no-section';
    sectionMap.set(key, (sectionMap.get(key) || 0) + 1);
  }

  for (const [section, count] of sectionMap) {
    if (count > 1) {
      console.log(`   ${section}: ${count} chunks`);
    }
  }
}

checkDuplicates().catch(console.error);
