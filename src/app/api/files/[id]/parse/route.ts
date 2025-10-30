import { NextRequest, NextResponse } from "next/server";
import { filesRepo, positionsRawRepo } from "@/lib/data";
import { downloadFile } from "@/lib/storage";
import { parseFile } from "@/lib/parsers";
import { rebuildNormalizedForFile } from "@/lib/domain/normalize";

export const dynamic = "force-dynamic";

/**
 * POST /api/files/[id]/parse
 *
 * Parsea un archivo y guarda las posiciones raw en la BD
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
): Promise<NextResponse> {
  try {
    const fileId = parseInt(params.id, 10);

    if (isNaN(fileId)) {
      return NextResponse.json(
        { success: false, error: "Invalid file ID" },
        { status: 400 }
      );
    }

    console.log(`[API] Parsing file ${fileId}...`);

    // 1. Obtener metadata del archivo
    const file = await filesRepo.getById(fileId);

    if (!file) {
      return NextResponse.json(
        { success: false, error: "File not found" },
        { status: 404 }
      );
    }

    if (!file.storageKey) {
      return NextResponse.json(
        { success: false, error: "File has no storage key" },
        { status: 400 }
      );
    }

    console.log(`[API] Downloading file: ${file.name}`);

    // 2. Descargar archivo del storage
    const downloadResult = await downloadFile(file.storageKey);

    if (!downloadResult.success || !downloadResult.buffer) {
      return NextResponse.json(
        { success: false, error: "Failed to download file from storage" },
        { status: 500 }
      );
    }

    console.log(`[API] Parsing ${file.mime} file...`);

    // 3. Parsear archivo
    const parseResult = await parseFile(
      downloadResult.buffer,
      file.mime,
      file.name
    );

    console.log(`[API] Parsed ${parseResult.rows.length} rows`);

    // 4. Borrar posiciones raw existentes
    await positionsRawRepo.deleteByFileId(fileId);

    // 5. Guardar nuevas posiciones raw
    if (parseResult.rows.length > 0) {
      await positionsRawRepo.createMany(
        parseResult.rows.map((row, index) => ({
          fileId,
          rowIndex: index,
          jsonRaw: row,
        }))
      );
    }

    console.log(`[API] Saved ${parseResult.rows.length} raw positions`);

    // 6. Normalizar posiciones automáticamente
    console.log(`[API] Normalizing positions...`);
    const rebuildResult = await rebuildNormalizedForFile(fileId);

    return NextResponse.json({
      success: true,
      fileId,
      rowsParsed: parseResult.rows.length,
      positionsNormalized: rebuildResult.normalizedCount,
      instrumentsCreated: rebuildResult.instrumentsCreated,
      parseMethod: parseResult.meta.source || "standard",
      message: `Successfully parsed ${file.name}: ${parseResult.rows.length} rows → ${rebuildResult.normalizedCount} positions`,
    });
  } catch (error) {
    console.error("[API] Parse error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to parse file",
      },
      { status: 500 }
    );
  }
}
