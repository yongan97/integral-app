import ExcelJS from "exceljs";
import type { ConsolidatedPosition, ConsolidationSummary } from "@/lib/domain";

/**
 * Configuración de colores para el workbook
 */
const COLORS = {
  headerBg: "4472C4", // Azul
  headerText: "FFFFFF", // Blanco
  borderColor: "D0D0D0", // Gris claro
  altRow: "F2F2F2", // Gris muy claro para filas alternadas
};

/**
 * Aplica estilos al header de una hoja
 */
function styleHeader(row: ExcelJS.Row) {
  row.height = 25;
  row.eachCell((cell) => {
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: COLORS.headerBg },
    };
    cell.font = {
      name: "Calibri",
      size: 11,
      bold: true,
      color: { argb: COLORS.headerText },
    };
    cell.alignment = {
      vertical: "middle",
      horizontal: "center",
    };
    cell.border = {
      top: { style: "thin", color: { argb: COLORS.borderColor } },
      left: { style: "thin", color: { argb: COLORS.borderColor } },
      bottom: { style: "thin", color: { argb: COLORS.borderColor } },
      right: { style: "thin", color: { argb: COLORS.borderColor } },
    };
  });
}

/**
 * Aplica bordes a una celda
 */
function applyBorders(cell: ExcelJS.Cell) {
  cell.border = {
    top: { style: "thin", color: { argb: COLORS.borderColor } },
    left: { style: "thin", color: { argb: COLORS.borderColor } },
    bottom: { style: "thin", color: { argb: COLORS.borderColor } },
    right: { style: "thin", color: { argb: COLORS.borderColor } },
  };
}

/**
 * Auto-ajusta el ancho de las columnas basándose en el contenido
 */
function autoFitColumns(worksheet: ExcelJS.Worksheet) {
  worksheet.columns.forEach((column) => {
    if (!column.eachCell) return;

    let maxLength = 10; // Mínimo
    column.eachCell({ includeEmpty: false }, (cell) => {
      const cellValue = cell.value?.toString() || "";
      maxLength = Math.max(maxLength, cellValue.length);
    });

    // Limitar el ancho máximo
    column.width = Math.min(maxLength + 2, 50);
  });
}

/**
 * Crea hoja "Consolidado" con posiciones consolidadas
 */
function createConsolidatedSheet(
  workbook: ExcelJS.Workbook,
  positions: ConsolidatedPosition[]
): ExcelJS.Worksheet {
  const worksheet = workbook.addWorksheet("Consolidado", {
    views: [{ state: "frozen", ySplit: 1 }], // Freeze header row
  });

  // Headers
  const headers = [
    "Instrumento",
    "Symbol",
    "Market",
    "ISIN",
    "Cantidad",
    "Precio Promedio",
    "Valor Total",
    "Moneda",
    "# Archivos",
  ];

  const headerRow = worksheet.addRow(headers);
  styleHeader(headerRow);

  // Data rows
  positions.forEach((position, index) => {
    const row = worksheet.addRow([
      position.instrumentKey,
      position.symbol || "-",
      position.market || "-",
      position.isin || "-",
      position.qtySum,
      position.avgPrice,
      position.totalValue,
      position.currency,
      position.fileCount,
    ]);

    // Aplicar bordes
    row.eachCell((cell) => applyBorders(cell));

    // Formatos numéricos
    row.getCell(5).numFmt = "#,##0.0000"; // Cantidad
    if (position.avgPrice !== null) {
      row.getCell(6).numFmt = "#,##0.00"; // Precio
    }
    if (position.totalValue !== null) {
      row.getCell(7).numFmt = "#,##0.00"; // Valor Total
    }

    // Alternar color de fila
    if (index % 2 === 1) {
      row.eachCell((cell) => {
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: COLORS.altRow },
        };
      });
    }
  });

  // Auto-fit columns
  autoFitColumns(worksheet);

  return worksheet;
}

/**
 * Crea hoja "Detalle por Archivo" con componentes individuales
 */
function createDetailSheet(
  workbook: ExcelJS.Workbook,
  positions: ConsolidatedPosition[]
): ExcelJS.Worksheet {
  const worksheet = workbook.addWorksheet("Detalle por Archivo", {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  // Headers
  const headers = [
    "Instrumento",
    "Symbol",
    "Market",
    "Moneda",
    "Archivo",
    "Cantidad",
    "Precio",
    "Valor",
  ];

  const headerRow = worksheet.addRow(headers);
  styleHeader(headerRow);

  // Data rows - expandir componentes
  let rowIndex = 0;
  positions.forEach((position) => {
    position.components.forEach((component) => {
      const value = component.price !== null ? component.qty * component.price : null;

      const row = worksheet.addRow([
        position.instrumentKey,
        position.symbol || "-",
        position.market || "-",
        position.currency,
        component.fileName,
        component.qty,
        component.price,
        value,
      ]);

      // Aplicar bordes
      row.eachCell((cell) => applyBorders(cell));

      // Formatos numéricos
      row.getCell(6).numFmt = "#,##0.0000"; // Cantidad
      if (component.price !== null) {
        row.getCell(7).numFmt = "#,##0.00"; // Precio
      }
      if (value !== null) {
        row.getCell(8).numFmt = "#,##0.00"; // Valor
      }

      // Alternar color de fila
      if (rowIndex % 2 === 1) {
        row.eachCell((cell) => {
          cell.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: COLORS.altRow },
          };
        });
      }

      rowIndex++;
    });
  });

  // Auto-fit columns
  autoFitColumns(worksheet);

  return worksheet;
}

/**
 * Crea hoja "Resumen" con estadísticas
 */
function createSummarySheet(
  workbook: ExcelJS.Workbook,
  summary: ConsolidationSummary
): ExcelJS.Worksheet {
  const worksheet = workbook.addWorksheet("Resumen");

  // Título
  const titleRow = worksheet.addRow(["Resumen de Consolidación"]);
  titleRow.font = { name: "Calibri", size: 16, bold: true };
  titleRow.height = 30;
  worksheet.mergeCells("A1:B1");

  // Fecha de generación
  const dateRow = worksheet.addRow([
    "Fecha de Generación:",
    new Date().toLocaleString("es-AR"),
  ]);
  dateRow.font = { name: "Calibri", size: 10, italic: true };

  // Espacio
  worksheet.addRow([]);

  // Estadísticas generales
  const statsHeader = worksheet.addRow(["Estadística", "Valor"]);
  styleHeader(statsHeader);

  const stats = [
    ["Archivos Activos", summary.activeFilesCount],
    ["Instrumentos Únicos", summary.totalInstrumentsCount],
    ["Posiciones Totales", summary.positionsByInstrument],
    [
      "Valor Estimado Total",
      summary.totalEstimatedValue !== null
        ? `${summary.totalEstimatedValue.toFixed(2)}`
        : "N/A",
    ],
  ];

  stats.forEach((stat, index) => {
    const row = worksheet.addRow(stat);
    row.eachCell((cell) => applyBorders(cell));

    // Alternar color
    if (index % 2 === 1) {
      row.eachCell((cell) => {
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: COLORS.altRow },
        };
      });
    }
  });

  // Espacio
  worksheet.addRow([]);
  worksheet.addRow([]);

  // Por Moneda
  if (summary.byCurrency.length > 0) {
    const currencyHeader = worksheet.addRow(["Moneda", "Instrumentos", "Valor Total"]);
    styleHeader(currencyHeader);

    summary.byCurrency.forEach((curr, index) => {
      const row = worksheet.addRow([
        curr.currency,
        curr.instrumentsCount,
        curr.totalValue !== null ? curr.totalValue.toFixed(2) : "N/A",
      ]);

      row.eachCell((cell) => applyBorders(cell));

      // Alternar color
      if (index % 2 === 1) {
        row.eachCell((cell) => {
          cell.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: COLORS.altRow },
          };
        });
      }
    });
  }

  // Auto-fit columns
  autoFitColumns(worksheet);

  return worksheet;
}

/**
 * Genera un workbook de Excel con posiciones consolidadas
 *
 * @param positions - Array de posiciones consolidadas
 * @param summary - Resumen de consolidación
 * @returns Buffer con el archivo Excel
 */
export async function generateExcelReport(
  positions: ConsolidatedPosition[],
  summary: ConsolidationSummary
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();

  // Metadata del workbook
  workbook.creator = "Integral";
  workbook.created = new Date();
  workbook.modified = new Date();
  workbook.lastPrinted = new Date();

  // Crear hojas
  createSummarySheet(workbook, summary);
  createConsolidatedSheet(workbook, positions);
  createDetailSheet(workbook, positions);

  // Generar buffer
  const buffer = await workbook.xlsx.writeBuffer();

  return Buffer.from(buffer);
}

/**
 * Exporta posiciones consolidadas a Excel y devuelve el buffer
 *
 * @param positions - Array de posiciones consolidadas
 * @param summary - Resumen de consolidación
 * @returns Promise con el buffer del Excel
 */
export async function exportToExcel(
  positions: ConsolidatedPosition[],
  summary: ConsolidationSummary
): Promise<Buffer> {
  return generateExcelReport(positions, summary);
}
