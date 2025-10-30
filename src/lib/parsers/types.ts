/**
 * Fila parseada - objeto con campos string, number o null
 */
export type ParsedRow = Record<string, string | number | null>;

/**
 * Resultado del parseo
 */
export interface ParseResult {
  rows: ParsedRow[];
  meta: {
    columns: string[];
    [key: string]: any; // Permitir metadata adicional (source, model, date, etc.)
  };
}

/**
 * Tipos de archivo soportados
 */
export type SupportedFileType =
  | "csv"
  | "xlsx"
  | "xls"
  | "pdf"
  | "image/jpeg"
  | "image/png"
  | "image/jpg"
  | "image/webp"
  | "image/heic"
  | "unknown";

/**
 * Información del tipo de archivo detectado
 */
export interface FileTypeInfo {
  type: SupportedFileType;
  mime: string;
  extension: string;
}

/**
 * Opciones de parseo
 */
export interface ParseOptions {
  /**
   * Número de filas a saltear al inicio (encabezados duplicados, etc.)
   */
  skipRows?: number;

  /**
   * Fila donde están los encabezados (0-indexed)
   */
  headerRow?: number;

  /**
   * Continuar ante errores de parseo en filas individuales
   */
  skipErrors?: boolean;

  /**
   * Máximo de filas a parsear (para testing o preview)
   */
  maxRows?: number;
}
