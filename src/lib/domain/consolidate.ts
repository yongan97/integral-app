import { db } from "@/db";
import { positionsNormalized, files } from "@/db/schema";
import type { PositionNormalized } from "@/db/schema";
import { eq, and, isNotNull, sql } from "drizzle-orm";

/**
 * Componente de posición dentro de una posición consolidada
 */
export interface PositionComponent {
  fileId: number;
  fileName: string;
  qty: number;
  price: number | null;
}

/**
 * Posición consolidada por instrument_key
 */
export interface ConsolidatedPosition {
  instrumentKey: string;
  symbol: string | null;
  market: string | null;
  isin: string | null;
  currency: string;
  qtySum: number;
  avgPrice: number | null; // Ponderado por qty si hay precios
  components: PositionComponent[];
  // Campos computados para UI
  totalValue: number | null; // qtySum * avgPrice
  fileCount: number;
}

/**
 * Resumen de consolidación para summary cards
 */
export interface ConsolidationSummary {
  activeFilesCount: number;
  totalInstrumentsCount: number;
  totalEstimatedValue: number | null; // null si no todos tienen price
  positionsByInstrument: number; // Total de positions normalizadas
  byCurrency: {
    currency: string;
    instrumentsCount: number;
    totalValue: number | null;
  }[];
}

/**
 * Opciones para ordenamiento de posiciones consolidadas
 */
export type SortField = "instrumentKey" | "symbol" | "qtySum" | "totalValue" | "fileCount";
export type SortOrder = "asc" | "desc";

/**
 * Obtiene todas las posiciones normalizadas de archivos habilitados (enabled=true)
 * Incluye el nombre del archivo para referencia
 *
 * @returns Array de posiciones normalizadas con nombre de archivo
 */
export async function getActiveNormalizedPositions(): Promise<
  Array<
    PositionNormalized & {
      fileName: string;
    }
  >
> {
  const results = await db
    .select({
      // Campos de positions_normalized
      id: positionsNormalized.id,
      fileId: positionsNormalized.fileId,
      instrumentKey: positionsNormalized.instrumentKey,
      symbol: positionsNormalized.symbol,
      market: positionsNormalized.market,
      isin: positionsNormalized.isin,
      qty: positionsNormalized.qty,
      price: positionsNormalized.price,
      currency: positionsNormalized.currency,
      asOfDate: positionsNormalized.asOfDate,
      sourceRowRef: positionsNormalized.sourceRowRef,
      createdAt: positionsNormalized.createdAt,
      // Campos de files
      fileName: files.name,
    })
    .from(positionsNormalized)
    .innerJoin(files, eq(positionsNormalized.fileId, files.id))
    .where(eq(files.enabled, true));

  return results;
}

/**
 * Consolida posiciones agrupando por instrument_key
 * Calcula:
 * - Suma de cantidades (qtySum)
 * - Precio promedio ponderado por cantidad (avgPrice)
 * - Total estimado (qtySum * avgPrice)
 * - Componentes individuales por archivo
 *
 * @param positions - Array de posiciones normalizadas con nombre de archivo
 * @returns Array de posiciones consolidadas
 */
export function consolidate(
  positions: Array<
    PositionNormalized & {
      fileName: string;
    }
  >
): ConsolidatedPosition[] {
  // Agrupar por instrument_key
  const grouped = new Map<string, typeof positions>();

  for (const position of positions) {
    const key = position.instrumentKey;
    if (!grouped.has(key)) {
      grouped.set(key, []);
    }
    grouped.get(key)!.push(position);
  }

  // Consolidar cada grupo
  const consolidated: ConsolidatedPosition[] = [];

  for (const [instrumentKey, groupPositions] of grouped.entries()) {
    // Tomar metadatos del primer elemento
    const first = groupPositions[0];

    // Sumar cantidades
    let qtySum = 0;
    const components: PositionComponent[] = [];

    for (const pos of groupPositions) {
      const qty = parseFloat(pos.qty);
      qtySum += qty;

      components.push({
        fileId: pos.fileId,
        fileName: pos.fileName,
        qty,
        price: pos.price ? parseFloat(pos.price) : null,
      });
    }

    // Calcular precio promedio ponderado
    // Solo si todas las posiciones tienen precio
    let avgPrice: number | null = null;
    const allHavePrice = groupPositions.every((p) => p.price !== null);

    if (allHavePrice) {
      let weightedSum = 0;
      let totalWeight = 0;

      for (const pos of groupPositions) {
        const qty = parseFloat(pos.qty);
        const price = parseFloat(pos.price!);
        weightedSum += qty * price;
        totalWeight += qty;
      }

      if (totalWeight > 0) {
        avgPrice = weightedSum / totalWeight;
      }
    }

    // Calcular valor total
    const totalValue = avgPrice !== null ? qtySum * avgPrice : null;

    consolidated.push({
      instrumentKey,
      symbol: first.symbol,
      market: first.market,
      isin: first.isin,
      currency: first.currency,
      qtySum,
      avgPrice,
      components,
      totalValue,
      fileCount: components.length,
    });
  }

  return consolidated;
}

/**
 * Ordena posiciones consolidadas por campo y dirección
 *
 * @param positions - Array de posiciones consolidadas
 * @param field - Campo por el cual ordenar
 * @param order - Orden ascendente o descendente
 * @returns Array ordenado de posiciones
 */
export function sortConsolidated(
  positions: ConsolidatedPosition[],
  field: SortField,
  order: SortOrder = "asc"
): ConsolidatedPosition[] {
  const sorted = [...positions];

  sorted.sort((a, b) => {
    let aVal: string | number | null;
    let bVal: string | number | null;

    switch (field) {
      case "instrumentKey":
        aVal = a.instrumentKey;
        bVal = b.instrumentKey;
        break;
      case "symbol":
        aVal = a.symbol || "";
        bVal = b.symbol || "";
        break;
      case "qtySum":
        aVal = a.qtySum;
        bVal = b.qtySum;
        break;
      case "totalValue":
        aVal = a.totalValue;
        bVal = b.totalValue;
        break;
      case "fileCount":
        aVal = a.fileCount;
        bVal = b.fileCount;
        break;
      default:
        return 0;
    }

    // Handle nulls (nulls go last)
    if (aVal === null && bVal === null) return 0;
    if (aVal === null) return 1;
    if (bVal === null) return -1;

    // Compare
    let comparison = 0;
    if (typeof aVal === "string" && typeof bVal === "string") {
      comparison = aVal.localeCompare(bVal);
    } else if (typeof aVal === "number" && typeof bVal === "number") {
      comparison = aVal - bVal;
    }

    return order === "asc" ? comparison : -comparison;
  });

  return sorted;
}

/**
 * Filtra posiciones consolidadas por criterios
 *
 * @param positions - Array de posiciones consolidadas
 * @param filters - Objeto con criterios de filtro
 * @returns Array filtrado de posiciones
 */
export function filterConsolidated(
  positions: ConsolidatedPosition[],
  filters: {
    currency?: string;
    market?: string;
    search?: string; // Busca en symbol, market, isin
    minQty?: number;
    hasPrice?: boolean;
  }
): ConsolidatedPosition[] {
  let filtered = [...positions];

  if (filters.currency) {
    filtered = filtered.filter((p) => p.currency === filters.currency);
  }

  if (filters.market) {
    filtered = filtered.filter((p) => p.market === filters.market);
  }

  if (filters.search) {
    const searchLower = filters.search.toLowerCase();
    filtered = filtered.filter(
      (p) =>
        p.instrumentKey.toLowerCase().includes(searchLower) ||
        p.symbol?.toLowerCase().includes(searchLower) ||
        p.market?.toLowerCase().includes(searchLower) ||
        p.isin?.toLowerCase().includes(searchLower)
    );
  }

  if (filters.minQty !== undefined) {
    filtered = filtered.filter((p) => p.qtySum >= filters.minQty!);
  }

  if (filters.hasPrice !== undefined) {
    filtered = filtered.filter((p) => (p.avgPrice !== null) === filters.hasPrice);
  }

  return filtered;
}

/**
 * Genera resumen de consolidación para summary cards
 *
 * @param positions - Array de posiciones consolidadas
 * @param activeFilesCount - Número de archivos activos
 * @returns Objeto con estadísticas de consolidación
 */
export function generateSummary(
  positions: ConsolidatedPosition[],
  activeFilesCount: number
): ConsolidationSummary {
  const totalInstrumentsCount = positions.length;

  // Calcular total estimado (solo si TODAS tienen precio)
  const allHavePrice = positions.every((p) => p.totalValue !== null);
  let totalEstimatedValue: number | null = null;

  if (allHavePrice && positions.length > 0) {
    totalEstimatedValue = positions.reduce((sum, p) => sum + (p.totalValue || 0), 0);
  }

  // Contar posiciones normalizadas
  const positionsByInstrument = positions.reduce((sum, p) => sum + p.components.length, 0);

  // Agrupar por moneda
  const byCurrencyMap = new Map<
    string,
    { instrumentsCount: number; totalValue: number | null }
  >();

  for (const pos of positions) {
    if (!byCurrencyMap.has(pos.currency)) {
      byCurrencyMap.set(pos.currency, {
        instrumentsCount: 0,
        totalValue: 0,
      });
    }

    const entry = byCurrencyMap.get(pos.currency)!;
    entry.instrumentsCount++;

    if (pos.totalValue !== null && entry.totalValue !== null) {
      entry.totalValue += pos.totalValue;
    } else {
      entry.totalValue = null; // Si alguno no tiene precio, invalidar el total
    }
  }

  const byCurrency = Array.from(byCurrencyMap.entries()).map(([currency, data]) => ({
    currency,
    instrumentsCount: data.instrumentsCount,
    totalValue: data.totalValue,
  }));

  return {
    activeFilesCount,
    totalInstrumentsCount,
    totalEstimatedValue,
    positionsByInstrument,
    byCurrency,
  };
}

/**
 * Formatea un número como cantidad con decimales apropiados
 *
 * @param qty - Cantidad a formatear
 * @param decimals - Número de decimales (default: 4)
 * @returns String formateado
 */
export function formatQuantity(qty: number, decimals: number = 4): string {
  return qty.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  });
}

/**
 * Formatea un precio con decimales apropiados
 *
 * @param price - Precio a formatear
 * @param currency - Moneda (opcional, para contexto)
 * @param decimals - Número de decimales (default: 2)
 * @returns String formateado
 */
export function formatPrice(price: number, currency?: string, decimals: number = 2): string {
  return price.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/**
 * Formatea un monto monetario con símbolo de moneda
 *
 * @param amount - Monto a formatear
 * @param currency - Código de moneda (USD, ARS, etc.)
 * @returns String formateado con símbolo de moneda
 */
export function formatCurrency(amount: number, currency: string): string {
  const formatted = formatPrice(amount, currency, 2);
  return `${currency} ${formatted}`;
}

/**
 * Obtiene lista única de monedas de las posiciones
 *
 * @param positions - Array de posiciones consolidadas
 * @returns Array de códigos de moneda únicos
 */
export function getUniqueCurrencies(positions: ConsolidatedPosition[]): string[] {
  const currencies = new Set(positions.map((p) => p.currency));
  return Array.from(currencies).sort();
}

/**
 * Obtiene lista única de mercados de las posiciones
 *
 * @param positions - Array de posiciones consolidadas
 * @returns Array de códigos de mercado únicos (sin nulls)
 */
export function getUniqueMarkets(positions: ConsolidatedPosition[]): string[] {
  const markets = new Set(
    positions.map((p) => p.market).filter((m): m is string => m !== null)
  );
  return Array.from(markets).sort();
}
