import type { FileType } from "@/lib/types";

/**
 * Detecta el tipo de archivo basado en extensión y MIME type
 */
export function detectFileType(file: File): FileType {
  const extension = file.name.split(".").pop()?.toLowerCase();
  const mimeType = file.type.toLowerCase();

  // CSV
  if (extension === "csv" || mimeType === "text/csv") {
    return "csv";
  }

  // Excel
  if (
    extension === "xlsx" ||
    extension === "xls" ||
    mimeType === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" ||
    mimeType === "application/vnd.ms-excel"
  ) {
    return "xlsx";
  }

  // PDF
  if (extension === "pdf" || mimeType === "application/pdf") {
    return "pdf";
  }

  return "unknown";
}
