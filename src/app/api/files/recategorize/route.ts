import { NextResponse } from "next/server";
import { db } from "@/db";
import { files, positionsRaw } from "@/db/schema";
import { eq } from "drizzle-orm";
import { categorizeByTicker } from "@/lib/utils/categorize";

export const dynamic = "force-dynamic";

/**
 * POST /api/files/recategorize
 * Re-categoriza todos los archivos existentes usando las nuevas reglas
 */
export async function POST() {
  try {
    console.log("[Recategorize] Starting re-categorization of all files...");

    // Obtener todos los archivos
    const allFiles = await db.select().from(files);
    console.log(`[Recategorize] Found ${allFiles.length} files`);

    let totalUpdated = 0;
    let totalPositions = 0;

    // Para cada archivo, actualizar categorías
    for (const file of allFiles) {
      console.log(`[Recategorize] Processing file ${file.id}: ${file.name}`);

      // Obtener todas las posiciones raw de este archivo
      const rawPositions = await db
        .select()
        .from(positionsRaw)
        .where(eq(positionsRaw.fileId, file.id));

      console.log(`[Recategorize]   Found ${rawPositions.length} positions`);

      // Actualizar cada posición
      for (const position of rawPositions) {
        const ticker =
          position.jsonRaw?.ticker ||
          position.jsonRaw?.symbol ||
          position.jsonRaw?.especie ||
          "UNKNOWN";

        // Obtener la nueva categoría
        console.log(`[Recategorize]     Analyzing ticker: "${ticker}"`);
        const newCategory = categorizeByTicker(ticker);
        const oldCategory = position.jsonRaw?.categoria || "N/A";

        console.log(`[Recategorize]       Old: "${oldCategory}", New: "${newCategory}"`);

        // Solo actualizar si cambió
        if (oldCategory !== newCategory) {
          console.log(
            `[Recategorize]     ${ticker}: "${oldCategory}" → "${newCategory}" (UPDATING)`
          );

          // Actualizar el jsonRaw con la nueva categoría
          const updatedJsonRaw = {
            ...position.jsonRaw,
            categoria: newCategory,
            category: newCategory,
          };

          // Guardar en la base de datos
          await db
            .update(positionsRaw)
            .set({ jsonRaw: updatedJsonRaw })
            .where(eq(positionsRaw.id, position.id));

          totalUpdated++;
        }

        totalPositions++;
      }
    }

    console.log(
      `[Recategorize] Completed! Updated ${totalUpdated} of ${totalPositions} positions`
    );

    return NextResponse.json({
      success: true,
      message: "Re-categorization completed",
      stats: {
        filesProcessed: allFiles.length,
        totalPositions: totalPositions,
        positionsUpdated: totalUpdated,
      },
    });
  } catch (error) {
    console.error("[Recategorize] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to re-categorize files",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
