import Papa from "papaparse";
import type { ParseResult, ParsedRow, ParseOptions } from "./types";
import {
  normalizeColumnName,
  isEmptyRow,
  autoNormalize,
  logParseError,
} from "./utils";

/**
 * Parsea un archivo CSV usando Papaparse
 *
 * @param buffer - Buffer del archivo CSV
 * @param options - Opciones de parseo
 * @returns Resultado del parseo con filas y metadata
 */
export async function parseCSV(
  buffer: ArrayBuffer,
  options: ParseOptions = {}
): Promise<ParseResult> {
  const {
    skipRows = 0,
    headerRow = 0,
    skipErrors = true,
    maxRows,
  } = options;

  try {
    // Convertir ArrayBuffer a string
    const decoder = new TextDecoder("utf-8");
    const csvString = decoder.decode(buffer);

    // Parse con Papaparse
    const parseResult = Papa.parse<Record<string, string>>(csvString, {
      header: false, // Manejamos headers manualmente
      skipEmptyLines: "greedy", // Skip líneas vacías
      dynamicTyping: false, // No auto-convertir tipos (lo hacemos nosotros)
      transformHeader: (header) => normalizeColumnName(header),
    });

    if (parseResult.errors.length > 0 && !skipErrors) {
      const errorMessages = parseResult.errors
        .map((e) => `Row ${e.row}: ${e.message}`)
        .join(", ");
      throw new Error(`CSV parsing errors: ${errorMessages}`);
    }

    // Log errores pero continuar
    if (parseResult.errors.length > 0) {
      parseResult.errors.forEach((error) => {
        logParseError("CSV parsing", error.message, {
          row: error.row,
          type: error.type,
        });
      });
    }

    const allRows = parseResult.data;

    if (allRows.length === 0) {
      return { rows: [], meta: { columns: [] } };
    }

    // Extraer encabezados
    const headerRowData = allRows[headerRow] as unknown as string[];
    const columns = headerRowData.map((col) =>
      normalizeColumnName(col?.toString() || `column_${headerRowData.indexOf(col)}`)
    );

    // Asegurar que no haya columnas duplicadas
    const uniqueColumns = columns.map((col, idx) => {
      const count = columns.slice(0, idx).filter((c) => c === col).length;
      return count > 0 ? `${col}_${count + 1}` : col;
    });

    // Procesar filas de datos (después del header)
    const dataRows = allRows.slice(headerRow + 1 + skipRows);
    const rows: ParsedRow[] = [];

    const limit = maxRows ? Math.min(maxRows, dataRows.length) : dataRows.length;

    for (let i = 0; i < limit; i++) {
      try {
        const rawRow = dataRows[i] as unknown as string[];

        // Construir objeto de fila
        const row: ParsedRow = {};
        for (let j = 0; j < uniqueColumns.length; j++) {
          const columnName = uniqueColumns[j];
          const cellValue = rawRow[j];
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
        logParseError(`CSV row ${i + headerRow + 1}`, error, {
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
    logParseError("CSV parsing", error);
    throw new Error(
      `Failed to parse CSV: ${error instanceof Error ? error.message : "Unknown error"}`
    );
  }
}
