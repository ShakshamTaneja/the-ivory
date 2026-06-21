// Universal file text extractor — works in Electron AND browser
// Electron: uses pdf-parse via IPC (Node)
// Browser: uses pdfjs-dist (WASM)

import * as pdfjsLib from 'pdfjs-dist';
import mammoth from 'mammoth';

// Worker setup — load from CDN to avoid bundling issues
pdfjsLib.GlobalWorkerOptions.workerSrc =
  `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;

const ipc = window.ivory;

/**
 * Extract text from a file path (Electron) or File object (browser)
 * Returns: { text, type, pages?, error? }
 */
export async function extractText(input) {
  // Electron path (string)
  if (typeof input === 'string' && ipc) {
    return await ipc.file.read(input);
  }

  // Browser File object
  if (input instanceof File || input instanceof Blob) {
    const ext = (input.name || '').toLowerCase().split('.').pop();
    try {
      if (ext === 'pdf') {
        return await extractPdf(input);
      }
      if (ext === 'docx') {
        return await extractDocx(input);
      }
      if (ext === 'txt') {
        const text = await input.text();
        return { text, type: 'txt' };
      }
      return { error: `Unsupported file type: .${ext}` };
    } catch (e) {
      return { error: e.message };
    }
  }

  return { error: 'Invalid input — must be file path or File object' };
}

async function extractPdf(file) {
  const buffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
  let fullText = '';
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const pageText = content.items
      .map(item => item.str)
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
    fullText += pageText + '\n\n';
  }
  return { text: fullText.trim(), type: 'pdf', pages: pdf.numPages };
}

async function extractDocx(file) {
  const buffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer: buffer });
  return { text: result.value, type: 'docx' };
}

/**
 * Trigger native file picker (works in both modes)
 * Returns the File object (browser) or file path (Electron)
 */
export async function pickFile() {
  if (ipc) {
    const path = await ipc.file.openDialog({
      filters: [{ name: 'Documents', extensions: ['pdf', 'docx', 'txt'] }],
    });
    return path;
  }
  // Browser — create hidden file input
  return new Promise(resolve => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.pdf,.docx,.txt';
    input.onchange = (e) => resolve(e.target.files[0] || null);
    input.click();
  });
}
