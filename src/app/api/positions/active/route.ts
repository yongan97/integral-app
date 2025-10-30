import { NextRequest, NextResponse } from "next/server";
import { getActiveNormalizedPositions } from "@/lib/domain";

export const dynamic = "force-dynamic";

// GET /api/positions/active - Get positions from enabled files only
export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const positions = await getActiveNormalizedPositions();

    return NextResponse.json({ success: true, data: positions });
  } catch (error) {
    console.error("Error fetching active positions:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch active positions" },
      { status: 500 }
    );
  }
}
