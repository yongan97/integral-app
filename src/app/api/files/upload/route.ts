import { NextRequest, NextResponse } from "next/server";
import { filesRepo, positionsRawRepo } from "@/lib/data";
import { hashBuffer } from "@/lib/utils/hashing";
import { uploadFile } from "@/lib/storage";
import { parseFile } from "@/lib/parsers";
import { rebuildNormalizedForFile } from "@/lib/domain/normalize";

export const dynamic = "force-dynamic";

interface UploadResult {
  success: boolean;
  file?: {
    id: number;
    name: string;
    hash: string;
    size: number;
    isDuplicate: boolean;
    rowsParsed?: number;
    positionsNormalized?: number;
    parseMethod?: string;
  };
  error?: string;
}

// POST /api/files/upload
export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const formData = await request.formData();
    const files = formData.getAll("files") as File[];

    if (files.length === 0) {
      return NextResponse.json(
        { success: false, error: "No files provided" },
        { status: 400 }
      );
    }

    const results: UploadResult[] = [];

    for (const file of files) {
      try {
        // Convert to buffer
        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        // Calculate hash
        const hash = hashBuffer(buffer);

        // Check if file already exists
        const existingFile = await filesRepo.getByHash(hash);

        if (existingFile) {
          // File already exists, return reference
          results.push({
            success: true,
            file: {
              id: existingFile.id,
              name: existingFile.name,
              hash: existingFile.hash,
              size: existingFile.size,
              isDuplicate: true,
            },
          });
          continue;
        }

        // Upload to storage
        const storageResult = await uploadFile(buffer, file.name, hash);

        if (!storageResult.success) {
          results.push({
            success: false,
            error: `Failed to upload ${file.name}: ${storageResult.error}`,
          });
          continue;
        }

        // Save metadata to database
        const newFile = await filesRepo.create({
          name: file.name,
          hash,
          mime: file.type || "application/octet-stream",
          size: file.size,
          storageKey: storageResult.storageKey,
          enabled: true,
        });

        // 🆕 PARSE FILE AUTOMATICALLY WITH AI VISION
        let rowsParsed = 0;
        let positionsNormalized = 0;
        let parseMethod = "none";

        try {
          console.log(`[Upload] Parsing ${file.name} (${file.type})...`);

          // Parse file (will use AI Vision for PDFs if available)
          const parseResult = await parseFile(
            arrayBuffer,
            file.type || "application/octet-stream",
            file.name
          );

          rowsParsed = parseResult.rows.length;
          parseMethod = parseResult.meta.source || "standard";

          console.log(
            `[Upload] Parsed ${rowsParsed} rows using ${parseMethod}`
          );

          // Save raw positions
          if (parseResult.rows.length > 0) {
            await positionsRawRepo.createMany(
              parseResult.rows.map((row, index) => ({
                fileId: newFile.id,
                rowIndex: index,
                jsonRaw: row,
              }))
            );

            // Normalize positions
            const rebuildResult = await rebuildNormalizedForFile(newFile.id);
            positionsNormalized = rebuildResult.normalizedCount;

            console.log(
              `[Upload] Normalized ${positionsNormalized} positions`
            );
          }
        } catch (parseError) {
          console.error(`[Upload] Parse error for ${file.name}:`, parseError);
          // Don't fail upload if parse fails, just log it
        }

        results.push({
          success: true,
          file: {
            id: newFile.id,
            name: newFile.name,
            hash: newFile.hash,
            size: newFile.size,
            isDuplicate: false,
            rowsParsed,
            positionsNormalized,
            parseMethod,
          },
        });
      } catch (error) {
        console.error(`Error processing file ${file.name}:`, error);
        results.push({
          success: false,
          error: `Failed to process ${file.name}: ${
            error instanceof Error ? error.message : "Unknown error"
          }`,
        });
      }
    }

    // Get updated files list
    const allFiles = await filesRepo.getAll();

    const hasErrors = results.some((r) => !r.success);

    return NextResponse.json(
      {
        success: !hasErrors,
        results,
        files: allFiles,
        message: `Processed ${results.length} file(s). ${
          results.filter((r) => r.success).length
        } succeeded, ${results.filter((r) => !r.success).length} failed.`,
      },
      { status: hasErrors ? 207 : 200 } // 207 Multi-Status if some failed
    );
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to upload files",
      },
      { status: 500 }
    );
  }
}
