import { NextResponse, type NextRequest } from "next/server";

// Guards the merchant and admin areas. The cookie is only checked for presence here;
// pages verify the session against the database before showing anything.
export function proxy(request: NextRequest) {
  if (!process.env.DATABASE_URL) return NextResponse.next(); // demo mode
  const path = request.nextUrl.pathname;
  const signedIn = request.cookies.has("qrpay_session");
  if (!signedIn && (path.startsWith("/dashboard") || path.startsWith("/onboarding") || path.startsWith("/admin"))) {
    const to = request.nextUrl.clone();
    to.pathname = "/login";
    to.search = "";
    to.searchParams.set("next", path);
    return NextResponse.redirect(to);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/onboarding", "/admin/:path*"],
};
