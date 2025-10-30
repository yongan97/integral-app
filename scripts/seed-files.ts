/**
 * Script to seed database with fixture files
 * Simula el proceso de upload/parse/normalize sin usar la UI
 *
 * Run with: npm run seed:files
 */

// Load environment variables first
import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import * as fs from "fs";
import * as path from "path";
import { filesRepo, positionsRawRepo } from "@/lib/data";
import { hashBuffer } from "@/lib/utils/hashing";
import { uploadFile } from "@/lib/storage";
import { parseFile } from "@/lib/parsers";
import { rebuildNormalizedForFile } from "@/lib/domain/normalize";

interface FileToSeed {
  path: string;
  name: string;
  mime: string;
}

const FILES_TO_SEED: FileToSeed[] = [
  {
    path: "tests/fixtures/broker-a-cartera.csv",
    name: "broker-a-cartera.csv",
    mime: "text/csv",
  },
  {
    path: "tests/fixtures/banco-b-cartera.xlsx",
    name: "banco-b-cartera.xlsx",
    mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  },
  {
    path: "tests/fixtures/sociedad-c-cartera.pdf",
    name: "sociedad-c-cartera.pdf",
    mime: "application/pdf",
  },
];

async function seedFile(fileInfo: FileToSeed): Promise<void> {
  console.log(`\n📄 Processing: ${fileInfo.name}`);
  console.log("─".repeat(60));

  try {
    // 1. Read file
    const filePath = path.join(process.cwd(), fileInfo.path);
    if (!fs.existsSync(filePath)) {
      throw new Error(`File not found: ${filePath}`);
    }

    const buffer = fs.readFileSync(filePath);
    const arrayBuffer = buffer.buffer.slice(
      buffer.byteOffset,
      buffer.byteOffset + buffer.byteLength
    );

    console.log(`✓ File read: ${buffer.length} bytes`);

    // 2. Calculate hash
    const hash = hashBuffer(buffer);
    console.log(`✓ Hash calculated: ${hash.substring(0, 16)}...`);

    // 3. Check if file already exists
    const existingFile = await filesRepo.getByHash(hash);

    let fileRecord;

    if (existingFile) {
      console.log(`⚠ File already exists in DB (id: ${existingFile.id})`);
      fileRecord = existingFile;
    } else {
      // 4. Upload to storage
      const storageResult = await uploadFile(buffer, fileInfo.name, hash);

      if (!storageResult.success) {
        throw new Error(`Storage upload failed: ${storageResult.error}`);
      }

      console.log(`✓ Uploaded to storage: ${storageResult.storageKey}`);

      // 5. Save metadata to database
      fileRecord = await filesRepo.create({
        name: fileInfo.name,
        hash,
        mime: fileInfo.mime,
        size: buffer.length,
        storageKey: storageResult.storageKey,
        enabled: true,
      });

      console.log(`✓ File record created in DB (id: ${fileRecord.id})`);
    }

    // 6. Parse file
    console.log(`\n📊 Parsing file...`);
    const parseResult = await parseFile(
      arrayBuffer,
      fileInfo.mime,
      fileInfo.name
    );

    console.log(`✓ Parsed ${parseResult.rows.length} rows`);
    console.log(`  Columns detected: ${Object.keys(parseResult.rows[0] || {}).join(", ")}`);

    // 7. Save raw positions
    console.log(`\n💾 Saving raw positions...`);

    // Delete existing raw positions for this file
    await positionsRawRepo.deleteByFileId(fileRecord.id);

    // Save new raw positions
    const rawInserts = parseResult.rows.map((row, index) => ({
      fileId: fileRecord.id,
      rowIndex: index,
      jsonRaw: row,
    }));

    let savedCount = 0;
    for (const raw of rawInserts) {
      await positionsRawRepo.create(raw);
      savedCount++;
    }

    console.log(`✓ Saved ${savedCount} raw positions`);

    // 8. Normalize positions
    console.log(`\n🔄 Normalizing positions...`);
    const normalizeResult = await rebuildNormalizedForFile(fileRecord.id);

    if (normalizeResult.success) {
      console.log(`✓ Normalized ${normalizeResult.normalizedCount}/${normalizeResult.rawCount} positions`);
      console.log(`✓ Created/updated ${normalizeResult.instrumentsCreated} instruments`);

      if (normalizeResult.normalizedCount < normalizeResult.rawCount) {
        const errorCount = normalizeResult.rawCount - normalizeResult.normalizedCount;
        console.log(`⚠ ${errorCount} positions failed to normalize`);
      }
    } else {
      console.log(`✗ Normalization failed: ${normalizeResult.error}`);
    }

    console.log(`\n✅ ${fileInfo.name} processed successfully!`);
  } catch (error) {
    console.error(`\n❌ Error processing ${fileInfo.name}:`, error);
    throw error;
  }
}

async function main() {
  console.log("\n");
  console.log("═".repeat(60));
  console.log("  INTEGRAL - Seed Files");
  console.log("═".repeat(60));
  console.log(`\n📂 Processing ${FILES_TO_SEED.length} fixture files...\n`);

  let successCount = 0;
  let errorCount = 0;

  for (const fileInfo of FILES_TO_SEED) {
    try {
      await seedFile(fileInfo);
      successCount++;
    } catch (error) {
      errorCount++;
      console.error(`Failed to process ${fileInfo.name}`);
    }
  }

  console.log("\n");
  console.log("═".repeat(60));
  console.log("  Summary");
  console.log("═".repeat(60));
  console.log(`✅ Success: ${successCount}`);
  console.log(`❌ Errors: ${errorCount}`);
  console.log(`📊 Total: ${FILES_TO_SEED.length}`);
  console.log("\n");

  if (errorCount > 0) {
    process.exit(1);
  }
}

// Run the script
main().catch((error) => {
  console.error("\n❌ Fatal error:", error);
  process.exit(1);
});
