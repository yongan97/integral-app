# Migraciones de Base de Datos

## Comandos Principales

### Generar Migraciones
Cuando modificas el schema en `src/db/schema.ts`:

```bash
npm run db:generate
```

Esto crea un nuevo archivo SQL en `drizzle/` con los cambios.

### Aplicar Migraciones (Producción)
Para ejecutar migraciones en producción:

```bash
npm run db:migrate
```

### Push Schema (Desarrollo)
Para aplicar cambios directamente sin crear migraciones:

```bash
npm run db:push
```

**IMPORTANTE**: Este comando sincroniza el schema directamente con la base de datos.
Solo usar en desarrollo.

### Abrir Drizzle Studio
Para explorar visualmente la base de datos:

```bash
npm run db:studio
```

Abre en: `https://local.drizzle.studio`

---

## Schema Actual

### Tablas

#### `files`
Almacena metadata de archivos subidos.

```sql
CREATE TABLE files (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  hash TEXT NOT NULL UNIQUE,
  mime TEXT NOT NULL,
  size INTEGER NOT NULL,
  uploaded_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  enabled BOOLEAN DEFAULT TRUE NOT NULL,
  storage_key TEXT
);

CREATE INDEX files_hash_idx ON files(hash);
```

#### `instruments_map`
Mapeo de instrumentos financieros.

```sql
CREATE TABLE instruments_map (
  instrument_key TEXT PRIMARY KEY,
  symbol TEXT NOT NULL,
  market TEXT NOT NULL,
  isin TEXT,
  currency TEXT NOT NULL
);
```

#### `positions_raw`
Posiciones sin procesar, tal como vienen del archivo.

```sql
CREATE TABLE positions_raw (
  id SERIAL PRIMARY KEY,
  file_id INTEGER NOT NULL REFERENCES files(id) ON DELETE CASCADE,
  row_index INTEGER NOT NULL,
  json_raw JSONB NOT NULL,
  parsed_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);
```

#### `positions_normalized`
Posiciones normalizadas y validadas.

```sql
CREATE TABLE positions_normalized (
  id SERIAL PRIMARY KEY,
  file_id INTEGER NOT NULL REFERENCES files(id) ON DELETE CASCADE,
  instrument_key TEXT NOT NULL REFERENCES instruments_map(instrument_key) ON DELETE RESTRICT,
  symbol TEXT,
  market TEXT,
  isin TEXT,
  qty NUMERIC(20, 8) NOT NULL,
  price NUMERIC(20, 8),
  currency TEXT NOT NULL,
  as_of_date TIMESTAMPTZ,
  source_row_ref TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX positions_normalized_file_id_idx ON positions_normalized(file_id);
CREATE INDEX positions_normalized_instrument_key_idx ON positions_normalized(instrument_key);
CREATE INDEX positions_normalized_symbol_market_idx ON positions_normalized(symbol, market);
```

---

## Flujo de Trabajo

### 1. Desarrollo Local

```bash
# 1. Modificar schema en src/db/schema.ts
# 2. Aplicar cambios directamente
npm run db:push

# 3. Verificar en Drizzle Studio
npm run db:studio
```

### 2. Para Deploy a Producción

```bash
# 1. Modificar schema en src/db/schema.ts
# 2. Generar migración
npm run db:generate

# 3. Commit la migración
git add drizzle/
git commit -m "feat: add new migration"

# 4. En producción, ejecutar:
npm run db:migrate
```

---

## Migraciones Existentes

### 0000_neat_hellion.sql
**Fecha**: 2025-10-29

Migración inicial con las 4 tablas base:
- `files` - Archivos subidos
- `instruments_map` - Mapeo de instrumentos
- `positions_raw` - Posiciones sin procesar
- `positions_normalized` - Posiciones normalizadas

**Cambios**:
- Crea tablas con constraints y foreign keys
- Agrega índices en `files(hash)`, `positions_normalized(file_id, instrument_key, symbol, market)`

---

## Rollback de Migraciones

Drizzle no tiene rollback automático. Para revertir:

### Opción 1: SQL Manual
```sql
-- Ejemplo: eliminar tabla
DROP TABLE IF EXISTS positions_normalized CASCADE;
```

### Opción 2: Recrear desde Cero
```bash
# CUIDADO: Esto borra TODA la base de datos
# Solo en desarrollo

# 1. Conectarse a la DB
psql $DATABASE_URL

# 2. Eliminar schema público
DROP SCHEMA public CASCADE;
CREATE SCHEMA public;

# 3. Reaplica el schema
npm run db:push
```

---

## Troubleshooting

### Error: "relation already exists"
```bash
# El schema ya existe en la DB
# Solución: usar db:push que hace diff automático
npm run db:push
```

### Error: "DATABASE_URL not set"
```bash
# Verificar .env.local
cat .env.local | grep DATABASE_URL

# Debe tener formato:
# DATABASE_URL="postgresql://user:pass@host/db?sslmode=require"
```

### Error: "constraint violation"
```bash
# Hay datos que violan el nuevo constraint
# Solución: limpiar datos primero o modificar migración

# Ejemplo: limpiar tabla antes de agregar constraint
DELETE FROM positions_normalized WHERE instrument_key IS NULL;
```

### Ver migraciones aplicadas
```sql
-- Conectarse a la DB y ejecutar:
SELECT * FROM drizzle.__drizzle_migrations;
```

---

## Tips

1. **Siempre hacer backup antes de migrar en producción**
   ```bash
   pg_dump $DATABASE_URL > backup.sql
   ```

2. **Usar transacciones para migraciones complejas**
   ```sql
   BEGIN;
   -- tus cambios aquí
   COMMIT;  -- o ROLLBACK; si algo falla
   ```

3. **Probar migraciones primero en staging**
   ```bash
   # En staging
   npm run db:migrate
   # Verificar que todo funciona
   # Luego aplicar en producción
   ```

4. **Mantener migraciones pequeñas y atómicas**
   - Una migración = un cambio conceptual
   - Facilita rollback y debugging

---

## Referencias

- [Drizzle Migrations Docs](https://orm.drizzle.team/docs/migrations)
- [Drizzle Kit Docs](https://orm.drizzle.team/kit-docs/overview)
- [PostgreSQL ALTER TABLE](https://www.postgresql.org/docs/current/sql-altertable.html)
