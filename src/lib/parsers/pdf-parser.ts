import type { ParserResult, ParserOptions } from "@/lib/types";

/**
 * Parser para archivos PDF
 */
export async function parsePDF(
  file: File,
  options: ParserOptions = {}
): Promise<ParserResult> {
  try {
    // TODO: Implementar parsing real con una librería como pdf-parse o pdfjs-dist

    return {
      success: false,
      data: [],
      errors: ["Parser PDF no implementado - usar librería 'pdf-parse' o 'pdfjs-dist'"],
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
      errors: [`Error al parsear PDF: ${(error as Error).message}`],
      metadata: {
        rowCount: 0,
        parsedAt: new Date(),
      },
    };
  }
}
