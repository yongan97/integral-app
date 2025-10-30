import { NextRequest, NextResponse } from "next/server";
import {
  getActiveNormalizedPositions,
  consolidate,
  generateSummary,
  sortConsolidated,
  type SortField,
  type SortOrder,
} from "@/lib/domain";
import { filesRepo } from "@/lib/data";
import { exportToExcel } from "@/lib/exporters";

export const dynamic = "force-dynamic";

/**
 * POST /api/export/excel
 *
 * Body (opcional):
 * {
 *   sortBy?: "instrumentKey" | "symbol" | "qtySum" | "totalValue" | "fileCount",
 *   sortOrder?: "asc" | "desc"
 * }
 *
 * Genera y descarga un archivo Excel con las posiciones consolidadas
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    // Parsear body (opcional)
    const body = await request.json().catch(() => ({}));
    const sortBy = (body.sortBy as SortField) || "instrumentKey";
    const sortOrder = (body.sortOrder as SortOrder) || "asc";

    console.log(`[Excel Export] Starting export with sort: ${sortBy} ${sortOrder}`);

    // 1. Obtener posiciones activas
    const activePositions = await getActiveNormalizedPositions();

    if (activePositions.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: "No hay posiciones activas para exportar",
        },
        { status: 404 }
      );
    }

    console.log(`[Excel Export] Found ${activePositions.length} active positions`);

    // 2. Consolidar
    const consolidated = consolidate(activePositions);

    // 3. Ordenar
    const sorted = sortConsolidated(consolidated, sortBy, sortOrder);

    // 4. Generar resumen
    const files = await filesRepo.getAll({ includeDisabled: false });
    const summary = generateSummary(sorted, files.length);

    console.log(`[Excel Export] Consolidated into ${sorted.length} instruments`);

    // 5. Generar Excel
    const buffer = await exportToExcel(sorted, summary);

    console.log(`[Excel Export] Generated Excel file (${buffer.length} bytes)`);

    // 6. Crear nombre de archivo con timestamp
    const timestamp = new Date().toISOString().split("T")[0];
    const filename = `integral-consolidacion-${timestamp}.xlsx`;

    // 7. Retornar archivo
    return new NextResponse(buffer as unknown as BodyInit, {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Content-Length": buffer.length.toString(),
      },
    });
  } catch (error) {
    console.error("[Excel Export] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Error al generar Excel",
      },
      { status: 500 }
    );
  }
}
