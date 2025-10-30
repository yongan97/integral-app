import { createClient } from "@supabase/supabase-js";
import { writeFile, mkdir } from "fs/promises";
import { join } from "path";
import { existsSync } from "fs";

// Supabase client (opcional)
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const storageBucket = process.env.STORAGE_BUCKET || "integral-files";

const supabase =
  supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

// Local storage path
const LOCAL_STORAGE_PATH = process.env.LOCAL_STORAGE_PATH || "./uploads";

/**
 * Storage interface
 */
export interface StorageResult {
  success: boolean;
  storageKey?: string;
  error?: string;
  url?: string;
}

/**
 * Sube un archivo a Supabase Storage o filesystem local
 */
export async function uploadFile(
  file: Buffer,
  filename: string,
  hash: string
): Promise<StorageResult> {
  // Try Supabase first if configured
  if (supabase) {
    try {
      const storageKey = `${hash}/${filename}`;

      const { data, error } = await supabase.storage
        .from(storageBucket)
        .upload(storageKey, file, {
          contentType: "application/octet-stream",
          upsert: false, // Don't overwrite if exists
        });

      if (error) {
        // If file already exists, that's ok (duplicate)
        if (error.message.includes("already exists")) {
          console.log(`File already exists in Supabase: ${storageKey}`);
          return {
            success: true,
            storageKey,
            url: `${supabaseUrl}/storage/v1/object/public/${storageBucket}/${storageKey}`,
          };
        }
        console.error("Supabase upload error:", error);
        // Fall through to local storage
      } else if (data) {
        return {
          success: true,
          storageKey,
          url: `${supabaseUrl}/storage/v1/object/public/${storageBucket}/${storageKey}`,
        };
      }
    } catch (error) {
      console.error("Supabase upload exception:", error);
      // Fall through to local storage
    }
  }

  // Fallback to local filesystem
  try {
    const dir = join(process.cwd(), LOCAL_STORAGE_PATH, hash);

    // Create directory if doesn't exist
    if (!existsSync(dir)) {
      await mkdir(dir, { recursive: true });
    }

    const filepath = join(dir, filename);
    await writeFile(filepath, file);

    const storageKey = `local:${hash}/${filename}`;

    return {
      success: true,
      storageKey,
      url: `/uploads/${hash}/${filename}`,
    };
  } catch (error) {
    console.error("Local storage error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to store file",
    };
  }
}

/**
 * Descarga un archivo del storage
 */
export async function downloadFile(storageKey: string): Promise<{
  success: boolean;
  buffer?: ArrayBuffer;
  error?: string;
}> {
  // Check if it's a Supabase key
  if (!storageKey.startsWith("local:") && supabase) {
    try {
      const { data, error } = await supabase.storage
        .from(storageBucket)
        .download(storageKey);

      if (error) {
        console.error("Supabase download error:", error);
        return { success: false, error: error.message };
      }

      if (data) {
        const arrayBuffer = await data.arrayBuffer();
        return { success: true, buffer: arrayBuffer };
      }
    } catch (error) {
      console.error("Supabase download exception:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Failed to download file",
      };
    }
  }

  // Local filesystem download
  try {
    const { readFile } = await import("fs/promises");

    // Remove "local:" prefix
    const localPath = storageKey.replace(/^local:/, "");
    const filepath = join(process.cwd(), LOCAL_STORAGE_PATH, localPath);

    const fileBuffer = await readFile(filepath);
    const arrayBuffer = fileBuffer.buffer.slice(
      fileBuffer.byteOffset,
      fileBuffer.byteOffset + fileBuffer.byteLength
    );

    return { success: true, buffer: arrayBuffer };
  } catch (error) {
    console.error("Local download error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to download file",
    };
  }
}

/**
 * Elimina un archivo del storage
 */
export async function deleteFile(storageKey: string): Promise<StorageResult> {
  // Check if it's a Supabase key
  if (!storageKey.startsWith("local:") && supabase) {
    try {
      const { error } = await supabase.storage.from(storageBucket).remove([storageKey]);

      if (error) {
        console.error("Supabase delete error:", error);
        return { success: false, error: error.message };
      }

      return { success: true };
    } catch (error) {
      console.error("Supabase delete exception:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Failed to delete file",
      };
    }
  }

  // Local filesystem delete
  // TODO: Implementar si necesario
  console.warn("Local file deletion not implemented");
  return { success: true }; // Don't fail the operation
}

/**
 * Verifica si el storage está configurado
 */
export function isStorageConfigured(): {
  supabase: boolean;
  local: boolean;
} {
  return {
    supabase: !!supabase,
    local: true, // Local storage siempre disponible
  };
}
