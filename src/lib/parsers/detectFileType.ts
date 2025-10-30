import type { SupportedFileType, FileTypeInfo } from "./types";

/**
 * Mapeo de MIME types a tipos de archivo
 */
const MIME_TO_TYPE: Record<string, SupportedFileType> = {
  "text/csv": "csv",
  "application/csv": "csv",
  "application/vnd.ms-excel": "xls",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
  "application/pdf": "pdf",
  "image/jpeg": "image/jpeg",
  "image/jpg": "image/jpg",
  "image/png": "image/png",
  "image/webp": "image/webp",
  "image/heic": "image/heic",
  "image/heif": "image/heic",
};

/**
 * Mapeo de extensiones a tipos de archivo
 */
const EXT_TO_TYPE: Record<string, SupportedFileType> = {
  csv: "csv",
  xls: "xls",
  xlsx: "xlsx",
  pdf: "pdf",
  jpeg: "image/jpeg",
  jpg: "image/jpg",
  png: "image/png",
  webp: "image/webp",
  heic: "image/heic",
  heif: "image/heic",
};

/**
 * Magic bytes para detección por contenido
 */
const MAGIC_BYTES: Array<{
  pattern: number[];
  type: SupportedFileType;
  offset?: number;
}> = [
  // PDF
  { pattern: [0x25, 0x50, 0x44, 0x46], type: "pdf" }, // %PDF
  // PNG
  { pattern: [0x89, 0x50, 0x4e, 0x47], type: "image/png" }, // PNG signature
  // JPEG
  { pattern: [0xff, 0xd8, 0xff], type: "image/jpeg" }, // JPEG signature
  // XLSX (ZIP signature)
  { pattern: [0x50, 0x4b, 0x03, 0x04], type: "xlsx" }, // PK (ZIP)
];

/**
 * Extrae la extensión del nombre del archivo
 */
function getExtension(filename: string): string {
  const parts = filename.toLowerCase().split(".");
  return parts.length > 1 ? parts[parts.length - 1] : "";
}

/**
 * Detecta el tipo de archivo por magic bytes
 */
function detectByMagicBytes(
  buffer: ArrayBuffer
): SupportedFileType | undefined {
  const bytes = new Uint8Array(buffer.slice(0, 8)); // Primeros 8 bytes

  for (const magic of MAGIC_BYTES) {
    const offset = magic.offset || 0;
    let match = true;

    for (let i = 0; i < magic.pattern.length; i++) {
      if (bytes[offset + i] !== magic.pattern[i]) {
        match = false;
        break;
      }
    }

    if (match) {
      return magic.type;
    }
  }

  return undefined;
}

/**
 * Detecta el tipo de archivo por MIME type
 */
function detectByMime(mime: string): SupportedFileType | undefined {
  const normalized = mime.toLowerCase().trim();
  return MIME_TO_TYPE[normalized];
}

/**
 * Detecta el tipo de archivo por extensión
 */
function detectByExtension(filename: string): SupportedFileType | undefined {
  const ext = getExtension(filename);
  return EXT_TO_TYPE[ext];
}

/**
 * Detecta el tipo de archivo usando múltiples estrategias
 *
 * Orden de prioridad:
 * 1. Magic bytes (más confiable)
 * 2. MIME type
 * 3. Extensión del archivo
 *
 * @param buffer - Buffer del archivo
 * @param mime - MIME type declarado
 * @param filename - Nombre del archivo
 * @returns Información del tipo de archivo detectado
 */
export function detectFileType(
  buffer: ArrayBuffer,
  mime: string,
  filename: string
): FileTypeInfo {
  let detectedType: SupportedFileType = "unknown";

  // 1. Intentar detectar por magic bytes (más confiable)
  const magicType = detectByMagicBytes(buffer);
  if (magicType) {
    detectedType = magicType;
  }

  // 2. Si no se detectó, intentar por MIME type
  if (detectedType === "unknown") {
    const mimeType = detectByMime(mime);
    if (mimeType) {
      detectedType = mimeType;
    }
  }

  // 3. Si no se detectó, intentar por extensión
  if (detectedType === "unknown") {
    const extType = detectByExtension(filename);
    if (extType) {
      detectedType = extType;
    }
  }

  // CSV es caso especial - no tiene magic bytes distintivos
  // Si el MIME o extensión indica CSV, confiar en eso
  const mimeType = detectByMime(mime);
  const extType = detectByExtension(filename);
  if (mimeType === "csv" || extType === "csv") {
    detectedType = "csv";
  }

  return {
    type: detectedType,
    mime: mime || "application/octet-stream",
    extension: getExtension(filename),
  };
}

/**
 * Verifica si el tipo de archivo es soportado
 */
export function isSupported(fileType: SupportedFileType): boolean {
  return fileType !== "unknown";
}

/**
 * Verifica si el tipo de archivo es una imagen
 */
export function isImage(fileType: SupportedFileType): boolean {
  return fileType.startsWith("image/");
}

/**
 * Obtiene una descripción legible del tipo de archivo
 */
export function getFileTypeDescription(fileType: SupportedFileType): string {
  const descriptions: Record<SupportedFileType, string> = {
    csv: "CSV (Comma-Separated Values)",
    xls: "Microsoft Excel 97-2003 (.xls)",
    xlsx: "Microsoft Excel (.xlsx)",
    pdf: "PDF Document",
    "image/jpeg": "JPEG Image",
    "image/jpg": "JPEG Image",
    "image/png": "PNG Image",
    "image/webp": "WebP Image",
    "image/heic": "HEIC Image",
    unknown: "Unknown file type",
  };

  return descriptions[fileType] || "Unknown file type";
}
