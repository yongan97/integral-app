import CryptoJS from "crypto-js";

/**
 * Genera hash SHA256 de un archivo (browser)
 */
export async function hashFile(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const wordArray = CryptoJS.lib.WordArray.create(buffer as any);
  return CryptoJS.SHA256(wordArray).toString();
}

/**
 * Genera hash SHA256 de un buffer (server)
 */
export function hashBuffer(buffer: ArrayBuffer | Buffer): string {
  const wordArray = CryptoJS.lib.WordArray.create(buffer as any);
  return CryptoJS.SHA256(wordArray).toString();
}

/**
 * Genera hash SHA256 de un string
 */
export function hashString(input: string): string {
  return CryptoJS.SHA256(input).toString();
}

/**
 * Genera un ID único basado en timestamp y random
 */
export function generateId(): string {
  const timestamp = Date.now().toString(36);
  const randomPart = Math.random().toString(36).substring(2, 9);
  return `${timestamp}-${randomPart}`;
}
