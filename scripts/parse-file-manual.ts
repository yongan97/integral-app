/**
 * Script para parsear manualmente un archivo con AI Vision
 * Uso: npx tsx --env-file=.env.local scripts/parse-file-manual.ts <fileId>
 */

import { filesRepo, positionsRawRepo } from "@/lib/data";
import { downloadFile } from "@/lib/storage";
import { parseFile } from "@/lib/parsers";
import { rebuildNormalizedForFile } from "@/lib/domain/normalize";

async function main() {
  const fileId = parseInt(process.argv[2], 10);

  if (isNaN(fileId)) {
    console.error("❌ Usage: npx tsx --env-file=.env.local scripts/parse-file-manual.ts <fileId>");
    process.exit(1);
  }

  console.log(`📄 Parseando archivo ID: ${fileId}...`);

  // 1. Obtener metadata del archivo
  const file = await filesRepo.getById(fileId);

  if (!file) {
    console.error(`❌ Archivo ${fileId} no encontrado`);
    process.exit(1);
  }

  if (!file.storageKey) {
    console.error(`❌ Archivo ${fileId} no tiene storageKey`);
    process.exit(1);
  }

  console.log(`✅ Archivo: ${file.name} (${file.mime})`);

  // 2. Descargar archivo del storage
  console.log(`📥 Descargando archivo...`);
  const downloadResult = await downloadFile(file.storageKey);

  if (!downloadResult.success || !downloadResult.buffer) {
    console.error(`❌ Error descargando: ${downloadResult.error}`);
    process.exit(1);
  }

  console.log(`✅ Descargado: ${(downloadResult.buffer.byteLength / 1024).toFixed(2)} KB`);

  // 3. Parsear archivo con AI Vision
  console.log(`🤖 Parseando con Claude Vision AI...`);
  try {
    const parseResult = await parseFile(
      downloadResult.buffer,
      file.mime,
      file.name
    );

    console.log(`✅ Parseado: ${parseResult.rows.length} filas`);
    console.log(`📊 Método: ${parseResult.meta.source || "standard"}`);

    // 4. Borrar posiciones raw existentes
    await positionsRawRepo.deleteByFileId(fileId);
    console.log(`🗑️  Eliminadas posiciones raw anteriores`);

    // 5. Guardar nuevas posiciones raw
    if (parseResult.rows.length > 0) {
      await positionsRawRepo.createMany(
        parseResult.rows.map((row, index) => ({
          fileId,
          rowIndex: index,
          jsonRaw: row,
        }))
      );
      console.log(`💾 Guardadas ${parseResult.rows.length} posiciones raw`);
    }

    // 6. Normalizar posiciones
    console.log(`🔄 Normalizando posiciones...`);
    const rebuildResult = await rebuildNormalizedForFile(fileId);

    console.log(`\n✅ **COMPLETADO**`);
    console.log(`   - Filas parseadas: ${parseResult.rows.length}`);
    console.log(`   - Posiciones normalizadas: ${rebuildResult.normalizedCount}`);
    console.log(`   - Instrumentos creados: ${rebuildResult.instrumentsCreated}`);
    console.log(`   - Método de parseo: ${parseResult.meta.source || "standard"}`);

    if (parseResult.meta.client) {
      console.log(`   - Cliente: ${parseResult.meta.client.name || "N/A"}`);
    }
    if (parseResult.meta.date) {
      console.log(`   - Fecha: ${parseResult.meta.date}`);
    }

    process.exit(0);
  } catch (error) {
    console.error(`\n❌ Error parseando:`, error);
    if (error instanceof Error) {
      console.error(error.message);
    }
    process.exit(1);
  }
}

main();
