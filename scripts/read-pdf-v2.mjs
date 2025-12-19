/**
 * PDF Content Reader Script using pdfjs-dist
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PDF_PATH = path.join(path.dirname(__dirname), 'Service_Guide_2024_preview.pdf');

async function extractTextFromPDF() {
  console.log('📄 Reading Service Guide 2024 PDF...\n');
  console.log('='.repeat(80));

  try {
    const data = new Uint8Array(fs.readFileSync(PDF_PATH));
    const pdf = await getDocument({ data }).promise;

    console.log(`\n📊 PDF METADATA:`);
    console.log('-'.repeat(40));
    console.log(`Total Pages: ${pdf.numPages}`);

    let fullText = '';
    
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      
      const pageText = textContent.items
        .map(item => item.str)
        .join(' ');
      
      fullText += `\n\n--- PAGE ${i} ---\n\n${pageText}`;
      
      console.log(`✓ Extracted page ${i}/${pdf.numPages}`);
    }

    console.log(`\nTotal Characters: ${fullText.length.toLocaleString()}`);
    console.log(`Estimated Tokens: ~${Math.ceil(fullText.length / 4).toLocaleString()}`);

    console.log('\n📝 FULL CONTENT:');
    console.log('='.repeat(80));
    console.log(fullText);
    console.log('='.repeat(80));

    // Write to file
    const outputPath = path.join(__dirname, 'pdf-content.txt');
    fs.writeFileSync(outputPath, fullText);
    console.log(`\n✅ Full content saved to: ${outputPath}`);

  } catch (error) {
    console.error('❌ Error reading PDF:', error);
  }
}

extractTextFromPDF();
