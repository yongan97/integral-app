import type { ParsedRow } from "@/lib/parsers";
import { normalizeDate, normalizeString } from "@/lib/parsers";
import { positionsRawRepo, positionsNormalizedRepo, instrumentsMapRepo } from "@/lib/data";

/**
 * Mapeo de columnas del archivo a campos normalizados
 */
export interface ColumnMapping {
  ticker?: string;      // Columna con ticker/symbol
  symbol?: string;      // Alias para ticker
  isin?: string;        // Columna con ISIN
  market?: string;      // Columna con mercado
  qty?: string;         // Columna con cantidad
  quantity?: string;    // Alias para qty
  price?: string;       // Columna con precio
  currency?: string;    // Columna con moneda
  date?: string;        // Columna con fecha
  asOfDate?: string;    // Alias para date
  nominalValue?: string; // Valor nominal (bonds)
  coupon?: string;      // Cupón (bonds)
}

/**
 * Posición normalizada lista para guardar
 */
export interface NormalizedPosition {
  fileId: number;
  instrumentKey: string;
  symbol: string | null;
  market: string | null;
  isin: string | null;
  qty: number;
  price: number | null;
  currency: string;
  asOfDate: string | null;
  sourceRowRef: string;
}

/**
 * Patrones de nombres de columnas para cada campo
 */
const COLUMN_PATTERNS: Record<keyof ColumnMapping, RegExp[]> = {
  ticker: [
    /^ticker$/i,
    /^symbol$/i,
    /^simbolo$/i,
    /^símbolo$/i,
    /^smbolo$/i,
    /^especie$/i,
    /^codigo$/i,
    /^código$/i,
  ],
  symbol: [
    /^symbol$/i,
    /^ticker$/i,
    /^simbolo$/i,
    /^símbolo$/i,
    /^smbolo$/i,
  ],
  isin: [
    /^isin$/i,
    /^codigo_isin$/i,
    /^isin_code$/i,
  ],
  market: [
    /^market$/i,
    /^mercado$/i,
    /^plaza$/i,
    /^bolsa$/i,
    /^exchange$/i,
  ],
  qty: [
    /^qty$/i,
    /^quantity$/i,
    /^cantidad$/i,
    /^tenencia$/i,
    /^saldo$/i,
    /^shares$/i,
  ],
  quantity: [
    /^quantity$/i,
    /^cantidad$/i,
  ],
  price: [
    /^price$/i,
    /^precio$/i,
    /^cotizacion$/i,
    /^cotización$/i,
    /^valor$/i,
    /^quote$/i,
  ],
  currency: [
    /^currency$/i,
    /^moneda$/i,
    /^divisa$/i,
    /^ccy$/i,
  ],
  date: [
    /^date$/i,
    /^fecha$/i,
    /^as_of$/i,
    /^as_of_date$/i,
    /^fecha_posicion$/i,
    /^fecha_cierre$/i,
  ],
  asOfDate: [
    /^as_of_date$/i,
    /^as_of$/i,
    /^fecha$/i,
  ],
  nominalValue: [
    /^valor_nominal$/i,
    /^nominal$/i,
    /^face_value$/i,
  ],
  coupon: [
    /^cupon$/i,
    /^cupón$/i,
    /^coupon$/i,
    /^tasa$/i,
    /^rate$/i,
  ],
};

/**
 * Infiere el mapeo de columnas basándose en heurísticas
 *
 * @param rows - Filas parseadas
 * @returns Mapeo de columnas detectado
 */
export function inferMapping(rows: ParsedRow[]): ColumnMapping {
  if (rows.length === 0) {
    return {};
  }

  const mapping: ColumnMapping = {};
  const sampleRow = rows[0];
  const columnNames = Object.keys(sampleRow);

  // Para cada campo que queremos mapear
  for (const [field, patterns] of Object.entries(COLUMN_PATTERNS)) {
    // Buscar la primera columna que coincida con algún patrón
    for (const columnName of columnNames) {
      const normalized = columnName.toLowerCase().trim();

      for (const pattern of patterns) {
        if (pattern.test(normalized)) {
          mapping[field as keyof ColumnMapping] = columnName;
          break;
        }
      }

      if (mapping[field as keyof ColumnMapping]) {
        break;
      }
    }
  }

  // Aliases: si encontramos "ticker" pero no "symbol", copiar
  if (mapping.ticker && !mapping.symbol) {
    mapping.symbol = mapping.ticker;
  }
  if (mapping.symbol && !mapping.ticker) {
    mapping.ticker = mapping.symbol;
  }

  // Aliases para cantidad
  if (mapping.qty && !mapping.quantity) {
    mapping.quantity = mapping.qty;
  }
  if (mapping.quantity && !mapping.qty) {
    mapping.qty = mapping.quantity;
  }

  // Aliases para fecha
  if (mapping.date && !mapping.asOfDate) {
    mapping.asOfDate = mapping.date;
  }
  if (mapping.asOfDate && !mapping.date) {
    mapping.date = mapping.asOfDate;
  }

  return mapping;
}

/**
 * Genera instrument_key basado en disponibilidad de campos
 *
 * Prioridad:
 * 1. ISIN (más confiable)
 * 2. Symbol + Market
 * 3. Symbol solo
 *
 * @param symbol - Símbolo del instrumento
 * @param market - Mercado
 * @param isin - Código ISIN
 * @returns Clave única del instrumento
 */
function generateInstrumentKey(
  symbol: string | null,
  market: string | null,
  isin: string | null
): string {
  // Prioridad 1: ISIN
  if (isin) {
    return isin.toUpperCase();
  }

  // Prioridad 2: Symbol + Market
  if (symbol && market) {
    return `${symbol.toUpperCase()}.${market.toUpperCase()}`;
  }

  // Prioridad 3: Symbol solo
  if (symbol) {
    return symbol.toUpperCase();
  }

  throw new Error("Cannot generate instrument_key: no symbol, market, or ISIN provided");
}

/**
 * Normaliza una fila parseada a posición normalizada
 *
 * @param row - Fila parseada
 * @param mapping - Mapeo de columnas
 * @param fileId - ID del archivo
 * @param rowIndex - Índice de la fila
 * @returns Posición normalizada o null si falta información crítica
 */
function normalizeRow(
  row: ParsedRow,
  mapping: ColumnMapping,
  fileId: number,
  rowIndex: number
): NormalizedPosition | null {
  try {
    // Extraer campos usando el mapeo
    const symbolCol = mapping.symbol || mapping.ticker;
    const marketCol = mapping.market;
    const isinCol = mapping.isin;
    const qtyCol = mapping.qty || mapping.quantity;
    const priceCol = mapping.price;
    const currencyCol = mapping.currency;
    const dateCol = mapping.date || mapping.asOfDate;

    // Campos requeridos
    if (!qtyCol) {
      console.warn(`Row ${rowIndex}: Missing quantity column`);
      return null;
    }

    if (!currencyCol) {
      console.warn(`Row ${rowIndex}: Missing currency column`);
      return null;
    }

    // Extraer valores
    const symbol = symbolCol ? normalizeString(String(row[symbolCol] || "")) : null;
    const market = marketCol ? normalizeString(String(row[marketCol] || "")) : null;
    const isin = isinCol ? normalizeString(String(row[isinCol] || "")) : null;

    // Al menos uno de symbol o isin debe existir
    if (!symbol && !isin) {
      console.warn(`Row ${rowIndex}: Missing both symbol and ISIN`);
      return null;
    }

    const qtyValue = row[qtyCol];
    if (qtyValue === null || qtyValue === undefined) {
      console.warn(`Row ${rowIndex}: Quantity is null`);
      return null;
    }

    const qty = typeof qtyValue === "number" ? qtyValue : parseFloat(String(qtyValue));
    if (isNaN(qty)) {
      console.warn(`Row ${rowIndex}: Invalid quantity: ${qtyValue}`);
      return null;
    }

    const currencyValue = row[currencyCol];
    if (!currencyValue) {
      console.warn(`Row ${rowIndex}: Currency is empty`);
      return null;
    }
    const currency = normalizeString(String(currencyValue));
    if (!currency) {
      console.warn(`Row ${rowIndex}: Currency normalization failed`);
      return null;
    }

    // Campos opcionales
    const priceValue = priceCol ? row[priceCol] : null;
    const price =
      priceValue !== null && priceValue !== undefined
        ? typeof priceValue === "number"
          ? priceValue
          : parseFloat(String(priceValue))
        : null;

    const dateValue = dateCol ? row[dateCol] : null;
    const asOfDate = dateValue ? normalizeDate(dateValue) : null;

    // Generar instrument_key
    const instrumentKey = generateInstrumentKey(symbol, market, isin);

    // Source row reference
    const sourceRowRef = `${fileId}:${rowIndex}`;

    return {
      fileId,
      instrumentKey,
      symbol,
      market,
      isin,
      qty,
      price: price && !isNaN(price) ? price : null,
      currency,
      asOfDate,
      sourceRowRef,
    };
  } catch (error) {
    console.error(`Error normalizing row ${rowIndex}:`, error);
    return null;
  }
}

/**
 * Normaliza múltiples filas usando un mapeo
 *
 * @param rows - Filas parseadas
 * @param mapping - Mapeo de columnas
 * @param fileId - ID del archivo
 * @returns Array de posiciones normalizadas (filtrando nulls)
 */
export function normalizeRows(
  rows: ParsedRow[],
  mapping: ColumnMapping,
  fileId: number
): NormalizedPosition[] {
  const normalized: NormalizedPosition[] = [];

  for (let i = 0; i < rows.length; i++) {
    const normalizedRow = normalizeRow(rows[i], mapping, fileId, i);
    if (normalizedRow) {
      normalized.push(normalizedRow);
    }
  }

  console.log(
    `Normalized ${normalized.length}/${rows.length} rows for file ${fileId}`
  );

  return normalized;
}

/**
 * Reconstruye las posiciones normalizadas para un archivo
 *
 * 1. Obtiene todas las posiciones raw del archivo
 * 2. Borra las posiciones normalizadas existentes
 * 3. Infiere el mapeo de columnas
 * 4. Normaliza las filas
 * 5. Crea/actualiza instrumentos en instruments_map
 * 6. Guarda las posiciones normalizadas
 *
 * @param fileId - ID del archivo a reprocesar
 * @returns Estadísticas del rebuild
 */
export async function rebuildNormalizedForFile(fileId: number): Promise<{
  success: boolean;
  rawCount: number;
  normalizedCount: number;
  instrumentsCreated: number;
  error?: string;
}> {
  try {
    console.log(`[Rebuild] Starting rebuild for file ${fileId}`);

    // 1. Obtener posiciones raw
    const rawPositions = await positionsRawRepo.getByFileId(fileId);

    if (rawPositions.length === 0) {
      console.warn(`[Rebuild] No raw positions found for file ${fileId}`);
      return {
        success: true,
        rawCount: 0,
        normalizedCount: 0,
        instrumentsCreated: 0,
      };
    }

    console.log(`[Rebuild] Found ${rawPositions.length} raw positions`);

    // 2. Borrar posiciones normalizadas existentes
    await positionsNormalizedRepo.deleteByFileId(fileId);
    console.log(`[Rebuild] Deleted existing normalized positions`);

    // 3. Convertir raw positions a ParsedRow[]
    const rows: ParsedRow[] = rawPositions.map((pos) => pos.jsonRaw as ParsedRow);

    // 4. Inferir mapeo
    const mapping = inferMapping(rows);
    console.log(`[Rebuild] Inferred mapping:`, mapping);

    // Validar que tenemos al menos qty y currency
    if (!mapping.qty && !mapping.quantity) {
      throw new Error("Cannot rebuild: no quantity column found in mapping");
    }
    if (!mapping.currency) {
      throw new Error("Cannot rebuild: no currency column found in mapping");
    }

    // 5. Normalizar filas
    const normalizedPositions = normalizeRows(rows, mapping, fileId);

    if (normalizedPositions.length === 0) {
      console.warn(`[Rebuild] No positions could be normalized for file ${fileId}`);
      return {
        success: true,
        rawCount: rawPositions.length,
        normalizedCount: 0,
        instrumentsCreated: 0,
      };
    }

    // 6. Crear/actualizar instrumentos en instruments_map
    const instrumentsSet = new Set<string>();
    for (const pos of normalizedPositions) {
      instrumentsSet.add(pos.instrumentKey);

      // Check if instrument exists
      const existing = await instrumentsMapRepo.getByKey(pos.instrumentKey);

      if (!existing) {
        // Create new instrument
        await instrumentsMapRepo.create({
          instrumentKey: pos.instrumentKey,
          symbol: pos.symbol || pos.instrumentKey,
          market: pos.market || "UNKNOWN",
          isin: pos.isin || undefined,
          currency: pos.currency,
        });
      } else {
        // Update if we have better data (e.g., ISIN was missing)
        if (pos.isin && !existing.isin) {
          await instrumentsMapRepo.update(pos.instrumentKey, {
            isin: pos.isin,
          });
        }
      }
    }

    console.log(`[Rebuild] Created/updated ${instrumentsSet.size} instruments`);

    // 7. Guardar posiciones normalizadas
    await positionsNormalizedRepo.createMany(
      normalizedPositions.map((pos) => ({
        fileId: pos.fileId,
        instrumentKey: pos.instrumentKey,
        symbol: pos.symbol || undefined,
        market: pos.market || undefined,
        isin: pos.isin || undefined,
        qty: String(pos.qty), // Drizzle espera string para numeric
        price: pos.price !== null ? String(pos.price) : undefined,
        currency: pos.currency,
        asOfDate: pos.asOfDate ? new Date(pos.asOfDate) : undefined,
        sourceRowRef: pos.sourceRowRef,
      }))
    );

    console.log(`[Rebuild] Saved ${normalizedPositions.length} normalized positions`);

    return {
      success: true,
      rawCount: rawPositions.length,
      normalizedCount: normalizedPositions.length,
      instrumentsCreated: instrumentsSet.size,
    };
  } catch (error) {
    console.error(`[Rebuild] Error rebuilding file ${fileId}:`, error);
    return {
      success: false,
      rawCount: 0,
      normalizedCount: 0,
      instrumentsCreated: 0,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

/**
 * Reconstruye todas las posiciones normalizadas de todos los archivos
 *
 * @returns Estadísticas agregadas del rebuild
 */
export async function rebuildAllNormalized(): Promise<{
  success: boolean;
  filesProcessed: number;
  totalRaw: number;
  totalNormalized: number;
  totalInstruments: number;
  errors: string[];
}> {
  try {
    console.log(`[Rebuild All] Starting rebuild for all files`);

    // Obtener todos los archivos habilitados
    const { filesRepo } = await import("@/lib/data");
    const files = await filesRepo.getAll({ includeDisabled: false });

    console.log(`[Rebuild All] Found ${files.length} enabled files`);

    const results = {
      success: true,
      filesProcessed: 0,
      totalRaw: 0,
      totalNormalized: 0,
      totalInstruments: 0,
      errors: [] as string[],
    };

    for (const file of files) {
      console.log(`[Rebuild All] Processing file ${file.id}: ${file.name}`);

      const result = await rebuildNormalizedForFile(file.id);

      if (result.success) {
        results.filesProcessed++;
        results.totalRaw += result.rawCount;
        results.totalNormalized += result.normalizedCount;
        results.totalInstruments += result.instrumentsCreated;
      } else {
        results.errors.push(
          `File ${file.id} (${file.name}): ${result.error || "Unknown error"}`
        );
      }
    }

    if (results.errors.length > 0) {
      results.success = false;
    }

    console.log(`[Rebuild All] Completed:`, results);

    return results;
  } catch (error) {
    console.error(`[Rebuild All] Fatal error:`, error);
    return {
      success: false,
      filesProcessed: 0,
      totalRaw: 0,
      totalNormalized: 0,
      totalInstruments: 0,
      errors: [error instanceof Error ? error.message : String(error)],
    };
  }
}
