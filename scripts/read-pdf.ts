/**
 * PDF Content Reader Script
 * 
 * Reads and analyzes the Service Guide 2024 PDF to understand its structure
 * for optimal chunking and indexing in the semantic search system.
 */

const fs = require('fs');
const path = require('path');
const pdf = require('pdf-parse');

const PDF_PATH = path.join(process.cwd(), 'Service_Guide_2024_preview.pdf');

async function analyzePDF() {
  console.log('📄 Reading Service Guide 2024 PDF...\n');
  console.log('=' .repeat(80));

  try {
    const dataBuffer = fs.readFileSync(PDF_PATH);
    const data = await pdf(dataBuffer);

    console.log('\n📊 PDF METADATA:');
    console.log('-'.repeat(40));
    console.log(`Total Pages: ${data.numpages}`);
    console.log(`Total Characters: ${data.text.length.toLocaleString()}`);
    console.log(`Estimated Tokens: ~${Math.ceil(data.text.length / 4).toLocaleString()}`);
    console.log(`PDF Version: ${data.version || 'Unknown'}`);

    console.log('\n📝 FULL CONTENT:');
    console.log('='.repeat(80));
    console.log(data.text);
    console.log('='.repeat(80));

    // Write to file for easier analysis
    const outputPath = path.join(process.cwd(), 'scripts', 'pdf-content.txt');
    fs.writeFileSync(outputPath, data.text);
    console.log(`\n✅ Full content saved to: ${outputPath}`);

  } catch (error) {
    console.error('❌ Error reading PDF:', error);
  }
}

analyzePDF();
