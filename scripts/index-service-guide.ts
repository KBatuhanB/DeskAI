/**
 * Service Guide Indexing Script
 * 
 * Indexes the FedEx Service Guide 2024 content into the Supabase vector store.
 * This script should be run once during initial setup, and again whenever
 * the service guide content is updated.
 * 
 * Usage:
 *   npx tsx --env-file=.env.local scripts/index-service-guide.ts
 * 
 * Options:
 *   --dry-run    Preview chunks without inserting
 *   --force      Delete existing chunks before inserting
 *   --verbose    Show detailed progress
 * 
 * @module scripts/index-service-guide
 */

import { randomUUID } from 'crypto';
import {
  SERVICE_GUIDE_METADATA,
  SERVICE_GUIDE_SECTIONS,
  flattenContentForIndexing,
  getContentStats,
} from '../lib/ai/vector/service-guide-content';
import { generateEmbedding, generateEmbeddingsBatch, estimateTokenCount } from '../lib/ai/vector/embeddings';
import { insertChunksBatch, deleteDocumentChunks, getVectorStoreStats } from '../lib/ai/vector/vector-store';
import type { DocumentChunk, ChunkContentType, ChunkMetadata } from '../lib/ai/vector/types';

// ============================================================================
// CONFIGURATION
// ============================================================================

const CONFIG = {
  batchSize: 10,           // Process embeddings in batches
  delayBetweenBatches: 500, // ms delay to avoid rate limits
  maxTokensPerChunk: 800,  // Split chunks larger than this
  targetTokensPerChunk: 500,
  overlapTokens: 50,
};

// Parse command line arguments
const args = process.argv.slice(2);
const isDryRun = args.includes('--dry-run');
const forceReindex = args.includes('--force');
const verbose = args.includes('--verbose');

// ============================================================================
// CHUNK PREPARATION
// ============================================================================

/**
 * Split content into appropriately sized chunks
 */
function splitIntoChunks(
  content: string,
  maxTokens: number = CONFIG.maxTokensPerChunk
): string[] {
  const tokens = estimateTokenCount(content);
  
  if (tokens <= maxTokens) {
    return [content];
  }

  const chunks: string[] = [];
  const sentences = content.split(/(?<=[.!?])\s+/);
  let currentChunk = '';
  let currentTokens = 0;

  for (const sentence of sentences) {
    const sentenceTokens = estimateTokenCount(sentence);
    
    if (currentTokens + sentenceTokens > maxTokens && currentChunk) {
      chunks.push(currentChunk.trim());
      
      // Keep last sentence for overlap
      const lastSentenceMatch = currentChunk.match(/[^.!?]*[.!?]\s*$/);
      currentChunk = lastSentenceMatch ? lastSentenceMatch[0] + ' ' + sentence : sentence;
      currentTokens = estimateTokenCount(currentChunk);
    } else {
      currentChunk += (currentChunk ? ' ' : '') + sentence;
      currentTokens += sentenceTokens;
    }
  }

  if (currentChunk.trim()) {
    chunks.push(currentChunk.trim());
  }

  return chunks;
}

/**
 * Prepare document chunks from service guide content
 */
function prepareChunks(): DocumentChunk[] {
  const flatContent = flattenContentForIndexing();
  const chunks: DocumentChunk[] = [];
  let sequenceNumber = 0;

  console.log(`\n📄 Processing ${flatContent.length} content sections...`);

  for (const item of flatContent) {
    // Determine content type based on section category
    let contentType: ChunkContentType = 'TEXT';
    if (item.category === 'PROHIBITED_ITEMS') contentType = 'LIST';
    if (item.category === 'CONTACT_INFO') contentType = 'TABLE';

    // Split large content into smaller chunks
    const contentChunks = splitIntoChunks(item.content);

    for (let i = 0; i < contentChunks.length; i++) {
      const chunkContent = contentChunks[i];
      const tokenCount = estimateTokenCount(chunkContent);

      // Build ChunkMetadata compatible with types.ts
      const metadata: ChunkMetadata = {
        category: item.category,
        subcategory: item.subsectionLabel || undefined,
        keywords: item.keywords,
        hasPricingInfo: item.category === 'DUTIES_TAXES' || item.category === 'SURCHARGES',
        hasZoneInfo: item.category === 'INTERNATIONAL_CONNECT' || item.category === 'INTERNATIONAL_GROUND',
        hasLegalInfo: item.category === 'LIABILITY' || item.category === 'RESTRICTIONS',
        hasTableData: contentType === 'TABLE',
        language: 'en',
        importanceScore: 8, // Service Guide content is important
        serviceTypes: [],
      };

      const chunk: DocumentChunk = {
        id: randomUUID(),
        documentId: SERVICE_GUIDE_METADATA.documentId,
        documentName: SERVICE_GUIDE_METADATA.documentName,
        pageNumber: item.pageNumber,
        sectionName: item.sectionTitle + (item.subsectionLabel ? ` - ${item.subsectionLabel}` : ''),
        content: chunkContent,
        contentType,
        tokenCount,
        sequenceNumber: sequenceNumber++,
        createdAt: new Date(),
        metadata,
      };

      chunks.push(chunk);

      if (verbose) {
        console.log(`  ✓ ${item.sectionTitle}${item.subsectionLabel ? ` [${item.subsectionLabel}]` : ''} - ${tokenCount} tokens`);
      }
    }
  }

  return chunks;
}

// ============================================================================
// MAIN INDEXING FUNCTION
// ============================================================================

async function indexServiceGuide() {
  console.log('═'.repeat(70));
  console.log('  SERVICE GUIDE INDEXING SCRIPT');
  console.log('  FedEx Service Guide 2024 → Supabase Vector Store');
  console.log('═'.repeat(70));

  // Show content statistics
  const stats = getContentStats();
  console.log('\n📊 Content Statistics:');
  console.log(`   Sections: ${stats.totalSections}`);
  console.log(`   Subsections: ${stats.totalSubsections}`);
  console.log(`   Total Characters: ${stats.totalCharacters.toLocaleString()}`);
  console.log(`   Estimated Tokens: ~${stats.estimatedTokens.toLocaleString()}`);

  // Prepare chunks
  const chunks = prepareChunks();
  console.log(`\n📦 Prepared ${chunks.length} chunks for indexing`);

  // Calculate totals
  const totalTokens = chunks.reduce((sum, c) => sum + c.tokenCount, 0);
  const avgTokens = Math.round(totalTokens / chunks.length);
  console.log(`   Total Tokens: ${totalTokens.toLocaleString()}`);
  console.log(`   Average Chunk Size: ${avgTokens} tokens`);

  // Dry run - just show preview
  if (isDryRun) {
    console.log('\n🔍 DRY RUN MODE - No changes will be made');
    console.log('\nChunk Preview (first 5):');
    chunks.slice(0, 5).forEach((chunk, i) => {
      console.log(`\n--- Chunk ${i + 1} ---`);
      console.log(`Section: ${chunk.sectionName}`);
      console.log(`Type: ${chunk.contentType}`);
      console.log(`Tokens: ${chunk.tokenCount}`);
      console.log(`Content (first 200 chars): ${chunk.content.substring(0, 200)}...`);
    });

    console.log('\n✅ Dry run complete. Run without --dry-run to insert chunks.');
    return;
  }

  // Force reindex - delete existing chunks first
  if (forceReindex) {
    console.log('\n🗑️  Force reindex enabled - deleting existing chunks...');
    try {
      await deleteDocumentChunks(SERVICE_GUIDE_METADATA.documentId);
      console.log('   ✓ Existing chunks deleted');
    } catch (error) {
      console.error('   ⚠️ Failed to delete existing chunks:', error);
    }
  }

  // Insert chunks with embeddings
  console.log('\n📤 Inserting chunks into vector store...');
  console.log(`   Batch size: ${CONFIG.batchSize}`);
  console.log(`   Generating embeddings: Yes\n`);

  const startTime = Date.now();

  try {
    const result = await insertChunksBatch(chunks, true);
    
    const duration = ((Date.now() - startTime) / 1000).toFixed(2);
    
    console.log('\n═'.repeat(70));
    console.log('  INDEXING COMPLETE');
    console.log('═'.repeat(70));
    console.log(`\n✅ Success: ${result.successCount} chunks inserted`);
    
    if (result.failedCount > 0) {
      console.log(`❌ Failed: ${result.failedCount} chunks`);
      if (result.errors.length > 0) {
        console.log('\nErrors:');
        result.errors.forEach(err => console.log(`   - ${err}`));
      }
    }

    console.log(`\n⏱️  Duration: ${duration} seconds`);

    // Estimate embedding cost
    const embeddingCost = (totalTokens / 1000000) * 0.02; // $0.02 per 1M tokens
    console.log(`💰 Estimated Embedding Cost: $${embeddingCost.toFixed(4)}`);

    // Show final store stats
    console.log('\n📈 Vector Store Statistics:');
    const storeStats = await getVectorStoreStats();
    console.log(`   Total Chunks: ${storeStats.totalChunks}`);
    console.log(`   Total Documents: ${storeStats.totalDocuments}`);

  } catch (error) {
    console.error('\n❌ Indexing failed:', error);
    process.exit(1);
  }
}

// ============================================================================
// RUN SCRIPT
// ============================================================================

indexServiceGuide().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
