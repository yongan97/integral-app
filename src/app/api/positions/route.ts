import { NextRequest, NextResponse } from "next/server";
import { positionsNormalizedRepo } from "@/lib/data";

export const dynamic = "force-dynamic";

// GET /api/positions?fileId=123 or /api/positions (all)
export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const searchParams = request.nextUrl.searchParams;
    const fileId = searchParams.get("fileId");
    const instrumentKey = searchParams.get("instrumentKey");

    let positions;

    if (fileId) {
      positions = await positionsNormalizedRepo.getByFileId(parseInt(fileId, 10));
    } else if (instrumentKey) {
      positions = await positionsNormalizedRepo.getByInstrumentKey(instrumentKey);
    } else {
      positions = await positionsNormalizedRepo.getAll();
    }

    return NextResponse.json({ success: true, data: positions });
  } catch (error) {
    console.error("Error fetching positions:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch positions" },
      { status: 500 }
    );
  }
}

// POST /api/positions
export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body = await request.json();

    // Check if it's a batch create
    if (Array.isArray(body)) {
      const positions = await positionsNormalizedRepo.createMany(body);
      return NextResponse.json(
        {
          success: true,
          data: positions,
          message: `${positions.length} positions created successfully`,
        },
        { status: 201 }
      );
    }

    // Single position create
    const position = await positionsNormalizedRepo.create(body);

    return NextResponse.json(
      { success: true, data: position, message: "Position created successfully" },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating position:", error);

    if (error instanceof Error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }

    return NextResponse.json(
      { success: false, error: "Failed to create position" },
      { status: 500 }
    );
  }
}
