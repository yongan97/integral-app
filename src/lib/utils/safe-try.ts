import type { SafeTryResult } from "@/lib/types";

/**
 * Wrapper para operaciones async con manejo de errores seguro
 */
export async function safeTry<T>(
  fn: () => Promise<T>
): Promise<SafeTryResult<T>> {
  try {
    const data = await fn();
    return { success: true, data, error: null };
  } catch (error) {
    return {
      success: false,
      data: null,
      error: error instanceof Error ? error : new Error(String(error)),
    };
  }
}

/**
 * Wrapper para operaciones sync con manejo de errores seguro
 */
export function safeTrySync<T>(fn: () => T): SafeTryResult<T> {
  try {
    const data = fn();
    return { success: true, data, error: null };
  } catch (error) {
    return {
      success: false,
      data: null,
      error: error instanceof Error ? error : new Error(String(error)),
    };
  }
}
