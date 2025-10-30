# Sistema de Upload de Archivos - Integral

## Descripción General

El sistema de upload de Integral permite subir archivos (CSV, XLSX, XLS, PDF) con detección automática de duplicados mediante hash SHA-256 y almacenamiento dual (Supabase Storage o filesystem local).

## Características

- ✅ **Drag & Drop**: Interfaz intuitiva para subir archivos
- ✅ **Múltiples archivos**: Soporta carga simultánea de múltiples archivos
- ✅ **Detección de duplicados**: Hash SHA-256 basado en contenido para evitar re-procesamiento
- ✅ **Almacenamiento dual**: Supabase Storage (opcional) con fallback a filesystem local
- ✅ **Validación de tipos**: Solo acepta CSV, XLSX, XLS y PDF
- ✅ **Gestión de archivos**: Toggle para habilitar/deshabilitar archivos
- ✅ **Manejo de errores**: Feedback visual con toasts para éxito y errores
- ✅ **Tests unitarios**: Cobertura completa de hashing y upload

## Arquitectura

### Componentes

#### 1. DropZone Component (`src/components/drop-zone.tsx`)

Componente de React para drag & drop de archivos:

```tsx
<DropZone
  onUploadComplete={(response) => {
    console.log('Files uploaded:', response.files);
  }}
/>
```

**Props**:
- `onUploadComplete?: (response: UploadResponse) => void` - Callback cuando se completa el upload
- `className?: string` - Clases CSS adicionales

**Características**:
- Validación de tipos de archivo en el cliente
- Estados visuales para drag (normal, active, reject)
- Loading state durante el upload
- Feedback de progreso

#### 2. FilesList Component (`src/components/files-list.tsx`)

Lista de archivos con toggle enabled/disabled:

```tsx
<FilesList
  files={files}
  onFileUpdated={(file) => {
    console.log('File updated:', file);
  }}
/>
```

**Props**:
- `files: FileItem[]` - Array de archivos a mostrar
- `onFileUpdated?: (file: FileItem) => void` - Callback cuando se actualiza un archivo
- `className?: string` - Clases CSS adicionales

**Información mostrada**:
- Nombre del archivo
- Tamaño (formateado)
- Fecha de subida
- Hash SHA-256
- Estado enabled/disabled con toggle

### API Endpoints

#### POST `/api/files/upload`

Endpoint para subir archivos.

**Request**:
```typescript
// FormData con uno o más archivos
const formData = new FormData();
formData.append('files', file1);
formData.append('files', file2);
```

**Response**:
```typescript
{
  success: boolean;
  results: Array<{
    success: boolean;
    file?: {
      id: number;
      name: string;
      hash: string;
      size: number;
      isDuplicate: boolean;
    };
    error?: string;
  }>;
  files: Array<{
    id: number;
    name: string;
    hash: string;
    size: number;
    uploadedAt: string;
    enabled: boolean;
  }>;
  message: string;
}
```

**Status Codes**:
- `200`: Todos los archivos procesados correctamente
- `207`: Algunos archivos fallaron (Multi-Status)
- `400`: No se enviaron archivos
- `500`: Error del servidor

**Flujo de procesamiento**:
1. Recibe archivos desde FormData
2. Para cada archivo:
   - Convierte a Buffer
   - Calcula hash SHA-256 del contenido
   - Verifica duplicados en la base de datos
   - Si es duplicado: retorna referencia existente
   - Si es nuevo:
     - Sube a storage (Supabase o local)
     - Guarda metadata en base de datos
     - Retorna nuevo registro
3. Retorna todos los resultados + lista actualizada de archivos

#### PATCH `/api/files/:id`

Actualiza campos de un archivo.

**Request**:
```typescript
{
  enabled?: boolean;  // Toggle enabled/disabled
  name?: string;      // Cambiar nombre
}
```

**Response**:
```typescript
{
  success: boolean;
  file: {
    id: number;
    name: string;
    hash: string;
    size: number;
    uploadedAt: string;
    enabled: boolean;
    storageKey: string | null;
    mime: string;
  };
  message: string;
}
```

**Status Codes**:
- `200`: Archivo actualizado correctamente
- `400`: ID inválido o sin campos para actualizar
- `500`: Error del servidor

### Storage Layer (`src/lib/storage/index.ts`)

Abstracción de almacenamiento con soporte dual:

```typescript
interface StorageResult {
  success: boolean;
  storageKey?: string;  // Clave en storage
  error?: string;
  url?: string;         // URL pública (si aplica)
}

// Sube un archivo
await uploadFile(buffer, filename, hash);

// Elimina un archivo
await deleteFile(storageKey);

// Verifica configuración
const status = isStorageConfigured();
// { supabase: boolean, local: boolean }
```

**Estrategia de storage**:
1. Intenta Supabase Storage si está configurado
2. Si falla o no está configurado, usa filesystem local
3. Los archivos se almacenan en: `<hash>/<filename>`

### Hashing Utilities (`src/lib/utils/hashing.ts`)

Funciones de hash criptográfico:

```typescript
// Hash de archivo (browser)
const hash = await hashFile(file);

// Hash de buffer (server)
const hash = hashBuffer(buffer);

// Hash de string
const hash = hashString("content");

// Generar ID único
const id = generateId();
```

**Importante**: El hash es **determinístico** basado en contenido, lo que permite:
- Detectar duplicados exactos
- Evitar re-procesamiento de archivos idénticos
- Ahorrar espacio de almacenamiento

## Variables de Entorno

### Requeridas

```bash
# Database
DATABASE_URL="postgresql://user:pass@host:5432/dbname"
```

### Opcionales - Supabase Storage

Si quieres usar Supabase Storage en lugar del filesystem local:

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL="https://your-project.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="your-anon-key"
STORAGE_BUCKET="integral-files"  # Default: "integral-files"
```

### Opcionales - Storage Local

```bash
# Local filesystem storage path
LOCAL_STORAGE_PATH="./uploads"  # Default: "./uploads"
```

**Nota**: Si no configuras Supabase, el sistema usará automáticamente el filesystem local.

## Configuración

### 1. Setup Base (Requerido)

```bash
# Instalar dependencias
npm install

# Configurar base de datos
echo 'DATABASE_URL="postgresql://..."' > .env.local

# Ejecutar migraciones
npm run db:migrate
```

### 2. Setup con Supabase (Opcional)

Si quieres usar Supabase Storage:

```bash
# Agregar variables de Supabase
echo 'NEXT_PUBLIC_SUPABASE_URL="https://..."' >> .env.local
echo 'NEXT_PUBLIC_SUPABASE_ANON_KEY="..."' >> .env.local
```

**Crear bucket en Supabase**:

1. Ve a tu proyecto en Supabase Dashboard
2. Storage > Create bucket
3. Nombre: `integral-files` (o el que prefieras)
4. Public: No (los archivos se acceden via API)
5. File size limit: según necesidad

**Políticas de Storage** (SQL):

```sql
-- Permitir insert para usuarios autenticados (opcional)
CREATE POLICY "Allow authenticated uploads"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'integral-files');

-- Permitir select para el servicio
CREATE POLICY "Allow service read"
ON storage.objects FOR SELECT
TO service_role
USING (bucket_id = 'integral-files');
```

### 3. Setup con Storage Local (Default)

No requiere configuración adicional. Los archivos se guardarán en `./uploads`.

**Importante**: Si deployás en Vercel u otro serverless, deberías usar Supabase Storage ya que el filesystem local es efímero.

## Uso en la Aplicación

### Ejemplo Completo

```tsx
'use client';

import { useState } from 'react';
import { DropZone } from '@/components/drop-zone';
import { FilesList } from '@/components/files-list';

export default function UploadPage() {
  const [files, setFiles] = useState([]);

  const handleUploadComplete = (response) => {
    setFiles(response.files);
  };

  const handleFileUpdated = (updatedFile) => {
    setFiles(prev => prev.map(f =>
      f.id === updatedFile.id ? updatedFile : f
    ));
  };

  return (
    <div className="space-y-6">
      <DropZone onUploadComplete={handleUploadComplete} />
      <FilesList
        files={files}
        onFileUpdated={handleFileUpdated}
      />
    </div>
  );
}
```

### Carga Inicial de Archivos

```tsx
import { filesRepo } from '@/lib/data';

// En un Server Component
const files = await filesRepo.getAll();

// En un Client Component (via API)
const response = await fetch('/api/files');
const data = await response.json();
const files = data.files;
```

## Testing

### Ejecutar Tests

```bash
# Todos los tests
npm run test:run

# Tests en modo watch
npm test

# Tests con coverage
npm run test:coverage
```

### Tests Incluidos

1. **Hashing Tests** (`src/lib/utils/hashing.test.ts`):
   - Consistencia de hash para mismo contenido
   - Hashes diferentes para contenido diferente
   - Soporte de ArrayBuffer
   - Validación con valores conocidos
   - Case sensitivity

2. **Upload Route Tests** (`src/app/api/files/upload/route.test.ts`):
   - Validación de archivos vacíos
   - Detección de duplicados
   - Upload exitoso de archivos nuevos
   - Manejo de errores de storage
   - Procesamiento de múltiples archivos
   - MIME type default

## Troubleshooting

### Error: "Network error" al subir archivos

**Causa**: Límite de tamaño de Next.js excedido.

**Solución**: Incrementa el límite en `next.config.ts`:

```typescript
export default {
  experimental: {
    serverActions: {
      bodySizeLimit: '10mb', // Ajusta según necesidad
    },
  },
};
```

### Error: "Failed to upload to Supabase"

**Causa**: Credenciales incorrectas o bucket inexistente.

**Solución**:
1. Verifica que las variables de entorno sean correctas
2. Verifica que el bucket exista en Supabase
3. Verifica las políticas de storage
4. El sistema usará automáticamente filesystem local como fallback

### Archivos duplicados no se detectan

**Causa**: El hash se calcula sobre el contenido. Archivos con nombres diferentes pero contenido idéntico se consideran duplicados.

**Solución**: Esto es el comportamiento esperado. Si necesitas permitir duplicados, modifica `src/app/api/files/upload/route.ts` para no verificar el hash.

### Tests fallan con "Cannot find module crypto-js"

**Causa**: Dependencia no instalada.

**Solución**:
```bash
npm install crypto-js
npm install -D @types/crypto-js
```

## Próximos Pasos

Ahora que el sistema de upload está funcionando, puedes:

1. **Implementar parseo**: Ver `FLUJO_CORRECTO.md` para el flujo completo
2. **Agregar validaciones**: Validar formato de archivos al subirlos
3. **Implementar preview**: Mostrar preview del contenido antes de procesar
4. **Agregar búsqueda**: Filtrar archivos por nombre, fecha, etc.
5. **Implementar eliminación**: Agregar opción para eliminar archivos

## Referencias

- [Schema Reference](./SCHEMA_REFERENCE.md) - Estructura de la base de datos
- [Migrations Guide](./MIGRATIONS.md) - Guía de migraciones
- [Flujo Correcto](./FLUJO_CORRECTO.md) - Flujo completo de procesamiento
