import { NextResponse } from "next/server";
import { db } from "@/db";
import { positionsNormalized, files } from "@/db/schema";
import { sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

/**
 * GET /api/summary
 *
 * Devuelve el resumen del portafolio basado en datos reales
 */
export async function GET() {
  try {
    // Contar archivos procesados (solo enabled)
    const filesCount = await db
      .select({ count: sql<number>`count(*)` })
      .from(files)
      .where(sql`${files.enabled} = true`);

    // Contar posiciones normalizadas
    const positionsCount = await db
      .select({ count: sql<number>`count(*)` })
      .from(positionsNormalized);

    // Calcular valor total del portafolio (qty * price)
    const portfolioStats = await db
      .select({
        totalValue: sql<number>`sum(${positionsNormalized.qty}::numeric * COALESCE(${positionsNormalized.price}::numeric, 0))`,
      })
      .from(positionsNormalized);

    const totalValue = Number(portfolioStats[0]?.totalValue || 0);
    const totalResult = 0; // Sin datos de resultado por ahora
    const totalGainLossPercent = 0; // Sin datos de resultado por ahora

    // Contar instrumentos únicos
    const uniqueInstruments = await db
      .select({ count: sql<number>`count(distinct ${positionsNormalized.instrumentKey})` })
      .from(positionsNormalized);

    const summary = {
      totalFiles: Number(filesCount[0]?.count || 0),
      totalPositions: Number(positionsCount[0]?.count || 0),
      totalInstruments: Number(uniqueInstruments[0]?.count || 0),
      portfolioValue: totalValue,
      totalGainLoss: totalResult,
      totalGainLossPercent: totalGainLossPercent,
      lastUpdate: new Date(),
    };

    return NextResponse.json({ success: true, data: summary });
  } catch (error) {
    console.error("Error fetching summary:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to fetch summary",
      },
      { status: 500 }
    );
  }
}
