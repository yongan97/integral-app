import * as XLSX from "xlsx";
import type { ParseResult, ParsedRow, ParseOptions } from "./types";
import {
  normalizeColumnName,
  isEmptyRow,
  autoNormalize,
  logParseError,
} from "./utils";

/**
 * Parsea un archivo XLSX/XLS usando SheetJS
 *
 * @param buffer - Buffer del archivo Excel
 * @param options - Opciones de parseo
 * @returns Resultado del parseo con filas y metadata
 */
export async function parseXLSX(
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
    // Leer workbook desde buffer
    const workbook = XLSX.read(buffer, {
      type: "array",
      cellDates: true, // Parsear fechas como Date objects
      cellNF: false, // No incluir formato de número
      cellText: false, // No incluir texto formateado
    });

    // Usar la primera hoja
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      return { rows: [], meta: { columns: [] } };
    }

    const worksheet = workbook.Sheets[firstSheetName];

    // Convertir a JSON con headers como array
    const jsonData = XLSX.utils.sheet_to_json(
      worksheet,
      {
        header: 1, // Retornar arrays en vez de objetos
        defval: null, // Valor default para celdas vacías
        raw: false, // No usar valores raw, usar formateados
        dateNF: "yyyy-mm-dd", // Formato de fecha
      }
    ) as unknown[][];

    if (jsonData.length === 0) {
      return { rows: [], meta: { columns: [] } };
    }

    // Extraer encabezados
    const headerRowData = jsonData[headerRow] as unknown[];
    const columns = headerRowData.map((col, idx) =>
      normalizeColumnName(
        col?.toString() || `column_${idx + 1}`
      )
    );

    // Asegurar que no haya columnas duplicadas
    const uniqueColumns = columns.map((col, idx) => {
      const count = columns.slice(0, idx).filter((c) => c === col).length;
      return count > 0 ? `${col}_${count + 1}` : col;
    });

    // Procesar filas de datos (después del header)
    const dataRows = jsonData.slice(headerRow + 1 + skipRows);
    const rows: ParsedRow[] = [];

    const limit = maxRows ? Math.min(maxRows, dataRows.length) : dataRows.length;

    for (let i = 0; i < limit; i++) {
      try {
        const rawRow = dataRows[i];

        if (!rawRow || rawRow.length === 0) {
          continue;
        }

        // Construir objeto de fila
        const row: ParsedRow = {};
        for (let j = 0; j < uniqueColumns.length; j++) {
          const columnName = uniqueColumns[j];
          const cellValue = rawRow[j];

          // SheetJS puede retornar Date objects
          if (cellValue instanceof Date) {
            row[columnName] = cellValue.toISOString();
          } else {
            row[columnName] = autoNormalize(cellValue as string | number | null);
          }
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
        logParseError(`XLSX row ${i + headerRow + 1}`, error, {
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
    logParseError("XLSX parsing", error);
    throw new Error(
      `Failed to parse XLSX: ${error instanceof Error ? error.message : "Unknown error"}`
    );
  }
}
