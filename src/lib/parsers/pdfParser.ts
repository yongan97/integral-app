import type { ParseResult, ParsedRow, ParseOptions } from "./types";
import {
  normalizeColumnName,
  isEmptyRow,
  autoNormalize,
  logParseError,
} from "./utils";
import {
  parsePDFWithVision,
  isVisionAvailable,
} from "./pdfVisionParser";

/**
 * Estrategias para detectar tablas en texto PDF
 */
interface TableDetectionResult {
  columns: string[];
  rows: string[][];
}

/**
 * Intenta detectar una tabla en el texto del PDF
 * Busca patrones comunes:
 * - Líneas con múltiples valores separados por espacios o tabs
 * - Primera línea como encabezado
 */
function detectTableInText(text: string): TableDetectionResult | null {
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length < 2) {
    return null; // Necesitamos al menos header + 1 row
  }

  // Detectar separador común (tab, múltiples espacios, |, ;)
  const separatorPatterns = [
    { regex: /\t+/g, name: "tab" },
    { regex: /\s{2,}/g, name: "spaces" },
    { regex: /\|/g, name: "pipe" },
    { regex: /;/g, name: "semicolon" },
    { regex: /,/g, name: "comma" },
  ];

  let bestSeparator: { regex: RegExp; name: string } | null = null;
  let maxColumns = 0;

  // Probar cada separador en las primeras líneas
  for (const sep of separatorPatterns) {
    const testLine = lines[0];
    const parts = testLine.split(sep.regex).filter((p) => p.trim().length > 0);

    if (parts.length > maxColumns) {
      maxColumns = parts.length;
      bestSeparator = sep;
    }
  }

  if (!bestSeparator || maxColumns < 2) {
    return null; // No se detectó estructura tabular
  }

  // Parsear con el mejor separador
  const allRows = lines.map((line) =>
    line
      .split(bestSeparator!.regex)
      .map((cell) => cell.trim())
      .filter((cell) => cell.length > 0)
  );

  // Filtrar filas con número inconsistente de columnas
  const columnCount = allRows[0].length;
  const consistentRows = allRows.filter(
    (row) => Math.abs(row.length - columnCount) <= 1 // Permitir ±1 columna
  );

  if (consistentRows.length < 2) {
    return null;
  }

  const columns = consistentRows[0];
  const rows = consistentRows.slice(1);

  return { columns, rows };
}

/**
 * Parsea un archivo PDF usando pdf-parse (método legacy)
 *
 * PDF es complejo - esta implementación extrae texto y intenta
 * detectar estructuras tabulares. Para PDFs con tablas complejas,
 * considera usar AI Vision (parsePDF con ANTHROPIC_API_KEY configurada).
 *
 * @param buffer - Buffer del archivo PDF
 * @param options - Opciones de parseo
 * @returns Resultado del parseo con filas y metadata
 */
export async function parsePDFLegacy(
  buffer: ArrayBuffer,
  options: ParseOptions = {}
): Promise<ParseResult> {
  const { skipRows = 0, skipErrors = true, maxRows } = options;

  try {
    // Convertir ArrayBuffer a Buffer
    const nodeBuffer = Buffer.from(buffer);

    // Parsear PDF - dynamic import para compatibilidad CommonJS
    const pdfParseModule = await import("pdf-parse");
    const { PDFParse } = pdfParseModule as any;
    const data = await PDFParse(nodeBuffer);

    if (!data.text || data.text.trim().length === 0) {
      return { rows: [], meta: { columns: [] } };
    }

    // Intentar detectar tabla en el texto
    const tableResult = detectTableInText(data.text);

    if (!tableResult) {
      // Si no se detecta tabla, retornar el texto como una sola columna
      const lines = data.text
        .split("\n")
        .map((line: string) => line.trim())
        .filter((line: string) => line.length > 0);

      const rows: ParsedRow[] = lines.slice(skipRows).map((line: string) => ({
        text: line,
      }));

      return {
        rows: maxRows ? rows.slice(0, maxRows) : rows,
        meta: {
          columns: ["text"],
          source: "pdf-parse",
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

    const rows: ParsedRow[] = [];
    const dataRows = tableResult.rows.slice(skipRows);
    const limit = maxRows ? Math.min(maxRows, dataRows.length) : dataRows.length;

    for (let i = 0; i < limit; i++) {
      try {
        const rawRow = dataRows[i];

        // Construir objeto de fila
        const row: ParsedRow = {};
        for (let j = 0; j < uniqueColumns.length; j++) {
          const columnName = uniqueColumns[j];
          const cellValue = rawRow[j] || null;
          row[columnName] = autoNormalize(cellValue);
        }

        // Skip filas vacías
        if (isEmptyRow(row)) {
          continue;
        }

        rows.push(row);
      } catch (error) {
        if (!skipErrors) {
          throw error;
        }
        logParseError(`PDF row ${i}`, error, {
          rowData: dataRows[i],
        });
      }
    }

    return {
      rows,
      meta: {
        columns: uniqueColumns,
        source: "pdf-parse",
      },
    };
  } catch (error) {
    logParseError("PDF parsing (legacy)", error);
    throw new Error(
      `Failed to parse PDF: ${error instanceof Error ? error.message : "Unknown error"}`
    );
  }
}

/**
 * Parsea un archivo PDF usando el mejor método disponible
 *
 * Estrategia:
 * 1. Si ANTHROPIC_API_KEY está configurada, intenta AI Vision (más preciso)
 * 2. Si AI Vision falla o no está disponible, usa pdf-parse como fallback
 *
 * @param buffer - Buffer del archivo PDF
 * @param options - Opciones de parseo
 * @returns Resultado del parseo con filas y metadata
 */
export async function parsePDF(
  buffer: ArrayBuffer,
  options: ParseOptions = {}
): Promise<ParseResult> {
  // Intentar AI Vision si está disponible
  if (isVisionAvailable()) {
    try {
      console.log("[PDF Parser] Attempting AI Vision parsing...");
      const result = await parsePDFWithVision(buffer);
      console.log(
        `[PDF Parser] AI Vision successful: ${result.rows.length} rows extracted`
      );
      return result;
    } catch (error) {
      console.warn(
        "[PDF Parser] AI Vision failed, falling back to pdf-parse:",
        error instanceof Error ? error.message : "Unknown error"
      );
      // Continuar al fallback
    }
  } else {
    console.log(
      "[PDF Parser] AI Vision not available (ANTHROPIC_API_KEY not set), using pdf-parse"
    );
  }

  // Fallback a pdf-parse
  return parsePDFLegacy(buffer, options);
}
