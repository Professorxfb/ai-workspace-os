/**
 * Server-side file parsing & chunking for RAG.
 * Author: Mahbubur Rahman (facebook.com/mrlfb)
 */

import { encode } from 'js-tiktoken';

const enc = encode;

export function chunkText(text: string, chunkSize = 1000, overlap = 200): string[] {
  const cleaned = text.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n');
  const tokens = enc(cleaned);
  const chunks: string[] = [];
  let i = 0;
  while (i < tokens.length) {
    const slice = tokens.slice(i, i + chunkSize);
    chunks.push(enc.decode(slice));
    i += Math.max(1, chunkSize - overlap);
  }
  return chunks;
}

export async function extractText(file: File | Blob, filename: string): Promise<string> {
  const name = filename.toLowerCase();
  if (name.endsWith('.pdf') || file.type === 'application/pdf') {
    try {
      const buf = Buffer.from(await file.arrayBuffer());
      const pdfParse = (await import('pdf-parse')).default as any;
      const res = await pdfParse(buf);
      return res.text as string;
    } catch (e) {
      return `[PDF text extraction failed: ${(e as Error).message}]`;
    }
  }
  if (name.endsWith('.docx')) {
    try {
      const buf = await file.arrayBuffer();
      const mammoth = (await import('mammoth')).default as any;
      const res = await mammoth.extractRawText({ arrayBuffer: buf });
      return res.value as string;
    } catch (e) {
      return `[DOCX extraction failed: ${(e as Error).message}]`;
    }
  }
  // Plain text / md / fallback
  return await file.text();
}
