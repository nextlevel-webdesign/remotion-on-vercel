import { NextResponse } from "next/server";
import {
  createProtectionToken,
  isProtectionEnabled,
  PROTECTION_COOKIE_NAME,
  verifyProtectionCode,
} from "../../../lib/protection";

const sanitizeRedirectTarget = (target: FormDataEntryValue | null) => {
  if (typeof target !== "string") {
    return "/";
  }

  if (!target.startsWith("/") || target.startsWith("//")) {
    return "/";
  }

  return target;
};

const redirectToProtected = (req: Request, from: string) => {
  const url = new URL("/protected", req.url);
  url.searchParams.set("error", "1");
  url.searchParams.set("from", from);

  return NextResponse.redirect(url, 303);
};

export async function POST(req: Request) {
  if (!isProtectionEnabled()) {
    return NextResponse.redirect(new URL("/", req.url), 303);
  }

  const formData = await req.formData();
  const code = formData.get("code");
  const from = sanitizeRedirectTarget(formData.get("from"));

  if (typeof code !== "string" || !(await verifyProtectionCode(code))) {
    return redirectToProtected(req, from);
  }

  const token = await createProtectionToken();

  if (!token) {
    return redirectToProtected(req, from);
  }

  const response = NextResponse.redirect(new URL(from, req.url), 303);
  response.cookies.set(PROTECTION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });

  return response;
}
