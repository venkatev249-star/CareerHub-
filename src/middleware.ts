import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

const SESSION_COOKIE_NAME = "careerhub_session";

function getSecretKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET || "careerhub-dev-only-secret-change-in-production-32chars!";
  return new TextEncoder().encode(secret);
}

async function getRoleFromRequest(req: NextRequest): Promise<string | null> {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    return payload.role ? String(payload.role) : null;
  } catch {
    return null;
  }
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname === "/admin/login") {
    return NextResponse.next();
  }

  const protectedRules: Array<{ prefix: string; role: string; loginPath: string }> = [
    { prefix: "/candidate", role: "CANDIDATE", loginPath: "/login" },
    { prefix: "/recruiter", role: "RECRUITER", loginPath: "/login" },
    { prefix: "/admin", role: "ADMIN", loginPath: "/admin/login" },
  ];

  const matched = protectedRules.find((r) => pathname === r.prefix || pathname.startsWith(`${r.prefix}/`));
  if (!matched) {
    return NextResponse.next();
  }

  const role = await getRoleFromRequest(req);
  if (!role) {
    const url = new URL(matched.loginPath, req.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  if (role !== matched.role) {
    const fallback = role === "ADMIN" ? "/admin" : role === "RECRUITER" ? "/recruiter" : "/candidate";
    return NextResponse.redirect(new URL(fallback, req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/candidate/:path*", "/recruiter/:path*", "/admin/:path*"],
};
