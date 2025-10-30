/**
 * Sentry integration with guard for SENTRY_DSN
 * Only initialize if DSN is provided
 */

/**
 * Check if Sentry is configured
 */
export function isSentryEnabled(): boolean {
  return !!process.env.NEXT_PUBLIC_SENTRY_DSN || !!process.env.SENTRY_DSN;
}

/**
 * Initialize Sentry (placeholder for actual integration)
 *
 * To use Sentry:
 * 1. Install: npm install @sentry/nextjs
 * 2. Set SENTRY_DSN in .env.local
 * 3. Uncomment the initialization code below
 */
export function initSentry() {
  if (!isSentryEnabled()) {
    console.log("[Sentry] Not configured. Set SENTRY_DSN to enable error tracking.");
    return;
  }

  console.log("[Sentry] Configured and ready");

  /**
   * Uncomment this when @sentry/nextjs is installed:
   *
   * import * as Sentry from "@sentry/nextjs";
   *
   * Sentry.init({
   *   dsn: process.env.NEXT_PUBLIC_SENTRY_DSN || process.env.SENTRY_DSN,
   *   environment: process.env.NODE_ENV,
   *   tracesSampleRate: process.env.NODE_ENV === "production" ? 0.1 : 1.0,
   *   debug: process.env.NODE_ENV === "development",
   *   beforeSend(event) {
   *     // Filter out sensitive data
   *     if (event.request) {
   *       delete event.request.cookies;
   *     }
   *     return event;
   *   },
   * });
   */
}

/**
 * Capture exception (placeholder)
 */
export function captureException(error: Error, context?: Record<string, unknown>) {
  if (!isSentryEnabled()) {
    // Fallback to console.error
    console.error("[Error]", error.message, context);
    return;
  }

  /**
   * Uncomment when @sentry/nextjs is installed:
   *
   * import * as Sentry from "@sentry/nextjs";
   *
   * Sentry.captureException(error, {
   *   extra: context,
   * });
   */

  console.error("[Sentry] Exception:", error.message, context);
}

/**
 * Capture message (placeholder)
 */
export function captureMessage(message: string, level: "info" | "warning" | "error" = "info") {
  if (!isSentryEnabled()) {
    console.log(`[${level.toUpperCase()}]`, message);
    return;
  }

  /**
   * Uncomment when @sentry/nextjs is installed:
   *
   * import * as Sentry from "@sentry/nextjs";
   *
   * Sentry.captureMessage(message, level);
   */

  console.log("[Sentry] Message:", message, `(${level})`);
}

/**
 * Set user context (placeholder)
 */
export function setUser(user: { id: string; email?: string; username?: string }) {
  if (!isSentryEnabled()) {
    return;
  }

  /**
   * Uncomment when @sentry/nextjs is installed:
   *
   * import * as Sentry from "@sentry/nextjs";
   *
   * Sentry.setUser(user);
   */

  console.log("[Sentry] User set:", user.id);
}

/**
 * Clear user context (placeholder)
 */
export function clearUser() {
  if (!isSentryEnabled()) {
    return;
  }

  /**
   * Uncomment when @sentry/nextjs is installed:
   *
   * import * as Sentry from "@sentry/nextjs";
   *
   * Sentry.setUser(null);
   */

  console.log("[Sentry] User cleared");
}

/**
 * Add breadcrumb (placeholder)
 */
export function addBreadcrumb(
  category: string,
  message: string,
  level: "debug" | "info" | "warning" | "error" = "info",
  data?: Record<string, unknown>
) {
  if (!isSentryEnabled()) {
    return;
  }

  /**
   * Uncomment when @sentry/nextjs is installed:
   *
   * import * as Sentry from "@sentry/nextjs";
   *
   * Sentry.addBreadcrumb({
   *   category,
   *   message,
   *   level,
   *   data,
   * });
   */

  console.log("[Sentry] Breadcrumb:", category, message, data);
}

// Initialize on module load
initSentry();
