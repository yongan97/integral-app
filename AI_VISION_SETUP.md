# AI Vision PDF Parser - Guía de Configuración

Sistema de parseo inteligente de PDFs de portafolios usando Claude Vision de Anthropic.

## 🎯 ¿Qué hace?

Este sistema lee PDFs complejos de brokers argentinos (Vetacap, Allaria, Balanz, IOL, etc.) y extrae automáticamente:
- Todas las posiciones individuales (acciones, CEDEARs, fondos, cuentas corrientes)
- Metadata del portafolio (cliente, fecha, tipo de cambio, totales)
- Categorización automática de activos
- Precios, cantidades, importes y resultados

**Ventajas vs pdf-parse tradicional:**
- ✅ Lee layouts complejos con tablas visuales
- ✅ Entiende el contexto del documento
- ✅ No requiere separadores consistentes
- ✅ Extrae datos estructurados automáticamente
- ✅ Funciona con PDFs de múltiples brokers sin configuración

## 📋 Requisitos

1. **Node.js 18+**
2. **Cuenta de Anthropic** (tiene tier gratis con $5 de crédito)
   - Registrate en: https://console.anthropic.com
3. **API Key de Anthropic**
   - Obtener en: https://console.anthropic.com/settings/keys

## ⚙️ Configuración

### Paso 1: Instalar dependencias

Las dependencias ya están instaladas si corriste `npm install`:
- `@anthropic-ai/sdk`: Cliente de la API de Claude
- `pdfjs-dist`: Conversión de PDF a imágenes
- `canvas`: Renderizado de PDFs (node-canvas)

### Paso 2: Configurar API Key

1. **Obtener tu API Key:**
   ```bash
   # Ve a https://console.anthropic.com/settings/keys
   # Crea una nueva API key
   # Copiá la key (empieza con sk-ant-...)
   ```

2. **Agregar al proyecto:**
   ```bash
   # Abrí .env.local y agregá tu API key:
   ANTHROPIC_API_KEY="sk-ant-api00-tu-key-aqui"
   ```

3. **Verificar:**
   ```bash
   # La key debe estar configurada en .env.local
   grep ANTHROPIC_API_KEY .env.local
   ```

## 🧪 Probar el Sistema

### Opción A: Script de Prueba (Recomendado)

El script de prueba compara AI Vision vs pdf-parse tradicional:

```bash
# Sintaxis:
npx tsx --env-file=.env.local scripts/test-pdf-vision.ts "<ruta-al-pdf>"

# Ejemplo con el PDF de Vetacap:
npx tsx --env-file=.env.local scripts/test-pdf-vision.ts "C:/Users/JohnGahan/Downloads/descarga (68).pdf"
```

**Output esperado:**
```
================================================================================
🔬 TEST: AI Vision PDF Parser
================================================================================
📄 Archivo: C:/Users/JohnGahan/Downloads/descarga (68).pdf

📖 Leyendo archivo...
✅ Archivo leído: 253.12 KB

🤖 API Key detectada: ✅

--------------------------------------------------------------------------------
🧠 TEST 1: AI Vision Parser
--------------------------------------------------------------------------------
[PDF Vision] Converting 1 page(s) to images
[PDF Vision] Sending request to Claude...
[PDF Vision] Received response from Claude
[PDF Vision] Extracted 10 positions

✅ Parsing exitoso con AI Vision
⏱️  Duración: 3.45s
📊 Filas extraídas: 10

👤 Cliente: { name: 'BECU INES', accountNumber: '45736' }
📅 Fecha: 2025-10-29
💱 Tipo de cambio: 1477.8676821
💰 Totales: { usd: 201946.42 }

📋 Primeras 5 posiciones:
--------------------------------------------------------------------------------
1. PAMP:
   - Descripción: PAMPA ENERGIA S.A.
   - Categoría: Acciones
   - Cantidad: 10888
   - Precio: 3.28
   - Importe USD: 35731.75
   - Moneda: USD
...
```

### Opción B: A través de la UI

1. **Iniciar el servidor:**
   ```bash
   npm run dev
   ```

2. **Subir un PDF:**
   - Ir a http://localhost:3000
   - Arrastrar el PDF de portafolio
   - El sistema automáticamente usará AI Vision si está configurado

3. **Ver los logs:**
   ```bash
   # En la consola verás:
   [PDF Parser] Attempting AI Vision parsing...
   [PDF Vision] Converting 1 page(s) to images
   [PDF Vision] Sending request to Claude...
   [PDF Vision] Extracted X positions
   [PDF Parser] AI Vision successful: X rows extracted
   ```

## 🔍 Comportamiento del Sistema

### Estrategia de Fallback

El parser tiene una estrategia inteligente:

1. **Si `ANTHROPIC_API_KEY` está configurada:**
   - Intenta AI Vision primero
   - Si falla, usa pdf-parse como fallback

2. **Si `ANTHROPIC_API_KEY` NO está configurada:**
   - Usa pdf-parse directamente
   - Funciona para PDFs simples con texto estructurado

### Detección Automática

```typescript
// El código detecta automáticamente qué método usar:
import { parsePDF } from "@/lib/parsers/pdfParser";

const result = await parsePDF(buffer);
// Usa AI Vision si está disponible, sino pdf-parse
```

### Metadata Adicional

AI Vision agrega metadata extra al `ParseResult`:

```typescript
{
  rows: [...],  // Posiciones extraídas
  meta: {
    columns: [...],
    source: "ai-vision",         // o "pdf-parse"
    model: "claude-3-5-sonnet-20241022",
    client: { name, accountNumber },
    date: "2025-10-29",
    fxRate: 1477.86,
    totals: { usd: 201946.42 }
  }
}
```

## 💰 Costos

**Anthropic Claude Vision:**
- **Modelo:** claude-3-5-sonnet-20241022
- **Input:** ~$3 por millón de tokens (~$0.003 por imagen)
- **Output:** ~$15 por millón de tokens (~$0.015 por respuesta)

**Estimación por PDF:**
- 1 página PDF → ~1 imagen → ~$0.005-0.01 USD
- Tier gratis: $5 = ~500-1000 PDFs

## 🔧 Troubleshooting

### Error: "ANTHROPIC_API_KEY is not set"

```bash
# Verificar que la key esté en .env.local:
cat .env.local | grep ANTHROPIC_API_KEY

# Asegurarse de que no esté vacía:
ANTHROPIC_API_KEY="sk-ant-..." # ❌ NO dejar vacío
```

### Error: "Failed to convert PDF to images"

```bash
# Verificar que canvas esté instalado correctamente:
npm install canvas --force

# En Windows, puede requerir dependencias adicionales
# Ver: https://github.com/Automattic/node-canvas#installation
```

### AI Vision falla pero pdf-parse funciona

Esto es normal para PDFs simples. AI Vision es más lento y costoso, pero más preciso para PDFs complejos.

### "API rate limit exceeded"

```bash
# Esperá unos segundos y volvé a intentar
# O aumentá el límite en tu cuenta de Anthropic
```

## 📁 Archivos Creados

```
src/lib/
├── parsers/
│   ├── pdfParser.ts          # Parser principal con fallback
│   ├── pdfVisionParser.ts    # Implementación AI Vision
│   └── types.ts              # Tipos actualizados
└── utils/
    └── pdfToImage.ts         # Conversión PDF → Imagen

scripts/
└── test-pdf-vision.ts        # Script de prueba

.env.example                   # Con ANTHROPIC_API_KEY
.env.local                     # Tu configuración local
```

## 🚀 Próximos Pasos

1. **Configurar API Key** (si no lo hiciste)
2. **Probar con script** de prueba
3. **Subir PDFs** a través de la UI
4. **Monitorear resultados** y ajustar prompt si es necesario

## 📚 Referencias

- **Anthropic Console:** https://console.anthropic.com
- **Claude API Docs:** https://docs.anthropic.com/claude/reference/messages_post
- **pdfjs-dist:** https://github.com/mozilla/pdf.js
- **node-canvas:** https://github.com/Automattic/node-canvas
