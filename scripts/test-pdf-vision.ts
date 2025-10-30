/**
 * Script de prueba para AI Vision PDF Parser
 *
 * Uso:
 *   tsx --env-file=.env.local scripts/test-pdf-vision.ts <path-to-pdf>
 *
 * Ejemplo:
 *   tsx --env-file=.env.local scripts/test-pdf-vision.ts "C:/Users/JohnGahan/Downloads/descarga (68).pdf"
 */

import { readFile } from "fs/promises";
import { parsePDFWithVision } from "@/lib/parsers/pdfVisionParser";
import { parsePDFLegacy } from "@/lib/parsers/pdfParser";

async function main() {
  const pdfPath = process.argv[2];

  if (!pdfPath) {
    console.error("Error: Debes proporcionar la ruta al archivo PDF");
    console.error("Uso: tsx --env-file=.env.local scripts/test-pdf-vision.ts <path-to-pdf>");
    process.exit(1);
  }

  console.log("=".repeat(80));
  console.log("🔬 TEST: AI Vision PDF Parser");
  console.log("=".repeat(80));
  console.log(`📄 Archivo: ${pdfPath}`);
  console.log("");

  try {
    // Leer el archivo PDF
    console.log("📖 Leyendo archivo...");
    const fileBuffer = await readFile(pdfPath);
    const arrayBuffer = fileBuffer.buffer.slice(
      fileBuffer.byteOffset,
      fileBuffer.byteOffset + fileBuffer.byteLength
    );

    console.log(`✅ Archivo leído: ${(fileBuffer.length / 1024).toFixed(2)} KB`);
    console.log("");

    // Verificar API key
    if (!process.env.ANTHROPIC_API_KEY) {
      console.error("❌ ERROR: ANTHROPIC_API_KEY no está configurada");
      console.error("Por favor, agrega tu API key en .env.local:");
      console.error('ANTHROPIC_API_KEY="sk-ant-..."');
      console.error("");
      console.error("Obtén tu API key en: https://console.anthropic.com/settings/keys");
      process.exit(1);
    }

    console.log("🤖 API Key detectada: ✅");
    console.log("");

    // Test 1: AI Vision
    console.log("-".repeat(80));
    console.log("🧠 TEST 1: AI Vision Parser");
    console.log("-".repeat(80));

    const startVision = Date.now();
    const visionResult = await parsePDFWithVision(arrayBuffer);
    const durationVision = Date.now() - startVision;

    console.log(`✅ Parsing exitoso con AI Vision`);
    console.log(`⏱️  Duración: ${(durationVision / 1000).toFixed(2)}s`);
    console.log(`📊 Filas extraídas: ${visionResult.rows.length}`);
    console.log("");

    // Mostrar metadata
    if (visionResult.meta.client) {
      console.log("👤 Cliente:", visionResult.meta.client);
    }
    if (visionResult.meta.date) {
      console.log("📅 Fecha:", visionResult.meta.date);
    }
    if (visionResult.meta.fxRate) {
      console.log("💱 Tipo de cambio:", visionResult.meta.fxRate);
    }
    if (visionResult.meta.totals) {
      console.log("💰 Totales:", visionResult.meta.totals);
    }
    console.log("");

    // Mostrar primeras posiciones
    console.log("📋 Primeras 5 posiciones:");
    console.log("-".repeat(80));
    visionResult.rows.slice(0, 5).forEach((row, idx) => {
      console.log(`${idx + 1}. ${row.ticker || row.symbol}:`);
      console.log(`   - Descripción: ${row.descripcion || "N/A"}`);
      console.log(`   - Categoría: ${row.categoria || "N/A"}`);
      console.log(`   - Cantidad: ${row.cantidad}`);
      console.log(`   - Precio: ${row.precio || "N/A"}`);
      console.log(`   - Importe USD: ${row.amountUSD || row.importe || "N/A"}`);
      console.log(`   - Moneda: ${row.moneda || row.currency || "USD"}`);
      console.log("");
    });

    // Test 2: Parser Legacy (comparación)
    console.log("-".repeat(80));
    console.log("🔧 TEST 2: Legacy Parser (pdf-parse) - Comparación");
    console.log("-".repeat(80));

    try {
      const startLegacy = Date.now();
      const legacyResult = await parsePDFLegacy(arrayBuffer);
      const durationLegacy = Date.now() - startLegacy;

      console.log(`✅ Parsing con pdf-parse completado`);
      console.log(`⏱️  Duración: ${(durationLegacy / 1000).toFixed(2)}s`);
      console.log(`📊 Filas extraídas: ${legacyResult.rows.length}`);
      console.log("");

      // Comparación
      console.log("-".repeat(80));
      console.log("📊 COMPARACIÓN");
      console.log("-".repeat(80));
      console.log(`AI Vision: ${visionResult.rows.length} posiciones en ${(durationVision / 1000).toFixed(2)}s`);
      console.log(`Legacy:    ${legacyResult.rows.length} filas en ${(durationLegacy / 1000).toFixed(2)}s`);
      console.log("");

      if (visionResult.rows.length > legacyResult.rows.length) {
        console.log("✅ AI Vision extrajo más datos estructurados que pdf-parse");
      } else if (legacyResult.rows.length > 0) {
        console.log("⚠️  pdf-parse pudo extraer algunas filas, pero probablemente sin estructura correcta");
      } else {
        console.log("❌ pdf-parse no pudo extraer datos (layout complejo)");
      }
    } catch (error) {
      console.log("❌ Legacy parser falló (esperado para PDFs complejos)");
      console.log(`   Error: ${error instanceof Error ? error.message : "Unknown"}`);
    }

    console.log("");
    console.log("=".repeat(80));
    console.log("✅ TEST COMPLETADO");
    console.log("=".repeat(80));

  } catch (error) {
    console.error("");
    console.error("=".repeat(80));
    console.error("❌ ERROR EN EL TEST");
    console.error("=".repeat(80));
    console.error(error);
    process.exit(1);
  }
}

main();
