import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { files, positionsRaw } from "../src/db/schema";
import { eq, desc } from "drizzle-orm";

async function checkCategories() {
  const client = postgres(process.env.DATABASE_URL!);
  const db = drizzle(client);

  // Get the most recent file
  const latestFiles = await db
    .select()
    .from(files)
    .orderBy(desc(files.uploadedAt))
    .limit(1);

  if (latestFiles.length === 0) {
    console.log("No files found");
    await client.end();
    return;
  }

  const file = latestFiles[0];
  console.log(`\nFile: ${file.name}`);
  console.log(`File ID: ${file.id}`);
  console.log(`Uploaded: ${file.uploadedAt}\n`);
  console.log("=".repeat(60));

  // Get raw positions for this file
  const rawPositions = await db
    .select()
    .from(positionsRaw)
    .where(eq(positionsRaw.fileId, file.id));

  console.log(`\nFound ${rawPositions.length} positions:\n`);

  rawPositions.forEach((pos, index) => {
    const ticker = pos.jsonRaw?.ticker || pos.jsonRaw?.symbol || "N/A";
    const category = pos.jsonRaw?.categoria || pos.jsonRaw?.category || "N/A";
    const description = pos.jsonRaw?.descripcion || pos.jsonRaw?.description || "";

    console.log(`${index + 1}. ${ticker}`);
    console.log(`   Category: ${category}`);
    if (description) {
      console.log(`   Description: ${description}`);
    }
    console.log("");
  });

  await client.end();
}

checkCategories().catch(console.error);
