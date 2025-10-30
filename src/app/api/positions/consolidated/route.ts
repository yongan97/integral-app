import { NextRequest, NextResponse } from "next/server";
import { positionsNormalizedRepo } from "@/lib/data";
import { db } from "@/db";
import { positionsRaw, positionsNormalized } from "@/db/schema";
import { sql, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

// GET /api/positions/consolidated
export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const consolidated = await positionsNormalizedRepo.getConsolidated();

    // Para cada posición consolidada, obtener la categoría del raw
    const withCategories = await Promise.all(
      consolidated.map(async (pos) => {
        // Buscar una posición raw que coincida con este instrumentKey
        const rawPos = await db
          .select({ jsonRaw: positionsRaw.jsonRaw })
          .from(positionsRaw)
          .innerJoin(positionsNormalized, eq(positionsRaw.fileId, positionsNormalized.fileId))
          .where(eq(positionsNormalized.instrumentKey, pos.instrumentKey))
          .limit(1);

        const categoria = rawPos[0]?.jsonRaw?.categoria || "Otro";

        const qty = parseFloat(pos.totalQty) || 0;
        const price = parseFloat(pos.avgPrice || "0") || 0;
        const totalValue = qty * price;

        return {
          instrumentKey: pos.instrumentKey,
          symbol: pos.symbol || "N/A",
          market: pos.market,
          currency: pos.currency,
          totalQty: qty,
          avgPrice: price,
          totalValue: totalValue,
          positionCount: pos.positionCount,
          category: categoria,
        };
      })
    );

    const withValues = withCategories;

    // Calcular el total general para porcentajes
    const grandTotal = withValues.reduce((sum, pos) => sum + pos.totalValue, 0);

    // Agregar porcentajes
    const withPercentages = withValues.map((pos) => ({
      ...pos,
      percentage: grandTotal > 0 ? (pos.totalValue / grandTotal) * 100 : 0,
    }));

    return NextResponse.json({ success: true, data: withPercentages });
  } catch (error) {
    console.error("Error fetching consolidated positions:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch consolidated positions" },
      { status: 500 }
    );
  }
}
