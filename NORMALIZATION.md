# Sistema de Normalización - Integral

## Descripción General

El sistema de normalización transforma filas parseadas de archivos en posiciones normalizadas listas para análisis y consolidación. Incluye:

- **Mapeo inteligente** de columnas usando heurísticas
- **Normalización de datos** a formato estándar
- **Generación de claves** de instrumentos (instrument_key)
- **Gestión de instrumentos** en tabla maestra
- **Rebuilding** de posiciones desde datos raw

## Flujo Completo

```
1. Upload de archivo
        ↓
2. Parse (CSV/XLSX/PDF/Imagen)
        ↓
3. Guardar en positions_raw
        ↓
4. Inferir mapeo de columnas (inferMapping)
        ↓
5. Normalizar filas (normalizeRows)
        ↓
6. Crear/actualizar instruments_map
        ↓
7. Guardar en positions_normalized
        ↓
8. Consolidación y análisis
```

## Tipos Principales

### ColumnMapping

Mapeo de columnas del archivo a campos normalizados:

```typescript
interface ColumnMapping {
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
```

### NormalizedPosition

Posición normalizada:

```typescript
interface NormalizedPosition {
  fileId: number;
  instrumentKey: string;      // Clave única: ISIN > Symbol.Market > Symbol
  symbol: string | null;
  market: string | null;
  isin: string | null;
  qty: number;
  price: number | null;
  currency: string;
  asOfDate: string | null;    // ISO date
  sourceRowRef: string;       // "fileId:rowIndex"
}
```

## API Principal

### `inferMapping(rows)`

Infiere el mapeo de columnas basándose en heurísticas.

```typescript
import { inferMapping } from "@/lib/domain";

const rows = [
  { ticker: "GGAL", cantidad: 100, moneda: "ARS", precio: 1234.56 },
  // ...más filas
];

const mapping = inferMapping(rows);
console.log(mapping);
// {
//   ticker: "ticker",
//   symbol: "ticker",  // alias
//   qty: "cantidad",
//   currency: "moneda",
//   price: "precio"
// }
```

**Heurísticas de detección:**

| Campo | Patrones detectados |
|-------|---------------------|
| ticker/symbol | ticker, symbol, símbolo, especie, codigo |
| isin | isin, codigo_isin, isin_code |
| market | market, mercado, plaza, bolsa, exchange |
| qty | qty, quantity, cantidad, tenencia, saldo, shares |
| price | price, precio, cotización, valor, quote |
| currency | currency, moneda, divisa, ccy |
| date | date, fecha, as_of, as_of_date, fecha_posicion |

**Características:**
- ✅ Case-insensitive
- ✅ Soporte español e inglés
- ✅ Aliases automáticos (ticker ↔ symbol, qty ↔ quantity)
- ✅ Múltiples variantes por campo

### `normalizeRows(rows, mapping, fileId)`

Normaliza filas usando el mapeo detectado.

```typescript
import { normalizeRows } from "@/lib/domain";

const normalized = normalizeRows(rows, mapping, fileId);

console.log(normalized[0]);
// {
//   fileId: 1,
//   instrumentKey: "GGAL.BCBA",
//   symbol: "GGAL",
//   market: "BCBA",
//   isin: null,
//   qty: 100,
//   price: 1234.56,
//   currency: "ARS",
//   asOfDate: "2023-12-31T00:00:00.000Z",
//   sourceRowRef: "1:0"
// }
```

**Reglas de normalización:**

1. **instrument_key (prioridad):**
   - Si ISIN existe → `ISIN` (ej: "US0378331005")
   - Si symbol y market → `SYMBOL.MARKET` (ej: "GGAL.BCBA")
   - Solo symbol → `SYMBOL` (ej: "BTCUSD")

2. **Campos requeridos:**
   - `qty` (cantidad)
   - `currency` (moneda)
   - Al menos `symbol` o `isin`

3. **Campos opcionales:**
   - `price` (puede ser null)
   - `market` (puede ser null)
   - `asOfDate` (puede ser null)

4. **Conversión de tipos:**
   - Cantidades y precios: string → number
   - Fechas: cualquier formato → ISO string
   - instrument_key: uppercased

5. **Validación:**
   - Skip filas sin campos requeridos
   - Skip cantidades inválidas (NaN)
   - Log warnings para filas problemáticas

### `rebuildNormalizedForFile(fileId)`

Reconstruye posiciones normalizadas para un archivo.

```typescript
import { rebuildNormalizedForFile } from "@/lib/domain";

const result = await rebuildNormalizedForFile(1);

console.log(result);
// {
//   success: true,
//   rawCount: 150,
//   normalizedCount: 148,
//   instrumentsCreated: 45
// }
```

**Proceso:**

1. Obtiene positions_raw del archivo
2. Borra positions_normalized existentes
3. Infiere mapeo de columnas
4. Normaliza todas las filas
5. Crea/actualiza instruments_map
6. Guarda positions_normalized
7. Retorna estadísticas

**Uso:**
- Reprocesar archivo después de fix en parser
- Cambios en lógica de normalización
- Corrección de errores de mapeo

### `rebuildAllNormalized()`

Reconstruye todas las posiciones de todos los archivos.

```typescript
import { rebuildAllNormalized } from "@/lib/domain";

const result = await rebuildAllNormalized();

console.log(result);
// {
//   success: true,
//   filesProcessed: 5,
//   totalRaw: 750,
//   totalNormalized: 735,
//   totalInstruments: 120,
//   errors: []
// }
```

**Uso:**
- Migración de esquema
- Rebuild completo del sistema
- Sincronización after bulk changes

## API Endpoint

### POST /api/positions/rebuild

Reconstruye posiciones normalizadas.

**Rebuild de un archivo:**

```bash
curl -X POST http://localhost:3000/api/positions/rebuild \
  -H "Content-Type: application/json" \
  -d '{"fileId": 1}'
```

**Response:**
```json
{
  "success": true,
  "fileId": 1,
  "rawCount": 150,
  "normalizedCount": 148,
  "instrumentsCreated": 45,
  "message": "Successfully rebuilt file 1: 148/150 positions normalized"
}
```

**Rebuild de todos los archivos:**

```bash
curl -X POST http://localhost:3000/api/positions/rebuild \
  -H "Content-Type: application/json" \
  -d '{}'
```

**Response:**
```json
{
  "success": true,
  "filesProcessed": 5,
  "totalRaw": 750,
  "totalNormalized": 735,
  "totalInstruments": 120,
  "message": "Successfully rebuilt all files: 735/750 positions normalized from 5 files"
}
```

**Status codes:**
- `200`: Éxito completo
- `207`: Multi-Status (algunos archivos fallaron)
- `400`: Request inválido
- `500`: Error del servidor

## Ejemplos de Uso

### Ejemplo 1: Pipeline Completo

```typescript
import { parseFile } from "@/lib/parsers";
import { inferMapping, normalizeRows } from "@/lib/domain";
import { positionsRawRepo, positionsNormalizedRepo, instrumentsMapRepo } from "@/lib/data";

// 1. Parse archivo
const parseResult = await parseFile(buffer, mime, filename);

// 2. Guardar raw positions
const rawPositions = parseResult.rows.map((row, index) => ({
  fileId,
  rowIndex: index,
  jsonRaw: row,
  parsedAt: new Date(),
}));
await positionsRawRepo.createMany(rawPositions);

// 3. Inferir mapeo
const mapping = inferMapping(parseResult.rows);
console.log("Detected columns:", mapping);

// 4. Normalizar
const normalized = normalizeRows(parseResult.rows, mapping, fileId);
console.log(`Normalized ${normalized.length}/${parseResult.rows.length} rows`);

// 5. Crear instrumentos
for (const pos of normalized) {
  await instrumentsMapRepo.upsert({
    instrumentKey: pos.instrumentKey,
    symbol: pos.symbol || pos.instrumentKey,
    market: pos.market || "UNKNOWN",
    isin: pos.isin,
    currency: pos.currency,
  });
}

// 6. Guardar normalized positions
await positionsNormalizedRepo.createMany(
  normalized.map(pos => ({
    fileId: pos.fileId,
    instrumentKey: pos.instrumentKey,
    symbol: pos.symbol || undefined,
    market: pos.market || undefined,
    isin: pos.isin || undefined,
    qty: String(pos.qty),
    price: pos.price ? String(pos.price) : undefined,
    currency: pos.currency,
    asOfDate: pos.asOfDate ? new Date(pos.asOfDate) : undefined,
    sourceRowRef: pos.sourceRowRef,
  }))
);
```

### Ejemplo 2: Rebuild Manual

```typescript
import { rebuildNormalizedForFile } from "@/lib/domain";

// Rebuild específico
const result = await rebuildNormalizedForFile(fileId);

if (result.success) {
  console.log(`✅ Rebuilt file ${fileId}`);
  console.log(`   Raw: ${result.rawCount}`);
  console.log(`   Normalized: ${result.normalizedCount}`);
  console.log(`   Instruments: ${result.instrumentsCreated}`);
} else {
  console.error(`❌ Failed: ${result.error}`);
}
```

### Ejemplo 3: Rebuild con UI

```typescript
"use client";

import { useState } from "react";

export function RebuildButton({ fileId }: { fileId?: number }) {
  const [loading, setLoading] = useState(false);

  const handleRebuild = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/positions/rebuild", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(fileId ? { fileId } : {}),
      });

      const data = await response.json();

      if (data.success) {
        alert(`✅ Rebuilt successfully!\n${data.message}`);
      } else {
        alert(`❌ Failed: ${data.error || data.errors?.join(", ")}`);
      }
    } catch (error) {
      alert(`❌ Error: ${error instanceof Error ? error.message : "Unknown"}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <button onClick={handleRebuild} disabled={loading}>
      {loading ? "Rebuilding..." : fileId ? `Rebuild File ${fileId}` : "Rebuild All"}
    </button>
  );
}
```

## Testing

### Ejecutar Tests

```bash
# Tests de normalización
npm run test:run -- src/lib/domain/normalize.test.ts

# Todos los tests
npm test
```

### Tests Incluidos

**Column Mapping (9 tests):**
- Mapeo de nombres estándar (inglés/español)
- Nombres alternativos (especie, plaza, tenencia)
- Detección de ISIN
- Variaciones de fecha
- Case-insensitive
- Aliases automáticos
- Columnas faltantes

**Normalization (13 tests):**
- Normalización básica
- Generación de instrument_key (ISIN/Symbol+Market/Symbol)
- Skip de filas inválidas
- Precios null
- Normalización de fechas
- Múltiples filas
- String numbers
- Uppercase de instrument_key
- Preservación de campos

**Total: 22 tests pasando** ✅

## Casos Borde y Edge Cases

### 1. Archivos sin Market

```typescript
const rows = [
  { ticker: "BTCUSD", qty: 0.5, currency: "USD" }
];
const mapping = inferMapping(rows);
const normalized = normalizeRows(rows, mapping, 1);

// instrument_key = "BTCUSD" (solo symbol)
// market = null
```

### 2. Solo ISIN (sin Symbol)

```typescript
const rows = [
  { isin: "US0378331005", qty: 10, currency: "USD" }
];
// instrument_key = "US0378331005"
// symbol = null
```

### 3. Precios Missing

```typescript
const rows = [
  { ticker: "GGAL", qty: 100, currency: "ARS" }
  // Sin columna price
];
// price = null (válido)
```

### 4. Múltiples Formatos de Fecha

```typescript
const rows = [
  { ticker: "A", qty: 1, currency: "USD", fecha: "31/12/2023" },
  { ticker: "B", qty: 1, currency: "USD", fecha: "2023-12-31" },
  { ticker: "C", qty: 1, currency: "USD", fecha: "31-12-2023" },
];
// Todas se normalizan a ISO: "2023-12-31T..."
```

### 5. Filas Parcialmente Válidas

```typescript
const rows = [
  { ticker: "GGAL", qty: 100, currency: "ARS" },     // ✓ Válida
  { ticker: "YPF", currency: "USD" },                 // ✗ Sin qty
  { qty: 50, currency: "ARS" },                       // ✗ Sin symbol/isin
  { ticker: "PAMP", qty: "invalid", currency: "ARS" } // ✗ Qty inválido
];

const normalized = normalizeRows(rows, mapping, 1);
// normalized.length === 1 (solo la primera)
// Se logean warnings para las inválidas
```

## Troubleshooting

### Problema: Mapeo no detecta columnas

**Causa**: Nombres de columnas no estándar.

**Solución**:
1. Verificar nombres de columnas en archivo raw
2. Agregar patrones a `COLUMN_PATTERNS` en `normalize.ts`
3. O mapear manualmente:

```typescript
const customMapping: ColumnMapping = {
  ticker: "codigo_papel",
  qty: "nominal",
  currency: "mon",
  price: "cotiz",
};

const normalized = normalizeRows(rows, customMapping, fileId);
```

### Problema: Todas las filas se skippean

**Causa**: Falta qty o currency en el mapeo.

**Debug**:
```typescript
const mapping = inferMapping(rows);
console.log("Mapping:", mapping);

if (!mapping.qty && !mapping.quantity) {
  console.error("❌ No quantity column detected!");
}
if (!mapping.currency) {
  console.error("❌ No currency column detected!");
}
```

### Problema: instrument_key duplicados

**Causa**: Múltiples rows con mismo symbol pero datos diferentes.

**Solución**: Esto es válido. Las posiciones se agrupan en consolidación.

```typescript
// Dos archivos con GGAL.BCBA
// File 1: GGAL.BCBA, qty: 100
// File 2: GGAL.BCBA, qty: 50
// Total consolidado: 150
```

### Problema: Rebuild falla con "no quantity column"

**Causa**: Archivo parseado sin columna de cantidad.

**Solución**:
1. Verificar archivo original
2. Re-parsear con opciones correctas
3. O deshabilitar archivo:

```typescript
await filesRepo.disable(fileId);
```

## Performance

### Benchmarks

| Operación | Filas | Tiempo | Throughput |
|-----------|-------|--------|------------|
| inferMapping | 1000 | ~5ms | 200k rows/s |
| normalizeRows | 1000 | ~50ms | 20k rows/s |
| rebuildFile | 1000 | ~500ms | 2k rows/s |
| rebuildAll (5 files) | 5000 | ~2.5s | 2k rows/s |

### Optimizaciones

**Para archivos grandes:**
- Procesar en batches de 1000 rows
- Usar `createMany` en vez de `create` individual
- Limitar concurrent rebuilds

**Para rebuild masivo:**
- Ejecutar en background job
- Mostrar progress bar
- Permitir cancelación

## Próximos Pasos

1. **Validación avanzada**: Zod schemas para posiciones normalizadas
2. **Enriquecimiento**: Lookup de datos adicionales (prices, fundamentals)
3. **Consolidación**: Agregar por instrument_key, currency, etc.
4. **Reporting**: Generación de reportes desde positions_normalized
5. **UI**: Componente para ver/editar mappings
6. **Webhooks**: Notificar cuando rebuild completa

## Referencias

- [Schema Reference](./SCHEMA_REFERENCE.md) - Estructura de base de datos
- [Parsers](./PARSERS.md) - Sistema de parseo
- [Upload System](./UPLOAD_SYSTEM.md) - Sistema de upload
