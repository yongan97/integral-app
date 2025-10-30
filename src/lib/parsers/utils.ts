/**
 * Normaliza un valor string/number a number o null
 *
 * Maneja:
 * - Separadores de miles (. o ,)
 * - Separadores decimales (. o ,)
 * - Signos de moneda ($, €, etc.)
 * - Porcentajes (%)
 * - Paréntesis para negativos
 *
 * @param value - Valor a normalizar
 * @returns Número normalizado o null si no es válido
 */
export function normalizeNumber(
  value: string | number | null | undefined
): number | null {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  if (typeof value === "number") {
    return isNaN(value) ? null : value;
  }

  // String processing
  let str = value.toString().trim();

  if (str === "" || str === "-" || str === "N/A" || str === "n/a") {
    return null;
  }

  // Detectar si es negativo por paréntesis: (123) => -123
  const isNegativeParens = /^\(.*\)$/.test(str);
  if (isNegativeParens) {
    str = str.slice(1, -1);
  }

  // Remover símbolos de moneda y espacios
  str = str.replace(/[$€£¥₹\s]/g, "");

  // Manejar porcentajes
  const isPercentage = str.endsWith("%");
  if (isPercentage) {
    str = str.slice(0, -1);
  }

  // Determinar formato de número
  // Formato argentino: 1.234.567,89 (punto miles, coma decimal)
  // Formato US/UK: 1,234,567.89 (coma miles, punto decimal)

  const lastDot = str.lastIndexOf(".");
  const lastComma = str.lastIndexOf(",");

  let normalized = str;

  if (lastDot === -1 && lastComma === -1) {
    // Sin separadores
    normalized = str;
  } else if (lastDot > lastComma) {
    // Último separador es punto => formato US (punto decimal)
    // 1,234.56 => 1234.56
    normalized = str.replace(/,/g, "");
  } else if (lastComma > lastDot) {
    // Último separador es coma => formato argentino (coma decimal)
    // 1.234,56 => 1234.56
    normalized = str.replace(/\./g, "").replace(",", ".");
  } else {
    // Ambos en la misma posición (no debería pasar)
    normalized = str.replace(/[,.]/g, "");
  }

  const num = parseFloat(normalized);

  if (isNaN(num)) {
    return null;
  }

  // Aplicar negativo si tenía paréntesis
  const result = isNegativeParens ? -num : num;

  // Aplicar porcentaje
  return isPercentage ? result / 100 : result;
}

/**
 * Normaliza una fecha de diversos formatos a ISO string
 *
 * Formatos soportados:
 * - ISO: 2023-12-31, 2023-12-31T10:30:00
 * - Argentino: 31/12/2023, 31-12-2023
 * - US: 12/31/2023, 12-31-2023
 * - Texto: 31 Dec 2023, December 31, 2023
 *
 * @param value - Valor a normalizar
 * @returns Fecha en formato ISO string o null
 */
export function normalizeDate(
  value: string | number | Date | null | undefined
): string | null {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  // Si ya es Date
  if (value instanceof Date) {
    return isNaN(value.getTime()) ? null : value.toISOString();
  }

  // Si es timestamp numérico
  if (typeof value === "number") {
    const date = new Date(value);
    return isNaN(date.getTime()) ? null : date.toISOString();
  }

  const str = value.toString().trim();

  if (str === "" || str === "N/A" || str === "n/a" || str === "-") {
    return null;
  }

  // Intentar parsear directamente
  let date = new Date(str);

  // Si falla, intentar formatos comunes
  if (isNaN(date.getTime())) {
    // Formato dd/mm/yyyy o dd-mm-yyyy
    const dmyMatch = str.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
    if (dmyMatch) {
      const [, day, month, year] = dmyMatch;
      date = new Date(`${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`);
    }

    // Formato yyyy-mm-dd (ISO)
    const ymdMatch = str.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/);
    if (ymdMatch && isNaN(date.getTime())) {
      const [, year, month, day] = ymdMatch;
      date = new Date(`${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`);
    }
  }

  return isNaN(date.getTime()) ? null : date.toISOString();
}

/**
 * Normaliza un string (trim, null si vacío)
 */
export function normalizeString(
  value: string | number | null | undefined
): string | null {
  if (value === null || value === undefined) {
    return null;
  }

  const str = value.toString().trim();

  if (str === "" || str === "N/A" || str === "n/a" || str === "-") {
    return null;
  }

  return str;
}

/**
 * Normaliza encabezados de columnas
 * - Trim
 * - Lowercase
 * - Remover caracteres especiales
 * - Reemplazar espacios con underscore
 */
export function normalizeColumnName(column: string): string {
  return column
    .trim()
    .toLowerCase()
    .replace(/[^\w\s]/g, "") // Remover caracteres especiales
    .replace(/\s+/g, "_"); // Espacios a underscore
}

/**
 * Detecta si una fila está vacía
 */
export function isEmptyRow(row: Record<string, unknown>): boolean {
  const values = Object.values(row);

  if (values.length === 0) {
    return true;
  }

  return values.every((val) => {
    if (val === null || val === undefined || val === "") {
      return true;
    }
    if (typeof val === "string" && val.trim() === "") {
      return true;
    }
    return false;
  });
}

/**
 * Intenta detectar automáticamente el tipo de una celda y normalizar
 */
export function autoNormalize(
  value: string | number | null | undefined
): string | number | null {
  if (value === null || value === undefined) {
    return null;
  }

  const str = value.toString().trim();

  if (str === "") {
    return null;
  }

  // Intentar como número primero
  const num = normalizeNumber(str);
  if (num !== null) {
    return num;
  }

  // Si no es número, devolver como string normalizado
  return normalizeString(str);
}

/**
 * Logger de errores de parseo
 */
export function logParseError(
  context: string,
  error: unknown,
  data?: Record<string, unknown>
): void {
  console.error(`[Parser Error] ${context}:`, {
    error: error instanceof Error ? error.message : String(error),
    data,
  });
}
