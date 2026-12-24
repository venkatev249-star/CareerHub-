import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

const SESSION_COOKIE_NAME = "careerhub_session";

type AppRole = "CANDIDATE" | "RECRUITER" | "ADMIN";

const ROLE_HOME: Record<AppRole, string> = {
  CANDIDATE: "/candidate",
  RECRUITER: "/recruiter",
  ADMIN: "/admin",
};

function getSecretKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET || "careerhub-dev-only-secret-change-in-production-32chars!";
  return new TextEncoder().encode(secret);
}

function normalizeRole(role: unknown): AppRole | null {
  if (typeof role !== "string") return null;
  const upper = role.trim().toUpperCase();
  if (upper === "CANDIDATE" || upper === "RECRUITER" || upper === "ADMIN") {
    return upper;
  }
  return null;
}

async function getRoleFromRequest(req: NextRequest): Promise<AppRole | null> {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    return normalizeRole(payload.role);
  } catch {
    return null;
  }
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname === "/admin/login") {
    return NextResponse.next();
  }

  const protectedRules: Array<{ prefix: string; role: AppRole; loginPath: string }> = [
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
    return NextResponse.redirect(new URL(ROLE_HOME[role], req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/candidate/:path*", "/recruiter/:path*", "/admin/:path*"],
};
