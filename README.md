# Integral 🎯

Sistema de gestión de portfolio de inversiones. Importa posiciones desde múltiples brokers/bancos (CSV, XLSX, PDF), normaliza datos, consolida instrumentos y exporta reportes.

**Características**:
- 📂 Upload de archivos CSV, XLSX y PDF
- 🔄 Parseo y normalización automática
- 🎯 Consolidación multi-cuenta por instrumento
- 📊 Exportación a Excel y PDF
- 🗄️ Base de datos PostgreSQL con Drizzle ORM
- 🔍 Detección automática de columnas
- 📈 Resumen ejecutivo con métricas

---

## 📚 Tabla de Contenidos

- [Stack Tecnológico](#-stack-tecnológico)
- [Setup Local](#-setup-local)
- [Estructura del Proyecto](#-estructura-del-proyecto)
- [Cómo Usar la Aplicación](#-cómo-usar-la-aplicación)
- [Testing](#-testing)
- [Deployment](#-deployment)
- [Troubleshooting](#-troubleshooting)
- [Comandos Rápidos](#-comandos-rápidos)

---

## 🛠️ Stack Tecnológico

- **Frontend**: Next.js 16 (App Router), React 19, TypeScript
- **Styling**: Tailwind CSS + shadcn/ui
- **Database**: PostgreSQL (Neon/Supabase) + Drizzle ORM
- **Parsers**: PapaParse (CSV), XLSX.js (Excel), pdf-parse (PDF), Tesseract.js (OCR)
- **Exports**: ExcelJS, @react-pdf/renderer
- **Testing**: Vitest + Happy DOM
- **Storage**: Local filesystem o Supabase Storage
- **Deploy**: Vercel

---

## 📁 Estructura del Proyecto

```
integral-app/
├── src/
│   ├── app/
│   │   ├── api/                    # API Routes
│   │   │   ├── export/             # Exportación Excel/PDF
│   │   │   ├── files/              # Upload y gestión de archivos
│   │   │   └── positions/          # Posiciones y consolidación
│   │   ├── integral/               # Páginas de la aplicación
│   │   │   └── consolidation/      # Vista principal de consolidación
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   │   ├── portfolio/              # Componentes de portfolio
│   │   ├── ui/                     # Componentes shadcn/ui
│   │   ├── files-list.tsx
│   │   └── navbar.tsx
│   ├── db/
│   │   ├── index.ts                # Configuración Drizzle
│   │   └── schema.ts               # Schema de base de datos
│   ├── lib/
│   │   ├── data/                   # Repositories (files, positions)
│   │   ├── domain/                 # Lógica de negocio
│   │   │   ├── consolidate.ts      # Consolidación de posiciones
│   │   │   └── normalize.ts        # Normalización de datos
│   │   ├── exporters/              # Excel y PDF exporters
│   │   ├── monitoring/             # Sentry integration
│   │   ├── parsers/                # CSV, XLSX, PDF, Image parsers
│   │   ├── storage/                # Local y Supabase storage
│   │   └── utils/                  # Utilidades (logger, safeTry, etc)
│   └── types/
│       └── index.ts
├── tests/
│   ├── fixtures/                   # Archivos de prueba
│   │   ├── broker-a-cartera.csv
│   │   ├── banco-b-cartera.xlsx
│   │   └── sociedad-c-cartera.pdf
│   └── unit/                       # Tests unitarios
│       ├── inferMapping.test.ts
│       ├── normalizeRows.test.ts
│       └── consolidate.test.ts
├── scripts/
│   ├── seed-files.ts               # Script para seed de DB
│   ├── generate-xlsx-fixture.ts
│   └── generate-pdf-fixture.ts
├── drizzle/                        # Migraciones de DB
├── storage/                        # Almacenamiento local de archivos
├── .env.example                    # Variables de entorno ejemplo
├── .env.local                      # Variables de entorno (gitignored)
├── drizzle.config.ts
├── vitest.config.ts
├── COMMANDS.md                     # Lista de comandos
└── package.json
```

---

## 🚀 Setup Local

### Prerequisitos

- Node.js 18+ y npm
- PostgreSQL database (local o cloud)
- Git

### 1. Clonar el Repositorio

```bash
git clone https://github.com/tu-usuario/integral-app.git
cd integral-app
```

### 2. Instalar Dependencias

```bash
npm install
```

### 3. Configurar Base de Datos

#### Opción A: PostgreSQL Local (Docker)

```bash
# Iniciar PostgreSQL con Docker
docker run --name integral-db \
  -e POSTGRES_PASSWORD=password \
  -e POSTGRES_DB=integral \
  -p 5432:5432 \
  -d postgres:16

# Tu DATABASE_URL será:
# postgresql://postgres:password@localhost:5432/integral
```

#### Opción B: Neon (Recomendado - Free Tier)

1. Crear cuenta en [neon.tech](https://neon.tech)
2. Crear nuevo proyecto
3. Copiar Connection String
4. Reemplazar en `.env.local`

#### Opción C: Supabase

1. Crear cuenta en [supabase.com](https://supabase.com)
2. Crear nuevo proyecto
3. Ir a Settings → Database → Connection string (URI)
4. Usar Connection pooling mode: **Transaction**

### 4. Configurar Variables de Entorno

```bash
# Copiar archivo de ejemplo
cp .env.example .env.local

# Editar .env.local y agregar tu DATABASE_URL
# nano .env.local  # o usar tu editor preferido
```

**Mínimo requerido** en `.env.local`:

```env
DATABASE_URL="postgresql://user:password@host:port/database"
STORAGE_MODE="local"
```

### 5. Ejecutar Migraciones

```bash
# Push schema a la base de datos
npm run db:push

# Verificar en Drizzle Studio (opcional)
npm run db:studio
# → http://localhost:4983
```

### 6. Seed de Datos (Opcional)

```bash
# Generar fixtures de prueba
npm run fixtures:generate

# Seed de base de datos con fixtures
npm run seed:files
```

### 7. Iniciar Servidor de Desarrollo

```bash
npm run dev
```

Abrir [http://localhost:3000](http://localhost:3000)

### 8. Verificar Instalación

✅ Deberías ver la navbar con "Consolidación"
✅ Click en "Consolidación" → vista de upload de archivos
✅ Si ejecutaste seed, deberías ver archivos listados

---

## 📖 Cómo Usar la Aplicación

### 1. Upload de Archivos

**Navegar a**: `http://localhost:3000/integral/consolidation`

1. **Drag & Drop** o click en zona de upload
2. Seleccionar archivos CSV, XLSX o PDF
3. Esperar a que se procesen
4. Ver archivos en la lista con switch para habilitar/deshabilitar

**Formatos soportados**:
- **CSV**: Cualquier delimitador (`,`, `;`, `|`, tab)
- **XLSX**: Formato Excel moderno
- **PDF**: Tablas de texto (extracción con OCR si es necesario)

### 2. Gestión de Archivos

En la lista de archivos puedes:

✅ **Toggle ON/OFF**: Habilitar o deshabilitar archivos para consolidación
- Solo archivos **enabled** se incluyen en la consolidación
- Útil para excluir archivos viejos sin eliminarlos

🔍 **Ver errores**: Si hay errores de normalización
- Badge rojo muestra el número de errores
- Hover sobre el badge para ver detalles:
  - Filas parseadas
  - Normalizadas exitosamente
  - Errores
  - Tasa de error

### 3. Consolidación

La vista muestra:

📊 **Resumen Ejecutivo**:
- Archivos activos
- Instrumentos únicos
- Total de posiciones
- Valor estimado total
- Distribución por moneda

📈 **Tabla de Posiciones Consolidadas**:
- Instrument Key (ISIN o Symbol+Market)
- Symbol, Market, ISIN
- Cantidad total (suma de todos los archivos)
- Precio promedio ponderado
- Valor total estimado
- Moneda
- Número de fuentes (archivos)

**Ordenamiento**: Click en headers de columna para ordenar

**Detalle por archivo**: Click en "X archivos" en columna "Fuentes"
- Muestra cantidad por cada archivo
- Si el archivo tiene errores, muestra badge con detalle

### 4. Exportación

#### Exportar a Excel

```bash
# Desde la UI: Click en "Exportar Excel"
# O desde API:
curl -X POST http://localhost:3000/api/export/excel \
  -H "Content-Type: application/json" \
  -d '{"sortBy":"instrumentKey","sortOrder":"asc"}' \
  --output consolidacion.xlsx
```

**Incluye**:
- Hoja "Resumen" con métricas
- Hoja "Posiciones" con todas las posiciones consolidadas
- Hoja "Por Moneda" con distribución
- Formato profesional con colores y totales

#### Exportar a PDF

```bash
# Desde la UI: Click en "Exportar PDF"
# O desde API:
curl -X POST http://localhost:3000/api/export/pdf \
  -H "Content-Type: application/json" \
  -d '{"sortBy":"totalValue","sortOrder":"desc"}' \
  --output consolidacion.pdf
```

**Incluye**:
- Portada con logo y fecha
- Resumen ejecutivo con cards
- Tabla de posiciones con paginación
- Footer en cada página

---

## 🧪 Testing

### Tests Unitarios

```bash
# Ejecutar todos los tests
npm run test:unit

# Modo watch (recomendado para desarrollo)
npm run test:unit:watch

# Con UI interactiva
npm run test:ui
```

**Tests incluidos** (56 tests):

1. **inferMapping.test.ts** (14 tests)
   - Detecta columnas en 3 formatos diferentes
   - Maneja acentos, case insensitive
   - Aliases automáticos

2. **normalizeRows.test.ts** (20 tests)
   - Conversión de tipos (strings → numbers)
   - Parseo de fechas
   - Validación de campos requeridos
   - Generación de instrument_key

3. **consolidate.test.ts** (17 tests)
   - Suma de cantidades
   - Precio promedio ponderado
   - Tracking de componentes
   - Escenarios multi-archivo

### Seed de Datos de Prueba

```bash
# 1. Generar fixtures (XLSX y PDF)
npm run fixtures:generate

# 2. Seed de base de datos
npm run seed:files
```

Esto creará:
- 3 archivos en la base de datos
- ~27 posiciones raw
- ~27 posiciones normalizadas
- ~10 instrumentos únicos en instruments_map

**Verificar en UI**:
```bash
npm run dev
# → http://localhost:3000/integral/consolidation
```

Deberías ver instrumentos como GGAL, YPF, AL30, etc. consolidados desde múltiples fuentes.

---

## 🚢 Deployment

### Vercel (Recomendado)

#### Setup

1. **Push a GitHub**:
```bash
git init
git add .
git commit -m "feat: initial commit"
git branch -M main
git remote add origin https://github.com/tu-usuario/integral-app.git
git push -u origin main
```

2. **Deploy en Vercel**:
   - Ir a [vercel.com](https://vercel.com)
   - Click "Import Project"
   - Seleccionar tu repositorio
   - Configurar variables de entorno

3. **Variables de Entorno en Vercel**:

**Requeridas**:
```
DATABASE_URL=postgresql://...
```

**Storage** (elegir una opción):

Opción A - Supabase (recomendado para producción):
```
STORAGE_MODE=supabase
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_BUCKET=portfolio-files
```

Opción B - Local (solo para testing, no recomendado):
```
STORAGE_MODE=local
```

**Opcional**:
```
SENTRY_DSN=https://...@sentry.io/...
NEXT_PUBLIC_SENTRY_DSN=https://...@sentry.io/...
```

4. **Deploy**:
   - Click "Deploy"
   - Esperar ~2 minutos
   - Visitar tu URL de Vercel

#### Notas para Vercel

⚠️ **PDF Generation**: Funciona sin problemas en Vercel
⚠️ **File Storage**: Usar `STORAGE_MODE=supabase` (filesystem no persiste en Vercel)
⚠️ **Database**: Neon o Supabase funcionan perfectamente
⚠️ **CORS**: Ya configurado en middleware

### Docker

```bash
# Build
docker build -t integral-app .

# Run
docker run -p 3000:3000 --env-file .env.local integral-app
```

O usar docker-compose:

```bash
docker-compose up -d
```

---

## 🐛 Troubleshooting

### Database Connection Error

**Error**: `DATABASE_URL must be set`

**Solución**:
```bash
# Verificar que .env.local existe y tiene DATABASE_URL
cat .env.local | grep DATABASE_URL

# Si no existe, copiar ejemplo y editar
cp .env.example .env.local
nano .env.local
```

### Port 3000 Already in Use

**Windows**:
```bash
netstat -ano | findstr :3000
taskkill /F /PID <PID>
```

**macOS/Linux**:
```bash
lsof -ti:3000 | xargs kill -9
```

**Alternativa** - Usar otro puerto:
```bash
PORT=3001 npm run dev
```

### File Upload Fails

**Problema**: Archivos no se suben

**Verificar**:

1. Storage mode en `.env.local`:
```bash
# Para desarrollo local
STORAGE_MODE=local
STORAGE_PATH=./storage

# Verificar que el directorio existe
mkdir -p storage
```

2. Si usas Supabase Storage:
```bash
# Verificar variables
cat .env.local | grep SUPABASE

# Verificar que el bucket existe en Supabase Dashboard
# Storage → Buckets → portfolio-files (debe existir)
```

3. Verificar permisos:
```bash
# macOS/Linux
chmod -R 755 storage

# Windows - verificar que el usuario tiene permisos de escritura
```

### PDF Export Fails in Production (Vercel)

**Error**: `PDF generation failed`

**Causa**: Fonts no disponibles en Vercel

**Solución**: Ya está implementada (usamos fonts de CDN)

Si sigue fallando:
1. Verificar logs en Vercel Dashboard
2. Verificar que `@react-pdf/renderer` está en `dependencies` (no `devDependencies`)
3. Check build logs para errores de font loading

### CORS Errors

**Error**: `CORS policy blocked`

**Solución**: Ya configurado en `src/middleware.ts`

Si persiste:
1. Verificar que middleware está activo
2. Check headers en Network tab:
   - `Access-Control-Allow-Origin`
   - `Access-Control-Allow-Methods`
   - `Access-Control-Allow-Headers`

### Storage Bucket Not Found (Supabase)

**Error**: `Bucket 'portfolio-files' not found`

**Solución**:

1. Ir a Supabase Dashboard
2. Storage → Buckets
3. Click "New bucket"
4. Name: `portfolio-files`
5. Public bucket: ❌ NO (privado)
6. Click "Create bucket"

7. Configurar políticas RLS:
```sql
-- Permitir insert/select/update/delete autenticado
-- (o configurar según tus necesidades de seguridad)
```

### Tests Fail with Database Error

**Error**: `DATABASE_URL must be set in test environment`

**Solución**: Ya está mockeado en `vitest.setup.ts`

Si persiste:
```bash
# Verificar que el mock está activo
cat vitest.setup.ts

# Debería contener:
# vi.mock("@/db", () => ({ db: { ... } }))
```

### Build Fails - Type Errors

```bash
# Type check para ver errores específicos
npm run type-check

# Si es error de .tsx vs .ts:
# - Archivos con JSX deben ser .tsx
# - API routes pueden ser .ts

# Limpiar y rebuild
rm -rf .next
npm run build
```

### Seed Fails - Fixtures Not Found

**Error**: `File not found: tests/fixtures/...`

**Solución**:
```bash
# Generar fixtures primero
npm run fixtures:generate

# Verificar que se crearon
ls tests/fixtures/
# Deberías ver: broker-a-cartera.csv, banco-b-cartera.xlsx, sociedad-c-cartera.pdf

# Luego ejecutar seed
npm run seed:files
```

---

## 📝 Comandos Rápidos

```bash
# Setup inicial (una sola vez)
npm install
cp .env.example .env.local
# Editar .env.local con DATABASE_URL
npm run db:push
npm run dev

# Desarrollo diario
npm run dev                    # Terminal 1: Dev server
npm run test:unit:watch        # Terminal 2: Tests
npm run db:studio             # Terminal 3: DB GUI (opcional)

# Testing con datos
npm run fixtures:generate     # Generar archivos de prueba
npm run seed:files           # Cargar datos en DB
npm run test:unit            # Ejecutar tests

# Antes de commit
npm run validate             # Type check + lint + format + tests

# Build y deploy
npm run build                # Build local
git push                     # Auto-deploy en Vercel
```

**Ver más comandos**: [COMMANDS.md](./COMMANDS.md)

---

## 📚 Documentación Adicional

- [COMMANDS.md](./COMMANDS.md) - Lista completa de comandos
- [tests/README.md](./tests/README.md) - Documentación de tests y fixtures
- [.env.example](./.env.example) - Variables de entorno con ejemplos

## 🔗 Enlaces Útiles

- [Next.js Docs](https://nextjs.org/docs)
- [Drizzle ORM](https://orm.drizzle.team)
- [Vitest](https://vitest.dev)
- [shadcn/ui](https://ui.shadcn.com)
- [Neon Database](https://neon.tech)
- [Supabase](https://supabase.com)
- [Vercel](https://vercel.com)

## 📄 Licencia

Este proyecto es privado. Todos los derechos reservados.
