# Schema Reference - Integral

## Tablas

### `files`

Almacena metadata de archivos subidos.

```typescript
{
  id: number;              // Serial PK
  name: string;            // Nombre del archivo
  hash: string;            // SHA256 hash (unique)
  mime: string;            // MIME type (text/csv, application/pdf, etc.)
  size: number;            // Tamaño en bytes
  uploadedAt: Date;        // Fecha de subida
  enabled: boolean;        // Soft delete (default: true)
  storageKey: string | null; // Key en storage (S3, Supabase, etc.)
}
```

**Índices**: `files_hash_idx` ON (hash)

### `instruments_map`

Mapeo maestro de instrumentos financieros.

```typescript
{
  instrumentKey: string;   // PK: Clave única del instrumento
  symbol: string;          // Ticker o símbolo
  market: string;          // Mercado (BCBA, NYSE, etc.)
  isin: string | null;     // Código ISIN internacional
  currency: string;        // Moneda (ARS, USD, etc.)
}
```

**Uso**: Tabla maestra para normalización de instrumentos.

### `positions_raw`

Posiciones tal como vienen del archivo, sin procesar.

```typescript
{
  id: number;              // Serial PK
  fileId: number;          // FK -> files.id (CASCADE)
  rowIndex: number;        // Índice de fila en el archivo
  jsonRaw: JsonValue;      // Datos raw en formato JSON
  parsedAt: Date;          // Timestamp del parseo
}
```

**Relaciones**:
- `fileId` -> `files.id` (ON DELETE CASCADE)

**Uso**: Guardar datos crudos antes de normalizar para auditoría y reprocesamiento.

### `positions_normalized`

Posiciones normalizadas y validadas.

```typescript
{
  id: number;              // Serial PK
  fileId: number;          // FK -> files.id (CASCADE)
  instrumentKey: string;   // FK -> instruments_map.instrument_key (RESTRICT)
  symbol: string | null;   // Símbolo (redundante, para queries)
  market: string | null;   // Mercado (redundante, para queries)
  isin: string | null;     // ISIN (redundante, para queries)
  qty: number;             // Cantidad (numeric 20,8)
  price: number | null;    // Precio (numeric 20,8)
  currency: string;        // Moneda
  asOfDate: Date | null;   // Fecha de la posición
  sourceRowRef: string | null; // Referencia a fila origen
  createdAt: Date;         // Timestamp de creación
}
```

**Relaciones**:
- `fileId` -> `files.id` (ON DELETE CASCADE)
- `instrumentKey` -> `instruments_map.instrument_key` (ON DELETE RESTRICT)

**Índices**:
- `positions_normalized_file_id_idx` ON (file_id)
- `positions_normalized_instrument_key_idx` ON (instrument_key)
- `positions_normalized_symbol_market_idx` ON (symbol, market)

---

## Diagrama ER

```
┌─────────────────┐
│     files       │
│─────────────────│
│ id (PK)         │◄─────┐
│ name            │      │
│ hash (unique)   │      │ ON DELETE CASCADE
│ mime            │      │
│ size            │      │
│ uploaded_at     │      │
│ enabled         │      │
│ storage_key     │      │
└─────────────────┘      │
                         │
         ┌───────────────┴─────────────────┐
         │                                 │
┌────────┴────────────┐      ┌────────────┴────────────┐
│  positions_raw      │      │ positions_normalized    │
│─────────────────────│      │─────────────────────────│
│ id (PK)             │      │ id (PK)                 │
│ file_id (FK)        │      │ file_id (FK)            │
│ row_index           │      │ instrument_key (FK) ────┼──┐
│ json_raw (jsonb)    │      │ symbol                  │  │
│ parsed_at           │      │ market                  │  │
└─────────────────────┘      │ isin                    │  │
                             │ qty                     │  │
                             │ price                   │  │
                             │ currency                │  │
                             │ as_of_date              │  │
                             │ source_row_ref          │  │
                             │ created_at              │  │
                             └─────────────────────────┘  │
                                                          │
                             ┌────────────────────────────┘
                             │ ON DELETE RESTRICT
                             │
                    ┌────────┴────────────┐
                    │ instruments_map     │
                    │─────────────────────│
                    │ instrument_key (PK) │
                    │ symbol              │
                    │ market              │
                    │ isin                │
                    │ currency            │
                    └─────────────────────┘
```

---

## Flujo de Datos

### 1. Upload de Archivo

```
Usuario sube archivo
        ↓
   Calcular hash
        ↓
   Verificar duplicado (files.hash)
        ↓
   Guardar metadata en `files`
        ↓
   Guardar en storage (opcional)
        ↓
   Retornar file.id
```

### 2. Parsing

```
   file.id
        ↓
   Parser detecta tipo (CSV, XLSX, PDF)
        ↓
   Lee y parsea filas
        ↓
   Para cada fila:
     - Guardar en `positions_raw` (json_raw)
        ↓
   Retornar count de rows
```

### 3. Normalización

```
   positions_raw rows
        ↓
   Para cada row:
     - Extraer campos
     - Validar tipos
     - Buscar/crear instrument en `instruments_map`
     - Insertar en `positions_normalized`
        ↓
   Retornar count normalizado
```

### 4. Consolidación

```
Query: SELECT
  instrument_key,
  SUM(qty) as total_qty,
  AVG(price) as avg_price
FROM positions_normalized
GROUP BY instrument_key
```

---

## Queries Comunes

### Obtener posiciones de un archivo

```sql
SELECT * FROM positions_normalized
WHERE file_id = $1
ORDER BY created_at DESC;
```

### Consolidar posiciones por instrumento

```sql
SELECT
  pn.instrument_key,
  im.symbol,
  im.market,
  im.currency,
  SUM(pn.qty) as total_qty,
  AVG(pn.price) as avg_price,
  COUNT(*) as position_count
FROM positions_normalized pn
JOIN instruments_map im ON pn.instrument_key = im.instrument_key
GROUP BY pn.instrument_key, im.symbol, im.market, im.currency;
```

### Buscar archivos duplicados

```sql
SELECT * FROM files
WHERE hash = $1;
```

### Obtener posiciones raw de un archivo

```sql
SELECT * FROM positions_raw
WHERE file_id = $1
ORDER BY row_index;
```

### Eliminar archivo y sus datos relacionados

```sql
-- Cascadea a positions_raw y positions_normalized
DELETE FROM files WHERE id = $1;
```

---

## Repositories

Todos los repos están en `src/lib/data/`:

### `filesRepo`

```typescript
filesRepo.getAll({ includeDisabled?: boolean })
filesRepo.getById(id: number)
filesRepo.getByHash(hash: string)
filesRepo.create(data: NewFile)
filesRepo.update(id: number, data: Partial<NewFile>)
filesRepo.disable(id: number)  // Soft delete
filesRepo.enable(id: number)
filesRepo.delete(id: number)   // Hard delete
filesRepo.count()
```

### `positionsRawRepo`

```typescript
positionsRawRepo.getByFileId(fileId: number)
positionsRawRepo.getById(id: number)
positionsRawRepo.create(data: NewPositionRaw)
positionsRawRepo.createMany(data: NewPositionRaw[])
positionsRawRepo.deleteByFileId(fileId: number)
positionsRawRepo.delete(id: number)
positionsRawRepo.countByFileId(fileId: number)
```

### `positionsNormalizedRepo`

```typescript
positionsNormalizedRepo.getByFileId(fileId: number)
positionsNormalizedRepo.getById(id: number)
positionsNormalizedRepo.getByInstrumentKey(instrumentKey: string)
positionsNormalizedRepo.getBySymbolAndMarket(symbol: string, market: string)
positionsNormalizedRepo.getAll()
positionsNormalizedRepo.getConsolidated()  // Agrupadas por instrument
positionsNormalizedRepo.create(data: NewPositionNormalized)
positionsNormalizedRepo.createMany(data: NewPositionNormalized[])
positionsNormalizedRepo.update(id: number, data: Partial<NewPositionNormalized>)
positionsNormalizedRepo.deleteByFileId(fileId: number)
positionsNormalizedRepo.delete(id: number)
positionsNormalizedRepo.countByFileId(fileId: number)
```

### `instrumentsMapRepo`

```typescript
instrumentsMapRepo.getAll()
instrumentsMapRepo.getByKey(instrumentKey: string)
instrumentsMapRepo.getBySymbolAndMarket(symbol: string, market: string)
instrumentsMapRepo.getByIsin(isin: string)
instrumentsMapRepo.create(data: NewInstrumentMap)
instrumentsMapRepo.createMany(data: NewInstrumentMap[])
instrumentsMapRepo.update(instrumentKey: string, data: Partial<NewInstrumentMap>)
instrumentsMapRepo.upsert(data: NewInstrumentMap)
instrumentsMapRepo.delete(instrumentKey: string)
```

---

## API Endpoints

### Files

```
GET    /api/files?includeDisabled=false
POST   /api/files
GET    /api/files/:id
PATCH  /api/files/:id
DELETE /api/files/:id
```

### Positions

```
GET    /api/positions?fileId=123
GET    /api/positions?instrumentKey=GGAL.BCBA
GET    /api/positions  (all)
POST   /api/positions
GET    /api/positions/consolidated
```

---

## Validaciones

Todas las validaciones están en `src/db/schema.ts` usando Zod:

- `files`: name, hash, mime, size requeridos
- `positions_raw`: fileId, rowIndex requeridos, jsonRaw es object o array
- `instruments_map`: instrumentKey, symbol, market, currency requeridos
- `positions_normalized`: fileId, instrumentKey, qty, currency requeridos
  - qty y price con regex para formato decimal

---

## Consideraciones de Diseño

### ¿Por qué guardar positions_raw?

- **Auditoría**: Ver datos originales sin procesar
- **Reprocesamiento**: Si la lógica de normalización cambia, reprocesar sin reuploload
- **Debug**: Comparar raw vs normalized para identificar bugs

### ¿Por qué duplicar symbol/market en positions_normalized?

- **Performance**: Evitar JOINs en queries comunes
- **Denormalización controlada**: Los valores pueden actualizarse desde instruments_map

### ¿Por qué ON DELETE RESTRICT en instrument_key?

- **Integridad**: No permitir borrar instrumentos que tienen posiciones
- **Safety**: Forzar cleanup manual de posiciones antes de borrar instrumento

### ¿Por qué soft delete (enabled) en files?

- **Recuperación**: Poder recuperar archivos "eliminados"
- **Auditoría**: Mantener registro de qué se subió aunque se marque como eliminado
