import { NextRequest, NextResponse } from "next/server";
import { filesRepo } from "@/lib/data";

export const dynamic = "force-dynamic";

// GET /api/files/:id
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const { id } = await params;
    const fileId = parseInt(id, 10);

    if (isNaN(fileId)) {
      return NextResponse.json({ success: false, error: "Invalid file ID" }, { status: 400 });
    }

    const file = await filesRepo.getById(fileId);

    if (!file) {
      return NextResponse.json({ success: false, error: "File not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: file });
  } catch (error) {
    console.error("Error fetching file:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch file" },
      { status: 500 }
    );
  }
}

// PATCH /api/files/:id
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const { id } = await params;
    const fileId = parseInt(id, 10);

    if (isNaN(fileId)) {
      return NextResponse.json({ success: false, error: "Invalid file ID" }, { status: 400 });
    }

    const body = await request.json();

    // Validate allowed fields
    const allowedFields = ["enabled", "name"];
    const updateData: { enabled?: boolean; name?: string } = {};

    for (const field of allowedFields) {
      if (field in body) {
        updateData[field as keyof typeof updateData] = body[field];
      }
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { success: false, error: "No valid fields to update" },
        { status: 400 }
      );
    }

    const file = await filesRepo.update(fileId, updateData);

    return NextResponse.json({
      success: true,
      file,
      message: "File updated successfully",
    });
  } catch (error) {
    console.error("Error updating file:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to update file",
      },
      { status: 500 }
    );
  }
}

// DELETE /api/files/:id
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const { id } = await params;
    const fileId = parseInt(id, 10);

    if (isNaN(fileId)) {
      return NextResponse.json({ success: false, error: "Invalid file ID" }, { status: 400 });
    }

    await filesRepo.delete(fileId);

    return NextResponse.json({
      success: true,
      message: "File deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting file:", error);
    return NextResponse.json(
      { success: false, error: "Failed to delete file" },
      { status: 500 }
    );
  }
}
