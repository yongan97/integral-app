import Tesseract from "tesseract.js";
import type { ParseResult, ParsedRow, ParseOptions } from "./types";
import {
  normalizeColumnName,
  isEmptyRow,
  autoNormalize,
  logParseError,
} from "./utils";

/**
 * Opciones adicionales para parseo de imágenes
 */
export interface ImageParseOptions extends ParseOptions {
  /**
   * Idioma para OCR (default: 'spa' para español)
   */
  language?: string;

  /**
   * Confianza mínima para reconocimiento (0-100)
   */
  minConfidence?: number;
}

/**
 * Intenta detectar una tabla en el texto OCR
 */
function detectTableInOCRText(text: string): {
  columns: string[];
  rows: string[][];
} | null {
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length < 2) {
    return null;
  }

  // Detectar separador común
  const separatorPatterns = [
    { regex: /\t+/g, name: "tab" },
    { regex: /\s{2,}/g, name: "spaces" },
    { regex: /\|/g, name: "pipe" },
  ];

  let bestSeparator: { regex: RegExp; name: string } | null = null;
  let maxColumns = 0;

  for (const sep of separatorPatterns) {
    const testLine = lines[0];
    const parts = testLine.split(sep.regex).filter((p) => p.trim().length > 0);

    if (parts.length > maxColumns) {
      maxColumns = parts.length;
      bestSeparator = sep;
    }
  }

  if (!bestSeparator || maxColumns < 2) {
    return null;
  }

  const allRows = lines.map((line) =>
    line
      .split(bestSeparator!.regex)
      .map((cell) => cell.trim())
      .filter((cell) => cell.length > 0)
  );

  const columnCount = allRows[0].length;
  const consistentRows = allRows.filter(
    (row) => Math.abs(row.length - columnCount) <= 1
  );

  if (consistentRows.length < 2) {
    return null;
  }

  return {
    columns: consistentRows[0],
    rows: consistentRows.slice(1),
  };
}

/**
 * Parsea una imagen usando OCR (Tesseract.js)
 *
 * Soporta: JPEG, PNG, WebP, HEIC
 *
 * @param buffer - Buffer de la imagen
 * @param options - Opciones de parseo incluyendo idioma
 * @returns Resultado del parseo con filas y metadata
 */
export async function parseImage(
  buffer: ArrayBuffer,
  options: ImageParseOptions = {}
): Promise<ParseResult> {
  const {
    skipRows = 0,
    skipErrors = true,
    maxRows,
    language = "spa", // Español por default
    minConfidence = 60,
  } = options;

  try {
    // Crear Blob desde ArrayBuffer para Tesseract
    const blob = new Blob([buffer]);

    // Ejecutar OCR
    console.log(`[OCR] Starting recognition with language: ${language}`);

    const result = await Tesseract.recognize(blob, language, {
      logger: (m) => {
        if (m.status === "recognizing text") {
          console.log(`[OCR] Progress: ${Math.round(m.progress * 100)}%`);
        }
      },
    });

    if (!result.data || !result.data.text) {
      console.warn("[OCR] No text detected in image");
      return { rows: [], meta: { columns: [] } };
    }

    const confidence = result.data.confidence;
    console.log(`[OCR] Recognition confidence: ${confidence.toFixed(2)}%`);

    if (confidence < minConfidence) {
      console.warn(
        `[OCR] Low confidence (${confidence.toFixed(2)}% < ${minConfidence}%)`
      );
    }

    const text = result.data.text.trim();

    if (text.length === 0) {
      return { rows: [], meta: { columns: [] } };
    }

    // Intentar detectar tabla en el texto OCR
    const tableResult = detectTableInOCRText(text);

    if (!tableResult) {
      // Si no se detecta tabla, retornar líneas como texto
      const lines = text
        .split("\n")
        .map((line) => line.trim())
        .filter((line) => line.length > 0);

      const rows: ParsedRow[] = lines.slice(skipRows).map((line, idx) => ({
        line_number: idx + 1,
        text: line,
        confidence: confidence,
      }));

      return {
        rows: maxRows ? rows.slice(0, maxRows) : rows,
        meta: {
          columns: ["line_number", "text", "confidence"],
        },
      };
    }

    // Procesar tabla detectada
    const columns = tableResult.columns.map((col) => normalizeColumnName(col));

    // Asegurar que no haya columnas duplicadas
    const uniqueColumns = columns.map((col, idx) => {
      const count = columns.slice(0, idx).filter((c) => c === col).length;
      return count > 0 ? `${col}_${count + 1}` : col;
    });

    // Agregar columna de confianza
    uniqueColumns.push("ocr_confidence");

    const rows: ParsedRow[] = [];
    const dataRows = tableResult.rows.slice(skipRows);
    const limit = maxRows ? Math.min(maxRows, dataRows.length) : dataRows.length;

    for (let i = 0; i < limit; i++) {
      try {
        const rawRow = dataRows[i];

        // Construir objeto de fila
        const row: ParsedRow = {};
        for (let j = 0; j < columns.length; j++) {
          const columnName = columns[j];
          const cellValue = rawRow[j] || null;
          row[columnName] = autoNormalize(cellValue);
        }

        // Agregar confianza del OCR
        row.ocr_confidence = Math.round(confidence);

        // Skip filas vacías
        if (isEmptyRow(row)) {
          continue;
        }

        rows.push(row);
      } catch (error) {
        if (!skipErrors) {
          throw error;
        }
        logParseError(`Image OCR row ${i}`, error, {
          rowData: dataRows[i],
        });
      }
    }

    return {
      rows,
      meta: {
        columns: uniqueColumns,
      },
    };
  } catch (error) {
    logParseError("Image OCR parsing", error);
    throw new Error(
      `Failed to parse image: ${error instanceof Error ? error.message : "Unknown error"}`
    );
  }
}

/**
 * Verifica si Tesseract está disponible
 */
export async function isOCRAvailable(): Promise<boolean> {
  try {
    // Intentar crear un worker de Tesseract
    const worker = await Tesseract.createWorker();
    await worker.terminate();
    return true;
  } catch {
    return false;
  }
}
