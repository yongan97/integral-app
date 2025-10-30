import type { ParseResult, ParseOptions } from "./types";
import { detectFileType, isSupported, isImage } from "./detectFileType";
import { parseCSV } from "./csvParser";
import { parseXLSX } from "./xlsxParser";
import { parsePDF } from "./pdfParser";
import { parseImage, type ImageParseOptions } from "./imageParser";
import { logParseError } from "./utils";

// Re-export types
export type {
  ParsedRow,
  ParseResult,
  ParseOptions,
  SupportedFileType,
  FileTypeInfo,
} from "./types";

export type { ImageParseOptions } from "./imageParser";

// Re-export utilities
export {
  detectFileType,
  isSupported,
  isImage,
  getFileTypeDescription,
} from "./detectFileType";

export {
  normalizeNumber,
  normalizeDate,
  normalizeString,
  normalizeColumnName,
  autoNormalize,
} from "./utils";

/**
 * Parsea un archivo de cualquier tipo soportado
 *
 * Detecta automáticamente el tipo de archivo y usa el parser apropiado.
 *
 * @param buffer - Buffer del archivo
 * @param mime - MIME type del archivo
 * @param name - Nombre del archivo
 * @param options - Opciones de parseo
 * @returns Resultado del parseo con filas y metadata
 * @throws Error si el tipo de archivo no es soportado o el parseo falla
 */
export async function parseFile(
  buffer: ArrayBuffer,
  mime: string,
  name: string,
  options: ParseOptions = {}
): Promise<ParseResult> {
  try {
    // Detectar tipo de archivo
    const fileType = detectFileType(buffer, mime, name);

    console.log(`[Parser] Detected file type: ${fileType.type} for ${name}`);

    if (!isSupported(fileType.type)) {
      throw new Error(
        `Unsupported file type: ${fileType.type}. ` +
          `File: ${name}, MIME: ${mime}`
      );
    }

    // Seleccionar parser según tipo
    let result: ParseResult;

    switch (fileType.type) {
      case "csv":
        result = await parseCSV(buffer, options);
        break;

      case "xlsx":
      case "xls":
        result = await parseXLSX(buffer, options);
        break;

      case "pdf":
        result = await parsePDF(buffer, options);
        break;

      case "image/jpeg":
      case "image/jpg":
      case "image/png":
      case "image/webp":
      case "image/heic":
        // Para imágenes, podemos pasar opciones específicas
        const imageOptions: ImageParseOptions = {
          ...options,
          language: (options as ImageParseOptions).language || "spa",
          minConfidence: (options as ImageParseOptions).minConfidence || 60,
        };
        result = await parseImage(buffer, imageOptions);
        break;

      default:
        throw new Error(`No parser available for type: ${fileType.type}`);
    }

    console.log(
      `[Parser] Successfully parsed ${result.rows.length} rows from ${name}`
    );

    return result;
  } catch (error) {
    logParseError(`parseFile(${name})`, error);
    throw error;
  }
}

/**
 * Parsea múltiples archivos en paralelo
 *
 * @param files - Array de archivos a parsear
 * @param options - Opciones de parseo
 * @returns Array de resultados (puede incluir errores)
 */
export async function parseFiles(
  files: Array<{
    buffer: ArrayBuffer;
    mime: string;
    name: string;
  }>,
  options: ParseOptions = {}
): Promise<
  Array<
    | { success: true; name: string; result: ParseResult }
    | { success: false; name: string; error: string }
  >
> {
  const results = await Promise.allSettled(
    files.map(async (file) => {
      const result = await parseFile(file.buffer, file.mime, file.name, options);
      return { name: file.name, result };
    })
  );

  return results.map((result, index) => {
    const fileName = files[index].name;

    if (result.status === "fulfilled") {
      return {
        success: true,
        name: fileName,
        result: result.value.result,
      };
    } else {
      return {
        success: false,
        name: fileName,
        error: result.reason instanceof Error ? result.reason.message : String(result.reason),
      };
    }
  });
}

/**
 * Verifica si un archivo es parseable sin parsearlo
 *
 * @param buffer - Buffer del archivo
 * @param mime - MIME type
 * @param name - Nombre del archivo
 * @returns true si el archivo es soportado
 */
export function canParseFile(
  buffer: ArrayBuffer,
  mime: string,
  name: string
): boolean {
  try {
    const fileType = detectFileType(buffer, mime, name);
    return isSupported(fileType.type);
  } catch {
    return false;
  }
}
