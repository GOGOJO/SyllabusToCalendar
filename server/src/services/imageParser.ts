import Tesseract from 'tesseract.js';

export interface ImageParseResult {
  text: string;
}

const ALLOWED_MIMES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

export function isSupportedImage(mimetype: string): boolean {
  return ALLOWED_MIMES.includes(mimetype);
}

/**
 * Extract text from an image using OCR (Tesseract).
 */
export async function extractTextFromImage(buffer: Buffer): Promise<ImageParseResult> {
  const {
    data: { text },
  } = await Tesseract.recognize(buffer, 'eng', {
    logger: () => {},
  });
  return { text };
}
