/**
 * Entity Extractor Test Script
 * 
 * Tests the entity extraction functionality with various input formats.
 * Run with: npx tsx scripts/test-entity-extractor.ts
 */

import { extractEntities } from '../lib/ai/entity-extractor';

// Test cases
const testMessages = [
  'Item arrived late — can I get a partial refund for delay? ORD-11011',
  'My order #ORD-12345 has not arrived yet',
  'order number 12345 where is it?',
  'Where is my order 123456789?',
  'Order ORD_54321 tracking number AB123456789TR',
  'When will my package arrive? ORD11011',
  'I ordered on 15/01/2024 and still waiting',
];

console.log('='.repeat(60));
console.log('ENTITY EXTRACTOR TEST');
console.log('='.repeat(60));
console.log('');

for (const message of testMessages) {
  console.log(`Input: "${message}"`);
  console.log('-'.repeat(50));
  
  const result = extractEntities(message);
  
  if (result.entities.length > 0) {
    console.log('✅ Entities found:');
    for (const entity of result.entities) {
      console.log(`   - ${entity.type}: "${entity.value}" → "${entity.normalizedValue}" (${entity.confidenceLevel})`);
    }
    if (result.primaryOrderId) {
      console.log(`   📦 Primary Order ID: ${result.primaryOrderId}`);
    }
  } else {
    console.log('❌ No entities found');
  }
  
  console.log('');
}

console.log('='.repeat(60));
console.log('TEST COMPLETE');
console.log('='.repeat(60));
