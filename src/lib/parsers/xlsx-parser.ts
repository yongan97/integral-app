import type { ParserResult, ParserOptions, RawTransaction } from "@/lib/types";

/**
 * Parser para archivos Excel (XLSX/XLS)
 */
export async function parseXLSX(
  file: File,
  options: ParserOptions = {}
): Promise<ParserResult> {
  try {
    // TODO: Implementar parsing real con una librería como xlsx
    // Por ahora retornamos estructura base

    return {
      success: false,
      data: [],
      errors: ["Parser XLSX no implementado - usar librería 'xlsx'"],
      metadata: {
        rowCount: 0,
        institution: options.institution,
        parsedAt: new Date(),
      },
    };
  } catch (error) {
    return {
      success: false,
      data: [],
      errors: [`Error al parsear XLSX: ${(error as Error).message}`],
      metadata: {
        rowCount: 0,
        parsedAt: new Date(),
      },
    };
  }
}
