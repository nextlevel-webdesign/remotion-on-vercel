import { NextRequest, NextResponse } from "next/server";
import {
  isProtectionEnabled,
  PROTECTION_COOKIE_NAME,
  verifyProtectionToken,
} from "./lib/protection";

const PUBLIC_FILE = /\.(.*)$/;

const isPublicPath = (pathname: string) => {
  return (
    pathname.startsWith("/_next") ||
    pathname === "/favicon.ico" ||
    pathname === "/robots.txt" ||
    pathname === "/sitemap.xml" ||
    PUBLIC_FILE.test(pathname)
  );
};

const isProtectionPath = (pathname: string) => {
  return pathname === "/protected" || pathname.startsWith("/api/protected");
};

export async function proxy(req: NextRequest) {
  if (!isProtectionEnabled() || isPublicPath(req.nextUrl.pathname)) {
    return NextResponse.next();
  }

  const token = req.cookies.get(PROTECTION_COOKIE_NAME)?.value;
  const isAllowed = await verifyProtectionToken(token);

  if (isProtectionPath(req.nextUrl.pathname)) {
    if (!isAllowed) {
      return NextResponse.next();
    }

    const redirectUrl = req.nextUrl.clone();
    redirectUrl.pathname = req.nextUrl.searchParams.get("from") || "/";
    redirectUrl.search = "";

    return NextResponse.redirect(redirectUrl);
  }

  if (isAllowed) {
    return NextResponse.next();
  }

  if (req.nextUrl.pathname.startsWith("/api")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const redirectUrl = req.nextUrl.clone();
  redirectUrl.pathname = "/protected";
  redirectUrl.searchParams.set(
    "from",
    `${req.nextUrl.pathname}${req.nextUrl.search}`,
  );

  return NextResponse.redirect(redirectUrl);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
