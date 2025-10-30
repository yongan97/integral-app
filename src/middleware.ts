import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Rate limiting store
 * En producción, usar Redis o similar para compartir entre instancias
 */
const rateLimitStore = new Map<
  string,
  { count: number; resetTime: number }
>();

/**
 * Rate limiting configuration
 */
const RATE_LIMIT = {
  maxRequests: 60, // Máximo de requests
  windowMs: 5 * 60 * 1000, // Ventana de 5 minutos
};

/**
 * Obtiene la IP del cliente
 */
function getClientIp(request: NextRequest): string {
  // Try different headers for IP (proxies, load balancers, etc.)
  const forwarded = request.headers.get("x-forwarded-for");
  const realIp = request.headers.get("x-real-ip");
  const cfConnectingIp = request.headers.get("cf-connecting-ip");

  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }

  if (realIp) {
    return realIp;
  }

  if (cfConnectingIp) {
    return cfConnectingIp;
  }

  // Fallback to a default
  return "unknown";
}

/**
 * Rate limiting middleware
 */
function rateLimit(request: NextRequest): NextResponse | null {
  const ip = getClientIp(request);
  const now = Date.now();

  // Get or create rate limit entry
  let entry = rateLimitStore.get(ip);

  if (!entry || now > entry.resetTime) {
    // Create new entry or reset expired one
    entry = {
      count: 1,
      resetTime: now + RATE_LIMIT.windowMs,
    };
    rateLimitStore.set(ip, entry);
    return null; // Allow request
  }

  // Increment count
  entry.count++;

  // Check if over limit
  if (entry.count > RATE_LIMIT.maxRequests) {
    const resetInSeconds = Math.ceil((entry.resetTime - now) / 1000);

    return NextResponse.json(
      {
        error: "Too many requests",
        message: `Rate limit exceeded. Try again in ${resetInSeconds} seconds.`,
        retryAfter: resetInSeconds,
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(resetInSeconds),
          "X-RateLimit-Limit": String(RATE_LIMIT.maxRequests),
          "X-RateLimit-Remaining": "0",
          "X-RateLimit-Reset": String(Math.floor(entry.resetTime / 1000)),
        },
      }
    );
  }

  // Allow request and set rate limit headers
  return null;
}

/**
 * Cleanup expired entries (run periodically)
 */
function cleanupRateLimitStore() {
  const now = Date.now();
  for (const [ip, entry] of rateLimitStore.entries()) {
    if (now > entry.resetTime) {
      rateLimitStore.delete(ip);
    }
  }
}

// Cleanup every 10 minutes
setInterval(cleanupRateLimitStore, 10 * 60 * 1000);

/**
 * Middleware principal
 */
export function middleware(request: NextRequest) {
  // Skip rate limiting for static files and internal routes
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/static") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  // Apply rate limiting to API routes
  if (pathname.startsWith("/api")) {
    const rateLimitResponse = rateLimit(request);
    if (rateLimitResponse) {
      return rateLimitResponse;
    }
  }

  // Log request (can be extended with logger utility)
  console.log(`[${new Date().toISOString()}] ${request.method} ${pathname}`);

  return NextResponse.next();
}

/**
 * Configuración del matcher
 * Solo aplicar middleware a rutas específicas
 */
export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public files (public folder)
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
