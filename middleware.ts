import { auth } from "@/lib/auth";

export default auth((req) => {
  if (!req.auth) {
    const newUrl = new URL("/", req.nextUrl.origin);
    return Response.redirect(newUrl);
  }
});

export const config = {
  matcher: ["/portfolio/:path*", "/historico/:path*", "/ingesta/:path*", "/settings/:path*"],
};
