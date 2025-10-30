# Integral - Lista de Comandos

Guía rápida de todos los comandos disponibles para desarrollo, testing y deployment.

## 🚀 Setup Inicial

```bash
# 1. Clonar e instalar dependencias
npm install

# 2. Configurar variables de entorno
cp .env.example .env.local
# Editar .env.local y agregar DATABASE_URL

# 3. Setup de base de datos
npm run db:push          # Crea tablas en la DB
npm run db:studio        # Abre Drizzle Studio (opcional)

# 4. Generar fixtures de prueba (opcional)
npm run fixtures:generate

# 5. Iniciar servidor de desarrollo
npm run dev
```

## 📦 Dependencias

```bash
# Instalar todas las dependencias
npm install

# Instalar dependencias de producción solamente
npm install --production

# Actualizar dependencias
npm update

# Verificar vulnerabilidades
npm audit
npm audit fix
```

## 🗄️ Base de Datos (Drizzle)

```bash
# Push schema a la base de datos (recomendado para desarrollo)
npm run db:push

# Generar migraciones SQL
npm run db:generate

# Ejecutar migraciones
npm run db:migrate

# Abrir Drizzle Studio (GUI para explorar DB)
npm run db:studio
# → http://localhost:4983
```

## 🧪 Testing

```bash
# Ejecutar todos los tests
npm test

# Ejecutar tests en modo watch (recomendado para desarrollo)
npm test

# Ejecutar solo tests unitarios
npm run test:unit

# Ejecutar tests unitarios en modo watch
npm run test:unit:watch

# Ejecutar tests con interfaz visual
npm run test:ui

# Ejecutar tests una vez (para CI)
npm run test:run
```

## 🏗️ Build & Validación

```bash
# Build de producción
npm run build

# Type checking (sin build)
npm run type-check

# Linting
npm run lint
npm run lint:fix

# Formateo de código
npm run format
npm run format:check

# Validar todo (types + lint + format + tests)
npm run validate
```

## 💻 Desarrollo

```bash
# Servidor de desarrollo
npm run dev
# → http://localhost:3000

# Servidor de producción (después de build)
npm start

# Generar fixtures de prueba
npm run fixtures:generate

# Seed de base de datos con fixtures
npm run seed:files
```

## 📊 Flujo de Trabajo Típico

### Setup Inicial (una vez)
```bash
npm install
cp .env.example .env.local
# Editar .env.local con DATABASE_URL
npm run db:push
npm run dev
```

### Desarrollo Diario
```bash
# Terminal 1: Servidor de desarrollo
npm run dev

# Terminal 2: Tests en modo watch
npm run test:unit:watch

# Terminal 3: Drizzle Studio (opcional)
npm run db:studio
```

### Antes de Commit
```bash
# Validar código
npm run validate

# Si hay errores de format/lint
npm run lint:fix
npm run format
```

### Testing con Datos
```bash
# 1. Generar fixtures
npm run fixtures:generate

# 2. Seed de base de datos
npm run seed:files

# 3. Abrir app en navegador
npm run dev
# → http://localhost:3000/integral/consolidation
```

## 🔧 Troubleshooting

### DB Connection Error
```bash
# Verificar que DATABASE_URL esté configurado
cat .env.local | grep DATABASE_URL

# Verificar conexión a DB
npm run db:push
```

### Port Already in Use
```bash
# Windows
netstat -ano | findstr :3000
taskkill /F /PID <PID>

# macOS/Linux
lsof -ti:3000 | xargs kill -9

# O usar otro puerto
PORT=3001 npm run dev
```

### Node Modules Issues
```bash
# Limpiar e reinstalar
rm -rf node_modules package-lock.json
npm install
```

### Build Errors
```bash
# Type check primero
npm run type-check

# Limpiar Next.js cache
rm -rf .next
npm run build
```

### Test Failures
```bash
# Ejecutar tests con más detalles
npm run test:unit -- --reporter=verbose

# Ejecutar un test específico
npm run test:unit -- inferMapping.test.ts
```

## 📝 Comandos Personalizados

### Seed Files
```bash
npm run seed:files
```
Simula el flujo completo de upload/parse/normalize:
- Lee fixtures de `tests/fixtures/`
- Calcula hashes
- Sube a storage
- Parsea archivos (CSV, XLSX, PDF)
- Normaliza posiciones
- Guarda en base de datos

**Requiere**: DATABASE_URL configurado

### Fixtures Generate
```bash
npm run fixtures:generate
```
Genera archivos XLSX y PDF desde scripts:
- `tests/fixtures/banco-b-cartera.xlsx`
- `tests/fixtures/sociedad-c-cartera.pdf`

**Nota**: CSV ya está creado manualmente

### Test Unit
```bash
npm run test:unit
```
Ejecuta tests en `tests/unit/`:
- `inferMapping.test.ts` - Detección de columnas
- `normalizeRows.test.ts` - Normalización de datos
- `consolidate.test.ts` - Consolidación multi-archivo

## 🚢 Deployment

### Vercel (Recomendado)
```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Deploy a producción
vercel --prod
```

**Variables de entorno en Vercel**:
- `DATABASE_URL` (required)
- `STORAGE_MODE=supabase` (recomendado)
- `SUPABASE_URL` (si storage=supabase)
- `SUPABASE_ANON_KEY` (si storage=supabase)
- `SENTRY_DSN` (opcional)

### Docker
```bash
# Build imagen
docker build -t integral-app .

# Ejecutar contenedor
docker run -p 3000:3000 --env-file .env.local integral-app

# O usar docker-compose
docker-compose up -d
```

## 📚 Referencias

- Next.js: https://nextjs.org/docs
- Drizzle ORM: https://orm.drizzle.team
- Vitest: https://vitest.dev
- Vercel: https://vercel.com/docs
