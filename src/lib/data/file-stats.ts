import { db } from "@/db";
import { positionsRaw, positionsNormalized, files } from "@/db/schema";
import { eq, and, sql, isNull } from "drizzle-orm";

/**
 * File statistics including error counts
 */
export interface FileStats {
  fileId: number;
  totalRaw: number;
  totalNormalized: number;
  parsingErrors: number; // Raw positions that failed to normalize
  hasErrors: boolean;
  errorRate: number; // Percentage of rows that failed
}

/**
 * Get statistics for a single file
 */
export async function getFileStats(fileId: number): Promise<FileStats> {
  // Count raw positions
  const rawResult = await db
    .select({ count: sql<number>`COUNT(*)::int` })
    .from(positionsRaw)
    .where(eq(positionsRaw.fileId, fileId));

  const totalRaw = rawResult[0]?.count || 0;

  // Count normalized positions
  const normalizedResult = await db
    .select({ count: sql<number>`COUNT(*)::int` })
    .from(positionsNormalized)
    .where(eq(positionsNormalized.fileId, fileId));

  const totalNormalized = normalizedResult[0]?.count || 0;

  // Calculate parsing errors (raw - normalized)
  const parsingErrors = totalRaw - totalNormalized;
  const hasErrors = parsingErrors > 0;
  const errorRate = totalRaw > 0 ? (parsingErrors / totalRaw) * 100 : 0;

  return {
    fileId,
    totalRaw,
    totalNormalized,
    parsingErrors,
    hasErrors,
    errorRate,
  };
}

/**
 * Get statistics for multiple files
 */
export async function getMultipleFileStats(fileIds: number[]): Promise<Map<number, FileStats>> {
  if (fileIds.length === 0) {
    return new Map();
  }

  const statsMap = new Map<number, FileStats>();

  // Get stats for all files in parallel
  const results = await Promise.all(fileIds.map((id) => getFileStats(id)));

  results.forEach((stats) => {
    statsMap.set(stats.fileId, stats);
  });

  return statsMap;
}

/**
 * Get statistics for all files
 */
export async function getAllFileStats(): Promise<FileStats[]> {
  // Get all file IDs
  const allFiles = await db.select({ id: files.id }).from(files);

  const fileIds = allFiles.map((f) => f.id);

  if (fileIds.length === 0) {
    return [];
  }

  // Get stats for all files
  const statsMap = await getMultipleFileStats(fileIds);

  return Array.from(statsMap.values());
}

/**
 * Check if a file has any parsing/normalization errors
 */
export async function fileHasErrors(fileId: number): Promise<boolean> {
  const stats = await getFileStats(fileId);
  return stats.hasErrors;
}
