import { NextRequest, NextResponse } from "next/server";
import { rebuildNormalizedForFile, rebuildAllNormalized } from "@/lib/domain/normalize";

export const dynamic = "force-dynamic";

/**
 * POST /api/positions/rebuild
 *
 * Body (optional):
 * {
 *   fileId?: number  // Si se provee, rebuild solo ese archivo
 * }
 *
 * Si no se provee fileId, rebuild todos los archivos
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body = await request.json().catch(() => ({}));
    const { fileId } = body;

    if (fileId !== undefined && fileId !== null) {
      // Rebuild single file
      const fileIdNum = parseInt(String(fileId), 10);

      if (isNaN(fileIdNum)) {
        return NextResponse.json(
          {
            success: false,
            error: "Invalid fileId: must be a number",
          },
          { status: 400 }
        );
      }

      console.log(`[API] Rebuilding file ${fileIdNum}`);

      const result = await rebuildNormalizedForFile(fileIdNum);

      if (!result.success) {
        return NextResponse.json(
          {
            success: false,
            error: result.error || "Failed to rebuild file",
          },
          { status: 500 }
        );
      }

      return NextResponse.json({
        success: true,
        fileId: fileIdNum,
        rawCount: result.rawCount,
        normalizedCount: result.normalizedCount,
        instrumentsCreated: result.instrumentsCreated,
        message: `Successfully rebuilt file ${fileIdNum}: ${result.normalizedCount}/${result.rawCount} positions normalized`,
      });
    } else {
      // Rebuild all files
      console.log(`[API] Rebuilding all files`);

      const result = await rebuildAllNormalized();

      if (!result.success) {
        return NextResponse.json(
          {
            success: false,
            errors: result.errors,
            message: `Failed to rebuild some files. ${result.filesProcessed} files processed.`,
            filesProcessed: result.filesProcessed,
            totalRaw: result.totalRaw,
            totalNormalized: result.totalNormalized,
            totalInstruments: result.totalInstruments,
          },
          { status: 207 } // Multi-Status
        );
      }

      return NextResponse.json({
        success: true,
        filesProcessed: result.filesProcessed,
        totalRaw: result.totalRaw,
        totalNormalized: result.totalNormalized,
        totalInstruments: result.totalInstruments,
        message: `Successfully rebuilt all files: ${result.totalNormalized}/${result.totalRaw} positions normalized from ${result.filesProcessed} files`,
      });
    }
  } catch (error) {
    console.error("[API] Rebuild error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Internal server error",
      },
      { status: 500 }
    );
  }
}
