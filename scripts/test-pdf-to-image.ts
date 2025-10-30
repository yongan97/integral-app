/**
 * Script para probar la conversión de PDF a imagen
 */
import { readFile, writeFile } from "fs/promises";
import { pdfToImages } from "@/lib/utils/pdfToImageSimple";

async function main() {
  const pdfPath = process.argv[2] || "C:/Users/JohnGahan/Downloads/descarga (68).pdf";

  console.log(`📄 Leyendo: ${pdfPath}`);

  const fileBuffer = await readFile(pdfPath);
  const arrayBuffer = fileBuffer.buffer.slice(
    fileBuffer.byteOffset,
    fileBuffer.byteOffset + fileBuffer.byteLength
  );

  console.log(`✅ PDF leído: ${(fileBuffer.length / 1024).toFixed(2)} KB`);
  console.log(`🔄 Convirtiendo a imagen...`);

  const images = await pdfToImages(arrayBuffer, {
    scale: 2.0,
    maxPages: 1,
  });

  console.log(`✅ ${images.length} imagen(es) generada(s)`);
  console.log(`📏 Tamaño de imagen: ${(images[0].length / 1024).toFixed(2)} KB`);

  // Guardar para inspección
  const outputPath = "C:/Users/JohnGahan/Downloads/test-output.png";
  await writeFile(outputPath, images[0]);

  console.log(`💾 Imagen guardada en: ${outputPath}`);
  console.log(`\n👀 Abre la imagen para verificar que se vea correctamente`);
}

main();
