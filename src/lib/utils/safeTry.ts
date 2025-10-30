/**
 * Result type for safeTry with 'ok' flag
 */
export type SafeResult<T> =
  | { ok: true; data: T; error: null }
  | { ok: false; data: null; error: Error };

/**
 * Compatibility type alias (legacy)
 */
export type SafeTryResult<T> = SafeResult<T>;

/**
 * Safely execute a promise and return a result object
 * instead of throwing errors
 *
 * @param promise - Promise to execute
 * @returns Result object with ok flag, data, and error
 *
 * @example
 * ```typescript
 * const result = await safeTry(fetchData());
 * if (result.ok) {
 *   console.log(result.data);
 * } else {
 *   console.error(result.error.message);
 * }
 * ```
 */
export async function safeTry<T>(
  promise: Promise<T>
): Promise<SafeResult<T>> {
  try {
    const data = await promise;
    return {
      ok: true,
      data,
      error: null,
    };
  } catch (err) {
    const error = err instanceof Error ? err : new Error(String(err));
    return {
      ok: false,
      data: null,
      error,
    };
  }
}

/**
 * Synchronous version of safeTry for non-promise operations
 *
 * @param fn - Function to execute
 * @returns Result object with ok flag, data, and error
 *
 * @example
 * ```typescript
 * const result = safeTrySync(() => JSON.parse(jsonString));
 * if (result.ok) {
 *   console.log(result.data);
 * } else {
 *   console.error(result.error.message);
 * }
 * ```
 */
export function safeTrySync<T>(fn: () => T): SafeResult<T> {
  try {
    const data = fn();
    return {
      ok: true,
      data,
      error: null,
    };
  } catch (err) {
    const error = err instanceof Error ? err : new Error(String(err));
    return {
      ok: false,
      data: null,
      error,
    };
  }
}

/**
 * Execute multiple promises and return results for all
 * Even if some fail, all results are returned
 *
 * @param promises - Array of promises to execute
 * @returns Array of result objects
 *
 * @example
 * ```typescript
 * const results = await safeTryAll([
 *   fetchUser(),
 *   fetchPosts(),
 *   fetchComments(),
 * ]);
 *
 * results.forEach((result, index) => {
 *   if (result.ok) {
 *     console.log(`Success ${index}:`, result.data);
 *   } else {
 *     console.error(`Error ${index}:`, result.error.message);
 *   }
 * });
 * ```
 */
export async function safeTryAll<T>(
  promises: Promise<T>[]
): Promise<SafeResult<T>[]> {
  return Promise.all(promises.map((p) => safeTry(p)));
}

/**
 * Execute a promise with a default value fallback
 * If the promise fails, return the default value
 *
 * @param promise - Promise to execute
 * @param defaultValue - Default value to return on error
 * @returns Data from promise or default value
 *
 * @example
 * ```typescript
 * const data = await safeTryWithDefault(fetchData(), []);
 * // data will be fetched data or [] if fetch fails
 * ```
 */
export async function safeTryWithDefault<T>(
  promise: Promise<T>,
  defaultValue: T
): Promise<T> {
  const result = await safeTry(promise);
  return result.ok ? result.data : defaultValue;
}

/**
 * Execute a promise with a retry mechanism
 *
 * @param fn - Function that returns a promise
 * @param options - Retry options
 * @returns Result object
 *
 * @example
 * ```typescript
 * const result = await safeTryWithRetry(
 *   () => fetch('/api/data'),
 *   { retries: 3, delay: 1000 }
 * );
 * ```
 */
export async function safeTryWithRetry<T>(
  fn: () => Promise<T>,
  options: {
    retries?: number;
    delay?: number;
    onRetry?: (attempt: number, error: Error) => void;
  } = {}
): Promise<SafeResult<T>> {
  const { retries = 3, delay = 1000, onRetry } = options;

  for (let attempt = 1; attempt <= retries; attempt++) {
    const result = await safeTry(fn());

    if (result.ok) {
      return result;
    }

    if (attempt < retries) {
      if (onRetry) {
        onRetry(attempt, result.error);
      }
      // Wait before retry
      await new Promise((resolve) => setTimeout(resolve, delay));
    } else {
      // Last attempt failed
      return result;
    }
  }

  // Should never reach here, but TypeScript needs it
  return {
    ok: false,
    data: null,
    error: new Error("Max retries exceeded"),
  };
}
