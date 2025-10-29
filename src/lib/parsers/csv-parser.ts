import type { ParserResult, ParserOptions, RawTransaction } from "@/lib/types";

/**
 * Parser para archivos CSV
 */
export async function parseCSV(
  file: File,
  options: ParserOptions = {}
): Promise<ParserResult> {
  try {
    const text = await file.text();
    const lines = text.split("\n").filter((line) => line.trim());

    if (lines.length === 0) {
      return {
        success: false,
        data: [],
        errors: ["El archivo está vacío"],
        metadata: {
          rowCount: 0,
          parsedAt: new Date(),
        },
      };
    }

    // Parse header
    const skipRows = options.skipRows || 0;
    const headerLine = lines[skipRows];
    const headers = headerLine.split(",").map((h) => h.trim().toLowerCase());

    // Parse data rows
    const dataLines = lines.slice(skipRows + 1);
    const transactions: RawTransaction[] = [];
    const errors: string[] = [];

    for (let i = 0; i < dataLines.length; i++) {
      try {
        const values = dataLines[i].split(",").map((v) => v.trim());
        const row: Record<string, string> = {};

        headers.forEach((header, idx) => {
          row[header] = values[idx] || "";
        });

        // Map to RawTransaction
        const transaction: RawTransaction = {
          date: row.fecha || row.date || "",
          description: row.descripcion || row.description || row.concepto || "",
          amount: parseFloat(row.monto || row.amount || row.importe || "0"),
          type: (row.tipo || row.type) as "debit" | "credit" | undefined,
          ticker: row.ticker || row.simbolo || undefined,
          quantity: row.cantidad || row.quantity || undefined,
          price: row.precio || row.price || undefined,
          category: row.categoria || row.category || undefined,
        };

        transactions.push(transaction);
      } catch (error) {
        errors.push(`Error en línea ${i + skipRows + 2}: ${(error as Error).message}`);
      }
    }

    return {
      success: errors.length === 0,
      data: transactions,
      errors,
      metadata: {
        rowCount: transactions.length,
        institution: options.institution,
        parsedAt: new Date(),
      },
    };
  } catch (error) {
    return {
      success: false,
      data: [],
      errors: [`Error al parsear CSV: ${(error as Error).message}`],
      metadata: {
        rowCount: 0,
        parsedAt: new Date(),
      },
    };
  }
}
