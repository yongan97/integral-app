# Sistema de Exportación - Integral

## Descripción General

El sistema de exportación permite generar reportes de posiciones consolidadas en formatos Excel (.xlsx) y PDF. Incluye:

- **Excel Exporter** (exceljs) - Workbook con 3 hojas estilizadas
- **PDF Exporter** (@react-pdf/renderer) - Documento con portada, resumen y tablas
- **API Endpoints** - POST /api/export/excel y /api/export/pdf
- **UI Integrada** - Botones de exportación en página de consolidación

## Arquitectura

```
Usuario hace click en "Exportar XLSX" o "Exportar PDF"
        ↓
Frontend llama a /api/export/excel o /api/export/pdf
        ↓
Backend obtiene posiciones activas y consolida
        ↓
Genera archivo con exceljs o @react-pdf/renderer
        ↓
Retorna buffer como respuesta HTTP
        ↓
Frontend descarga archivo automáticamente
```

## Excel Exporter

### Estructura del Workbook

El workbook de Excel generado contiene **3 hojas**:

#### 1. Hoja "Resumen"

Contiene estadísticas generales de la consolidación:

- **Título**: "Resumen de Consolidación"
- **Fecha de Generación**: Timestamp del reporte
- **Estadísticas Generales**:
  - Archivos Activos
  - Instrumentos Únicos
  - Posiciones Totales
  - Valor Estimado Total (si disponible)
- **Tabla Por Moneda**: Distribución de instrumentos y valores por currency

#### 2. Hoja "Consolidado"

Tabla con posiciones consolidadas por instrument_key:

| Columna | Descripción | Formato |
|---------|-------------|---------|
| Instrumento | instrument_key | Texto |
| Symbol | Símbolo del instrumento | Texto |
| Market | Mercado | Texto |
| ISIN | Código ISIN | Texto |
| Cantidad | Suma de cantidades | #,##0.0000 |
| Precio Promedio | Precio ponderado | #,##0.00 |
| Valor Total | qtySum × avgPrice | #,##0.00 |
| Moneda | Código de moneda | Texto |
| # Archivos | Número de fuentes | Entero |

**Características**:
- ✅ Header row frozen (siempre visible al scrollear)
- ✅ Headers con fondo azul (#4472C4) y texto blanco
- ✅ Bordes en todas las celdas
- ✅ Filas alternadas con fondo gris claro
- ✅ Ancho de columnas auto-ajustado

#### 3. Hoja "Detalle por Archivo"

Tabla expandida con cada componente individual:

| Columna | Descripción | Formato |
|---------|-------------|---------|
| Instrumento | instrument_key | Texto |
| Symbol | Símbolo | Texto |
| Market | Mercado | Texto |
| Moneda | Código de moneda | Texto |
| Archivo | Nombre del archivo fuente | Texto |
| Cantidad | Cantidad de este archivo | #,##0.0000 |
| Precio | Precio en este archivo | #,##0.00 |
| Valor | qty × price | #,##0.00 |

**Ejemplo**:
Si GGAL.BCBA tiene 2 componentes (file1.csv y file2.csv), aparecerán 2 filas en esta hoja.

### API de Uso

```typescript
import { exportToExcel } from "@/lib/exporters";
import type { ConsolidatedPosition, ConsolidationSummary } from "@/lib/domain";

// Generar Excel
const buffer = await exportToExcel(positions, summary);

// Guardar a disco (Node.js)
import fs from "fs";
fs.writeFileSync("reporte.xlsx", buffer);

// O retornar en endpoint (Next.js)
return new NextResponse(buffer as unknown as BodyInit, {
  headers: {
    "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "Content-Disposition": 'attachment; filename="reporte.xlsx"',
  },
});
```

### Estilos Aplicados

```typescript
// Colores
const COLORS = {
  headerBg: "4472C4",      // Azul para headers
  headerText: "FFFFFF",    // Blanco
  borderColor: "D0D0D0",   // Gris claro
  altRow: "F2F2F2",        // Gris muy claro para filas alternadas
};

// Fuente
font: {
  name: "Calibri",
  size: 11,
  bold: true,  // Para headers
}

// Alineación
alignment: {
  vertical: "middle",
  horizontal: "center",  // Para headers
}
```

## PDF Exporter

### Estructura del Documento

El PDF generado contiene **múltiples páginas**:

#### Portada

- **Logo**: "INTEGRAL" en grande (48pt, azul)
- **Título**: "Reporte de Consolidación"
- **Subtítulo**: "Posiciones consolidadas del portfolio"
- **Fecha**: Timestamp de generación en español

#### Página de Resumen

**Resumen Ejecutivo** (4 cards):
- Archivos Activos
- Instrumentos Únicos
- Posiciones Totales
- Valor Estimado

**Distribución por Moneda** (tabla):
| Moneda | Instrumentos | Valor Total |
|--------|--------------|-------------|
| ARS | 30 | ARS 1,200,000.00 |
| USD | 15 | USD 50,000.00 |

#### Páginas de Posiciones

Tabla paginada (≈25 filas por página) con:
| Instrumento | Symbol | Market | Cantidad | Precio Avg | Valor Total | Moneda | Archivos |
|-------------|--------|--------|----------|------------|-------------|--------|----------|

**Características**:
- ✅ Headers con fondo azul y texto blanco
- ✅ Filas alternadas con fondo gris claro
- ✅ Footer con número de página en cada hoja
- ✅ Formatos numéricos apropiados

### API de Uso

```typescript
import React from "react";
import { renderToBuffer } from "@react-pdf/renderer";
import { ConsolidationPDFDocument } from "@/lib/exporters";

// Generar PDF
const pdfDoc = <ConsolidationPDFDocument positions={sorted} summary={summary} />;
const buffer = await renderToBuffer(pdfDoc);

// Retornar en endpoint
return new NextResponse(buffer as unknown as BodyInit, {
  headers: {
    "Content-Type": "application/pdf",
    "Content-Disposition": 'attachment; filename="reporte.pdf"',
  },
});
```

### Fuentes y Tipografía

El PDF usa **Roboto** como fuente principal, cargada desde CDN:

```typescript
Font.register({
  family: "Roboto",
  fonts: [
    {
      src: "https://cdnjs.cloudflare.com/ajax/libs/ink/3.1.10/fonts/Roboto/roboto-regular-webfont.ttf",
    },
    {
      src: "https://cdnjs.cloudflare.com/ajax/libs/ink/3.1.10/fonts/Roboto/roboto-bold-webfont.ttf",
      fontWeight: "bold",
    },
  ],
});
```

**Alternativa con fuentes locales:**

1. Descargar fuentes Roboto
2. Guardar en `/public/fonts/`
3. Actualizar registro:

```typescript
Font.register({
  family: "Roboto",
  fonts: [
    { src: "/fonts/Roboto-Regular.ttf" },
    { src: "/fonts/Roboto-Bold.ttf", fontWeight: "bold" },
  ],
});
```

### Logo Personalizado

Para usar un logo personalizado (SVG o imagen):

```typescript
// En pdf-exporter.tsx
import { Image } from "@react-pdf/renderer";

const CoverPage: React.FC = () => (
  <Page size="A4" style={styles.coverPage}>
    <Image
      src="/logo.png"
      style={{ width: 200, marginBottom: 20 }}
    />
    <Text style={styles.coverTitle}>Reporte de Consolidación</Text>
    {/* ... */}
  </Page>
);
```

**Notas**:
- Logo debe estar en `/public/`
- Formatos soportados: PNG, JPG, SVG
- Optimizar tamaño para reducir peso del PDF

## API Endpoints

### POST /api/export/excel

Genera y descarga un archivo Excel con las posiciones consolidadas.

**Request:**

```bash
curl -X POST http://localhost:3000/api/export/excel \
  -H "Content-Type: application/json" \
  -d '{
    "sortBy": "totalValue",
    "sortOrder": "desc"
  }'
```

**Body (opcional):**

```typescript
{
  sortBy?: "instrumentKey" | "symbol" | "qtySum" | "totalValue" | "fileCount";
  sortOrder?: "asc" | "desc";
}
```

**Response:**

- **Status 200**: Buffer del archivo Excel
- **Headers**:
  - `Content-Type`: `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`
  - `Content-Disposition`: `attachment; filename="integral-consolidacion-YYYY-MM-DD.xlsx"`
  - `Content-Length`: Tamaño del archivo

**Errors:**

- **404**: No hay posiciones activas
- **500**: Error al generar Excel

### POST /api/export/pdf

Genera y descarga un archivo PDF con las posiciones consolidadas.

**Request:**

```bash
curl -X POST http://localhost:3000/api/export/pdf \
  -H "Content-Type: application/json" \
  -d '{
    "sortBy": "instrumentKey",
    "sortOrder": "asc"
  }'
```

**Body (opcional):**

```typescript
{
  sortBy?: "instrumentKey" | "symbol" | "qtySum" | "totalValue" | "fileCount";
  sortOrder?: "asc" | "desc";
}
```

**Response:**

- **Status 200**: Buffer del archivo PDF
- **Headers**:
  - `Content-Type`: `application/pdf`
  - `Content-Disposition`: `attachment; filename="integral-consolidacion-YYYY-MM-DD.pdf"`
  - `Content-Length`: Tamaño del archivo

**Errors:**

- **404**: No hay posiciones activas
- **500**: Error al generar PDF

## UI - Botones de Exportación

### Ubicación

Los botones de exportación están ubicados en el **header de la página de consolidación** (`/integral/consolidation`), junto al botón "Actualizar".

### Implementación

```typescript
// En src/app/integral/consolidation/page.tsx

const [exportingExcel, setExportingExcel] = useState(false);
const [exportingPdf, setExportingPdf] = useState(false);

const handleExportExcel = async () => {
  try {
    setExportingExcel(true);

    const response = await fetch("/api/export/excel", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sortBy: sortField,
        sortOrder: sortOrder,
      }),
    });

    if (!response.ok) throw new Error("Error al generar Excel");

    // Descargar archivo
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `integral-consolidacion-${new Date().toISOString().split("T")[0]}.xlsx`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  } catch (error) {
    alert("Error al exportar a Excel. Por favor intenta de nuevo.");
  } finally {
    setExportingExcel(false);
  }
};
```

### Estados de Botón

**Botón "Exportar XLSX":**
- **Color**: Verde (bg-green-600)
- **Icono**: Documento con flecha hacia abajo
- **Loading**: Spinner + "Generando..."
- **Disabled cuando**:
  - Se está exportando (exportingExcel = true)
  - Se está cargando la página (loading = true)
  - No hay posiciones (positions.length === 0)

**Botón "Exportar PDF":**
- **Color**: Rojo (bg-red-600)
- **Icono**: Documento
- **Loading**: Spinner + "Generando..."
- **Disabled cuando**: Mismas condiciones que Excel

### Manejo de Errores

```typescript
try {
  // ... exportación
} catch (error) {
  console.error("Error exporting:", error);
  alert("Error al exportar. Por favor intenta de nuevo.");
}
```

**Mejoras posibles**:
- Usar toast notifications en lugar de alert()
- Mostrar mensaje de éxito al completar
- Progress bar para archivos grandes
- Reintentos automáticos en caso de error

## Testing

### Tests Unitarios

**Excel Exporter** (9 tests):

```bash
npm run test:run -- src/lib/exporters/excel-exporter.test.ts
```

Tests incluidos:
- ✅ Generación de buffer válido
- ✅ Creación de 3 hojas (Resumen, Consolidado, Detalle)
- ✅ Datos correctos en hoja Consolidado
- ✅ Datos correctos en hoja Detalle por Archivo
- ✅ Estadísticas en hoja Resumen
- ✅ Formatos numéricos aplicados
- ✅ Manejo de posiciones sin precios
- ✅ Metadata del workbook
- ✅ Headers frozen

### Tests de Integración

Para probar manualmente:

1. **Preparar datos**:
   - Subir archivos con posiciones
   - Asegurarse de tener al menos 2 archivos activos
   - Normalizar las posiciones

2. **Probar Excel**:
   ```bash
   # En navegador o con curl
   curl -X POST http://localhost:3000/api/export/excel \
     -o test-output.xlsx

   # Abrir con Excel o LibreOffice
   ```

3. **Probar PDF**:
   ```bash
   curl -X POST http://localhost:3000/api/export/pdf \
     -o test-output.pdf

   # Abrir con visor PDF
   ```

4. **Probar UI**:
   - Navegar a `/integral/consolidation`
   - Click en "Exportar XLSX"
   - Click en "Exportar PDF"
   - Verificar que se descarguen correctamente

### Tests Esperados

**Excel debe contener**:
- 3 hojas con nombres correctos
- Headers con fondo azul
- Números formateados con separadores de miles
- Filas alternadas con fondo gris
- Columnas auto-ajustadas

**PDF debe contener**:
- Portada con logo y fecha
- Resumen con 4 cards + tabla de monedas
- Tabla de posiciones paginada
- Footer con número de página
- Formato profesional

## Ejemplos de Uso

### Ejemplo 1: Exportar desde Consola

```typescript
import {
  getActiveNormalizedPositions,
  consolidate,
  generateSummary,
} from "@/lib/domain";
import { filesRepo } from "@/lib/data";
import { exportToExcel } from "@/lib/exporters";
import fs from "fs";

async function exportReport() {
  // 1. Obtener datos
  const activePositions = await getActiveNormalizedPositions();
  const consolidated = consolidate(activePositions);
  const files = await filesRepo.getAll({ includeDisabled: false });
  const summary = generateSummary(consolidated, files.length);

  // 2. Generar Excel
  const buffer = await exportToExcel(consolidated, summary);

  // 3. Guardar
  fs.writeFileSync("reporte.xlsx", buffer);
  console.log("✅ Excel exportado a reporte.xlsx");
}

exportReport();
```

### Ejemplo 2: Endpoint Personalizado

```typescript
// src/app/api/custom-export/route.ts
import { NextResponse } from "next/server";
import { exportToExcel } from "@/lib/exporters";

export async function GET() {
  // Lógica personalizada para obtener posiciones
  const positions = await getCustomPositions();
  const summary = calculateCustomSummary();

  // Generar Excel
  const buffer = await exportToExcel(positions, summary);

  return new NextResponse(buffer as unknown as BodyInit, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="custom-report.xlsx"',
    },
  });
}
```

### Ejemplo 3: Exportar con Filtros

```typescript
"use client";

import { useState } from "react";

export function FilteredExport() {
  const [currency, setCurrency] = useState("ARS");

  const handleExport = async () => {
    const response = await fetch("/api/export/excel", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sortBy: "totalValue",
        sortOrder: "desc",
        // Filtros personalizados (requiere modificar endpoint)
        filters: { currency },
      }),
    });

    const blob = await response.blob();
    // ... descargar
  };

  return (
    <div>
      <select value={currency} onChange={(e) => setCurrency(e.target.value)}>
        <option value="ARS">ARS</option>
        <option value="USD">USD</option>
      </select>
      <button onClick={handleExport}>Exportar {currency}</button>
    </div>
  );
}
```

## Performance

### Benchmarks

| Operación | Posiciones | Tiempo | Tamaño Archivo |
|-----------|------------|--------|----------------|
| Excel (100 pos) | 100 | ~500ms | ~50 KB |
| Excel (1000 pos) | 1000 | ~2s | ~300 KB |
| PDF (100 pos) | 100 | ~800ms | ~100 KB |
| PDF (1000 pos) | 1000 | ~3s | ~500 KB |

### Optimizaciones

**Para archivos grandes (>1000 posiciones)**:
- Usar streaming en lugar de buffer completo
- Paginar resultados en múltiples archivos
- Comprimir archivos (.zip)

**Para exportación frecuente**:
- Cachear datos consolidados
- Generar reportes en background (queue)
- Pre-generar reportes populares

**Ejemplo de streaming (Excel)**:

```typescript
import { Readable } from "stream";

export async function POST(request: NextRequest) {
  const workbook = await generateWorkbook(positions, summary);

  // Stream instead of buffer
  const stream = new Readable();
  stream.push(await workbook.xlsx.writeBuffer());
  stream.push(null);

  return new Response(stream as any, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="report.xlsx"',
    },
  });
}
```

## Troubleshooting

### Problema: Excel no abre / Corrupted file

**Causa**: Buffer no se generó correctamente o se modificó en el camino.

**Solución**:
1. Verificar que el buffer sea válido:
   ```typescript
   console.log("Buffer size:", buffer.length);
   // Debe ser > 0
   ```
2. Verificar headers de respuesta:
   ```typescript
   "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
   ```
3. Verificar que no haya encoding UTF-8 aplicado al buffer

### Problema: PDF con fuentes incorrectas

**Causa**: Fuentes no se cargaron desde CDN o ruta incorrecta.

**Solución**:
1. Usar fuentes locales en `/public/fonts/`
2. Verificar en logs de servidor:
   ```
   [PDF Export] Loading fonts from local...
   ```
3. Fallback a fuentes del sistema si es necesario

### Problema: Exportación muy lenta

**Causa**: Demasiadas posiciones o cálculos pesados.

**Solución**:
1. Limitar número de posiciones en UI:
   ```typescript
   if (positions.length > 1000) {
     alert("Demasiadas posiciones. Por favor filtra primero.");
     return;
   }
   ```
2. Mostrar progress indicator
3. Usar Web Workers para procesamiento

### Problema: Error "Out of memory"

**Causa**: Archivo demasiado grande para memoria.

**Solución**:
1. Usar streaming en lugar de buffer
2. Dividir en múltiples archivos
3. Incrementar límite de memoria de Node:
   ```bash
   NODE_OPTIONS=--max-old-space-size=4096 npm run dev
   ```

## Próximos Pasos

1. **Exportación programada**: Cron jobs para generar reportes automáticamente
2. **Email con adjunto**: Enviar reportes por email
3. **Gráficos en PDF**: Incluir charts usando recharts + canvas
4. **Templates personalizables**: Permitir personalizar logo, colores, fuentes
5. **Exportación a otros formatos**: CSV, JSON, XML
6. **Compresión**: Generar .zip con múltiples archivos
7. **Firma digital**: Firmar PDFs con certificado
8. **Historial de exports**: Guardar exports en DB para re-descarga

## Referencias

- [ExcelJS Documentation](https://github.com/exceljs/exceljs) - Librería para Excel
- [React PDF Documentation](https://react-pdf.org/) - Librería para PDF
- [Consolidation System](./CONSOLIDATION.md) - Sistema de consolidación
- [Next.js API Routes](https://nextjs.org/docs/app/building-your-application/routing/route-handlers) - API endpoints
