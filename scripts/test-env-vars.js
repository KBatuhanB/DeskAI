/**
 * Environment Variables Test Script
 * 
 * Tests if all required environment variables are loaded correctly.
 * Run this to debug environment variable issues.
 * 
 * Usage: node scripts/test-env-vars.js
 */

const fs = require('fs');
const path = require('path');

// Manually load .env.local
const envPath = path.join(__dirname, '..', '.env.local');
const envContent = fs.readFileSync(envPath, 'utf8');
const envVars = {};

envContent.split('\n').forEach(line => {
  const match = line.match(/^([^=]+)=(.*)$/);
  if (match) {
    envVars[match[1].trim()] = match[2].trim();
  }
});

console.log('========================================');
console.log('Environment Variables Test');
console.log('========================================\n');

// Test required variables
const requiredVars = [
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
  'OPENAI_API_KEY',
];

let allPresent = true;

requiredVars.forEach(varName => {
  const value = envVars[varName];
  const status = value ? '✅ LOADED' : '❌ MISSING';
  const preview = value ? `${value.substring(0, 20)}... (length: ${value.length})` : 'NOT FOUND';
  
  console.log(`${status} ${varName}`);
  console.log(`       ${preview}\n`);
  
  if (!value) allPresent = false;
});

console.log('========================================');
if (allPresent) {
  console.log('✅ All required environment variables are in .env.local!');
  console.log('⚠️  But they need to be loaded into Next.js server.');
  console.log('⚠️  Please RESTART the development server (npm run dev)');
} else {
  console.log('❌ Some environment variables are missing from .env.local!');
  console.log('❌ Please check your .env.local file.');
}
console.log('========================================');

process.exit(allPresent ? 0 : 1);
