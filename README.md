# Integral - Portfolio Management Platform

Plataforma integral de gestión de portfolios financieros para instrumentos argentinos. Permite importar PDFs de brokers, analizar rendimientos con TWR/IRR, y generar reportes de cashflows.

## 🚀 Características

- **Ingesta Automática de PDFs**: Parsea documentos de Vetacap/Gallo Home Broker
- **Dashboard de Portfolio**: Visualización con KPIs, gráficos de torta, y tablas consolidadas
- **Análisis de Rendimientos**: TWR, IRR, Max Drawdown, curvas de patrimonio
- **Gestión de Transacciones**: BUY/SELL/DIV/COUPON/FEE/DEPOSIT/WITHDRAWAL/FX
- **Cashflows Automáticos**: Generación y análisis por fecha y moneda
- **Deduplicación**: Sistema de hash para evitar importaciones duplicadas
- **Backup/Restore**: Exportación e importación de datos en JSON
- **Reglas de Clasificación**: Mapeo automático de tickers a categorías
- **Virtualización**: Manejo eficiente de datasets grandes (>5k filas)

## 📋 Requisitos Previos

- Node.js 20+
- npm o yarn
- Cuenta de GitHub (para deploy)
- Cuenta de Vercel (opcional, para deploy automático)

## 🔧 Instalación Local

### 1. Clonar el repositorio

```bash
git clone https://github.com/tu-usuario/integral-app.git
cd integral-app
```

### 2. Instalar dependencias

```bash
npm install
```

### 3. Configurar variables de entorno

Crea un archivo `.env.local` en la raíz del proyecto:

```bash
# NextAuth Configuration
AUTH_SECRET="your-secret-key-here"  # Generar con: openssl rand -base64 32
AUTH_URL="http://localhost:3000"

# GitHub OAuth (opcional, para autenticación)
AUTH_GITHUB_ID="your-github-oauth-app-id"
AUTH_GITHUB_SECRET="your-github-oauth-app-secret"

# Para producción en Vercel, usar:
# AUTH_URL="https://tu-dominio.vercel.app"
```

### 4. Configurar autenticación (opcional)

Si quieres usar GitHub OAuth:

1. Ve a https://github.com/settings/developers
2. Crea una nueva OAuth App
3. **Homepage URL**: `http://localhost:3000` (local) o tu URL de producción
4. **Authorization callback URL**: `http://localhost:3000/api/auth/callback/github`
5. Copia Client ID y Client Secret al `.env.local`

### 5. Ejecutar en desarrollo

```bash
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000) en tu navegador.

## 🧪 Tests

Ejecutar tests:

```bash
npm test           # Modo watch
npm run test:ui    # UI interactiva
npm run test:run   # Ejecución única
```

Cobertura actual:
- ✅ 24 tests pasando
- Performance calculations (TWR, IRR, Max Drawdown)
- Parser tests con mocks (Vetacap)

## 📦 Build de Producción

```bash
npm run build
npm start
```

El build genera una aplicación Next.js optimizada con:
- Server-side rendering (SSR)
- Static optimization donde es posible
- Client-side hydration para interactividad
- Lazy loading de PDF.js

## 🚀 Deploy en Vercel

### Opción 1: Deploy Manual

1. **Build local** (verificar que funcione):
```bash
npm run build
```

2. **Instalar Vercel CLI**:
```bash
npm i -g vercel
```

3. **Deploy**:
```bash
vercel --prod
```

### Opción 2: Deploy Automático con GitHub

Este es el flujo recomendado: **Claude Code → GitHub → Vercel**

#### Setup Inicial:

1. **Crear repositorio en GitHub**:
```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/tu-usuario/integral-app.git
git push -u origin main
```

2. **Conectar con Vercel**:
   - Ve a [vercel.com/new](https://vercel.com/new)
   - Importa tu repositorio de GitHub
   - Configura las variables de entorno:
     - `AUTH_SECRET` (generar nuevo para producción)
     - `AUTH_GITHUB_ID` (si usas OAuth)
     - `AUTH_GITHUB_SECRET` (si usas OAuth)
   - `AUTH_URL` se configura automáticamente

3. **Deploy automático**:
   - Cada push a `main` dispara un deploy a producción
   - PRs generan preview deployments automáticos
   - Vercel valida el build antes de desplegar

#### Flujo de Trabajo Continuo:

```bash
# 1. Hacer cambios con Claude Code
# Claude Code te ayuda a implementar features

# 2. Commit y push
git add .
git commit -m "feat: nueva funcionalidad"
git push origin main

# 3. Vercel deploya automáticamente
# Recibirás notificación cuando esté listo
```

### Variables de Entorno en Vercel

Configurar en: **Project Settings → Environment Variables**

```bash
AUTH_SECRET="production-secret-key"      # Generar nuevo para prod
AUTH_GITHUB_ID="github-oauth-client-id"  # Si usas OAuth
AUTH_GITHUB_SECRET="github-oauth-secret" # Si usas OAuth
```

**Nota**: `AUTH_URL` se configura automáticamente basado en el dominio de Vercel.

## 🏗️ Arquitectura

```
integral-app/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── page.tsx           # Landing page
│   │   ├── ingesta/           # Ingestion UI
│   │   ├── portfolio/         # Portfolio dashboard
│   │   ├── historico/         # Performance analytics
│   │   └── settings/          # Settings & backup
│   ├── components/            # React components
│   │   ├── ui/                # shadcn/ui components
│   │   ├── charts/            # Recharts visualizations
│   │   └── settings/          # Settings components
│   ├── lib/                   # Core business logic
│   │   ├── pdf/               # PDF extraction (pdfjs)
│   │   ├── parsers/           # Institution parsers
│   │   ├── ingestion/         # Ingestion pipeline
│   │   ├── calculations/      # TWR/IRR/Drawdown
│   │   ├── settings/          # Settings management
│   │   └── db.ts              # Dexie IndexedDB
│   ├── hooks/                 # Custom React hooks
│   └── types/                 # TypeScript types
├── middleware.ts              # Route protection
├── vitest.config.ts           # Test configuration
└── public/
    └── pdf.worker.min.mjs     # PDF.js worker
```

## 🔒 Seguridad y Rutas Protegidas

El middleware protege automáticamente las siguientes rutas:

- `/portfolio` - Dashboard de portfolio
- `/historico` - Análisis histórico
- `/ingesta` - Ingesta de documentos
- `/settings` - Configuración

Si el usuario no está autenticado, se redirige a `/` (landing page).

## 📊 Base de Datos

La aplicación usa **IndexedDB** (vía Dexie) para almacenamiento local:

- **Holdings**: Posiciones actuales
- **Transactions**: Movimientos históricos
- **Cashflows**: Flujos de caja generados
- **Documents**: PDFs importados (metadata + texto)
- **Institutions**: Brokers/bancos configurados
- **Settings**: Configuración de usuario

**Ventajas**:
- ✅ No requiere backend/API
- ✅ Datos privados del usuario en su navegador
- ✅ Funciona offline
- ✅ Backup/restore con JSON

## 🏦 Instituciones Soportadas

### Actualmente implementado:

- **Vetacap / Gallo Home Broker**
  - Parser key: `vetacap`
  - Soporta: PORTFOLIO y STATEMENT
  - Instrumentos: Acciones, Bonos, CEDEARs

### Agregar nueva institución:

1. Crear parser en `src/lib/parsers/[nombre].ts`
2. Implementar interface `Parser`:
   - `canParse()` - Detectar institución
   - `parse()` - Extraer holdings/transactions
3. Registrar en `src/lib/parsers/router.ts`
4. Agregar tests en `src/lib/parsers/[nombre].test.ts`

Ver `src/lib/parsers/vetacap.ts` como referencia.

## 🐛 Troubleshooting

### Build falla con "DOMMatrix is not defined"

Este es un error conocido de Recharts en SSR. La app funciona correctamente en runtime.

**Workaround**: Las páginas con charts usan `export const dynamic = 'force-dynamic'` para evitar pre-render.

### PDF.js worker no carga

Verifica que `public/pdf.worker.min.mjs` existe. Si no:

```bash
cp node_modules/pdfjs-dist/build/pdf.worker.min.mjs public/
```

### Tests fallan con "crypto is not defined"

Asegúrate de que `vitest.setup.ts` esté configurado con el mock de `crypto.randomUUID`.

### IndexedDB se borra al cerrar navegador

Verifica que no estés en modo incógnito. IndexedDB en modo incógnito es volátil.

## 📝 Notas para Desarrollo

### Agregar nuevas páginas protegidas

Edita `middleware.ts` y agrega el pattern al matcher:

```typescript
export const config = {
  matcher: [
    "/portfolio/:path*",
    "/historico/:path*",
    "/nueva-ruta/:path*"  // Agregar aquí
  ],
};
```

### Extender tipos de transacciones

Edita `src/types/schemas.ts`:

```typescript
export const TransactionTypeSchema = z.enum([
  'BUY', 'SELL', 'DIV', 'COUPON',
  'FEE', 'DEPOSIT', 'WITHDRAWAL', 'FX',
  'NEW_TYPE'  // Agregar aquí
]);
```

## 🚧 Fase 2 - Roadmap

### OCR Serverless
**Objetivo**: Parsear PDFs escaneados (imágenes) sin texto seleccionable

**Implementación sugerida**:
- Usar Vercel Edge Functions + Tesseract.js
- Endpoint: `/api/ocr`
- Flujo:
  1. Cliente detecta PDF sin texto
  2. Sube a endpoint `/api/ocr`
  3. Tesseract.js extrae texto en Edge
  4. Retorna texto para parsing normal

**Alternativas**:
- AWS Textract (más preciso, costo por página)
- Google Cloud Vision API (preciso, requiere cuenta)
- Tesseract local (gratis, menos preciso)

**Archivos a modificar**:
- `src/app/api/ocr/route.ts` (nuevo)
- `src/lib/pdf/extract.ts` (detectar PDFs sin texto)
- `src/app/ingesta/page.tsx` (flujo OCR opcional)

### Normalización de Instituciones
**Objetivo**: Mejorar detección y manejo de múltiples brokers

**Tareas**:

1. **Registry de Parsers**:
```typescript
// src/lib/parsers/registry.ts
export const PARSER_REGISTRY = {
  vetacap: {
    name: 'Vetacap / Gallo',
    patterns: ['gallo', 'vetacap'],
    parser: VetacapParser
  },
  // Agregar más instituciones
};
```

2. **Confidence Score**:
```typescript
// Mejorar detección con scoring
interface DetectionResult {
  institution: string;
  confidence: number;  // 0-1
  matchedPatterns: string[];
}
```

3. **User Override**:
```typescript
// UI para seleccionar institución manualmente
<Select
  value={selectedInstitution}
  onChange={(inst) => forceParser(inst)}
>
  {institutions.map(...)}
</Select>
```

4. **Parser Marketplace** (futuro):
- Comunidad crea parsers
- Versionado de parsers
- Validación automática con tests

**Archivos a crear/modificar**:
- `src/lib/parsers/registry.ts` (nuevo)
- `src/lib/parsers/router.ts` (refactor con registry)
- `src/components/ingestion/institution-selector.tsx` (nuevo)

### Otras Mejoras Sugeridas

- **Precios en tiempo real**: Integrar con APIs de cotizaciones
- **Multi-moneda avanzado**: FX rates y conversión automática
- **Compartir portfolios**: Export público con link
- **Benchmarks**: Comparar contra índices (Merval, S&P500)
- **Alertas**: Notificaciones de dividendos, vencimientos
- **Mobile app**: React Native con misma lógica
- **Collaborative**: Múltiples usuarios, permisos

## 📄 Licencia

ISC

## 🤝 Contribuir

1. Fork el proyecto
2. Crea un feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push al branch (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

## 📧 Contacto

Para reportar bugs o sugerir features, abre un issue en GitHub.

---

**Desarrollado con ❤️ usando Next.js 16, TypeScript, Dexie, y shadcn/ui**
