import { NextRequest, NextResponse } from "next/server";
import { filesRepo } from "@/lib/data";
import { getMultipleFileStats } from "@/lib/data/file-stats";
import type { NewFile } from "@/db/schema";

export const dynamic = "force-dynamic";

// GET /api/files
export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const searchParams = request.nextUrl.searchParams;
    const includeDisabled = searchParams.get("includeDisabled") === "true";
    const includeStats = searchParams.get("includeStats") === "true";

    const files = await filesRepo.getAll({ includeDisabled });

    // Optionally include error statistics
    if (includeStats) {
      const fileIds = files.map((f) => f.id);
      const statsMap = await getMultipleFileStats(fileIds);

      const filesWithStats = files.map((file) => ({
        ...file,
        stats: statsMap.get(file.id) || null,
      }));

      return NextResponse.json({ success: true, data: filesWithStats });
    }

    return NextResponse.json({ success: true, data: files });
  } catch (error) {
    console.error("Error fetching files:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch files" },
      { status: 500 }
    );
  }
}

// POST /api/files
export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body = await request.json();

    // Basic validation
    if (!body.name || !body.hash || !body.mime || !body.size) {
      return NextResponse.json(
        { success: false, error: "Missing required fields: name, hash, mime, size" },
        { status: 400 }
      );
    }

    const data: NewFile = {
      name: body.name,
      hash: body.hash,
      mime: body.mime,
      size: body.size,
      storageKey: body.storageKey,
      enabled: body.enabled ?? true,
    };

    const file = await filesRepo.create(data);

    return NextResponse.json(
      { success: true, data: file, message: "File created successfully" },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating file:", error);

    if (error instanceof Error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }

    return NextResponse.json(
      { success: false, error: "Failed to create file" },
      { status: 500 }
    );
  }
}
