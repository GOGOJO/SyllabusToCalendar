import pdfParse from 'pdf-parse';
import type { Buffer } from 'node:buffer';

export interface ParseResult {
  text: string;
  pageCount: number;
}

/**
 * Extract raw text from a PDF buffer.
 */
export async function extractTextFromPdf(buffer: Buffer): Promise<ParseResult> {
  const data = await pdfParse(buffer);
  return {
    text: data.text,
    pageCount: data.numpages,
  };
}
