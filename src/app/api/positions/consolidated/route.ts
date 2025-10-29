import { NextRequest, NextResponse } from "next/server";
import { positionsNormalizedRepo } from "@/lib/data";

export const dynamic = "force-dynamic";

// GET /api/positions/consolidated
export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const consolidated = await positionsNormalizedRepo.getConsolidated();

    return NextResponse.json({ success: true, data: consolidated });
  } catch (error) {
    console.error("Error fetching consolidated positions:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch consolidated positions" },
      { status: 500 }
    );
  }
}
