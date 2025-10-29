# Setup Integral - Guía Completa

## Índice
- [Instalación Inicial](#instalación-inicial)
- [Configuración de Base de Datos](#configuración-de-base-de-datos)
- [Variables de Entorno](#variables-de-entorno)
- [Comandos Disponibles](#comandos-disponibles)
- [Estructura del Proyecto](#estructura-del-proyecto)

---

## Instalación Inicial

### 1. Clonar y preparar el proyecto

```bash
# Si es un nuevo proyecto
git clone <repo-url>
cd integral-app

# Instalar dependencias
npm install
```

### 2. Configurar variables de entorno

```bash
# Copiar el archivo de ejemplo
cp .env.example .env.local

# Editar .env.local con tus credenciales
nano .env.local
```

---

## Configuración de Base de Datos

### Opción A: Neon (Recomendado)

1. Crear cuenta en [Neon](https://neon.tech)
2. Crear un nuevo proyecto
3. Copiar la connection string desde el dashboard
4. Formato: `postgresql://username:password@ep-xxx-xxx.region.aws.neon.tech/dbname?sslmode=require`

### Opción B: Supabase

1. Crear cuenta en [Supabase](https://supabase.com)
2. Crear un nuevo proyecto
3. Ir a Settings > Database > Connection string (URI)
4. Copiar la connection string con el formato: `postgresql://postgres.xxx:password@aws-0-us-east-1.pooler.supabase.com:5432/postgres`

### Aplicar el Schema a la Base de Datos

```bash
# Generar migraciones (opcional)
npm run db:generate

# Aplicar schema directamente (recomendado para desarrollo)
npm run db:push

# Verificar en Drizzle Studio
npm run db:studio
```

---

## Variables de Entorno

Editar `.env.local`:

### Requeridas

```env
# Database
DATABASE_URL="postgresql://user:password@host/database?sslmode=require"
```

### Opcionales

```env
# Storage (si usas Supabase Storage para archivos)
NEXT_PUBLIC_SUPABASE_URL="https://xxx.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="your-anon-key"
STORAGE_BUCKET="integral-files"

# NextAuth (si implementas autenticación)
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="run: openssl rand -base64 32"

# Google OAuth (opcional)
GOOGLE_CLIENT_ID="your-google-client-id"
GOOGLE_CLIENT_SECRET="your-google-client-secret"
```

---

## Comandos Disponibles

### Desarrollo

```bash
# Iniciar servidor de desarrollo
npm run dev
# Abrir: http://localhost:3000

# Type checking
npm run type-check

# Linting
npm run lint
npm run lint:fix

# Formatting
npm run format
npm run format:check

# Validar todo (types, lint, format, tests)
npm run validate
```

### Base de Datos

```bash
# Generar migraciones desde el schema
npm run db:generate

# Aplicar schema sin migraciones (desarrollo)
npm run db:push

# Ejecutar migraciones (producción)
npm run db:migrate

# Abrir Drizzle Studio (GUI para DB)
npm run db:studio
```

### Testing

```bash
# Run tests en watch mode
npm run test

# Run tests una vez
npm run test:run

# Abrir UI de tests
npm run test:ui
```

### Producción

```bash
# Build para producción
npm run build

# Iniciar servidor de producción
npm run start
```

---

## Estructura del Proyecto

```
integral-app/
├── src/
│   ├── app/                          # Next.js App Router
│   │   ├── page.tsx                  # Landing page
│   │   ├── (app)/dashboard/          # Dashboard principal
│   │   ├── api/                      # API routes
│   │   │   ├── accounts/             # CRUD cuentas
│   │   │   ├── transactions/         # CRUD transacciones
│   │   │   └── export/               # Exportación
│   │   ├── globals.css
│   │   └── layout.tsx
│   │
│   ├── components/                   # Componentes React
│   │   ├── dropzone/                 # Drop zone para archivos
│   │   ├── files-list/               # Lista de archivos procesados
│   │   ├── summary-cards/            # Resumen del portafolio
│   │   ├── positions-table/          # Tabla de posiciones
│   │   ├── consolidation-chart/      # Gráfico de consolidación
│   │   └── ui/                       # Componentes shadcn/ui
│   │
│   ├── lib/
│   │   ├── parsers/                  # Parsers de archivos
│   │   │   ├── csv-parser.ts
│   │   │   ├── xlsx-parser.ts
│   │   │   ├── pdf-parser.ts
│   │   │   └── detect-file-type.ts
│   │   │
│   │   ├── domain/                   # Lógica de negocio
│   │   │   ├── normalize.ts          # Normalización de datos
│   │   │   └── consolidate.ts        # Consolidación de holdings
│   │   │
│   │   ├── data/                     # Repositories (Data Access)
│   │   │   ├── accounts-repo.ts
│   │   │   ├── transactions-repo.ts
│   │   │   └── holdings-repo.ts
│   │   │
│   │   ├── exporters/                # Exportadores Excel/PDF
│   │   │   ├── excel.ts
│   │   │   └── pdf.tsx
│   │   │
│   │   ├── utils/                    # Utilidades
│   │   │   ├── hashing.ts
│   │   │   ├── safe-try.ts
│   │   │   ├── logger.ts
│   │   │   └── formatting.ts
│   │   │
│   │   ├── types.ts                  # Tipos globales
│   │   └── utils.ts                  # cn() helper
│   │
│   ├── db/
│   │   ├── index.ts                  # Drizzle client
│   │   └── schema.ts                 # Schema de DB
│   │
│   └── tests/
│       ├── unit/                     # Tests unitarios
│       └── e2e/                      # Tests E2E
│
├── drizzle/                          # Migraciones generadas
├── drizzle.config.ts                 # Config Drizzle Kit
├── vitest.config.ts                  # Config Vitest
├── eslint.config.mjs                 # Config ESLint
├── .prettierrc.json                  # Config Prettier
├── tailwind.config.ts                # Config Tailwind
├── tsconfig.json                     # Config TypeScript
└── package.json
```

---

## Flujo de Trabajo Recomendado

### 1. Setup Inicial (Una vez)
```bash
npm install
cp .env.example .env.local
# Editar .env.local con DATABASE_URL
npm run db:push
```

### 2. Desarrollo Diario
```bash
npm run dev
# Desarrollar en http://localhost:3000
```

### 3. Antes de Commit
```bash
npm run validate
# Esto ejecuta: type-check, lint, format:check, test:run
```

### 4. Deploy a Vercel

1. Conectar repositorio con Vercel
2. Agregar `DATABASE_URL` en Environment Variables
3. Deploy automático en cada push a main

---

## Troubleshooting

### Error: Cannot find module '@/...'

```bash
# Reiniciar TypeScript server en VS Code
# Cmd+Shift+P > "TypeScript: Restart TS Server"
```

### Error: DATABASE_URL must be set

```bash
# Verificar que .env.local existe y tiene DATABASE_URL
cat .env.local

# Reiniciar servidor de desarrollo
npm run dev
```

### Error: Module not found en imports

```bash
# Limpiar cache de Next.js
rm -rf .next
npm run dev
```

### Tests fallan

```bash
# Verificar vitest.config.ts tiene los aliases correctos
npm run test:run
```

---

## Próximos Pasos

1. ✅ Configurar base de datos
2. ✅ Ejecutar `npm run dev` y probar la landing page
3. ✅ Acceder a `/dashboard` para ver el dashboard
4. 📝 Implementar lógica de upload de archivos
5. 📝 Completar parsers (XLSX, PDF)
6. 📝 Implementar autenticación (opcional)
7. 📝 Deploy a Vercel

---

## Recursos

- [Next.js Docs](https://nextjs.org/docs)
- [Drizzle ORM Docs](https://orm.drizzle.team)
- [Neon Docs](https://neon.tech/docs)
- [Supabase Docs](https://supabase.com/docs)
- [shadcn/ui Docs](https://ui.shadcn.com)
- [Tailwind CSS Docs](https://tailwindcss.com/docs)
