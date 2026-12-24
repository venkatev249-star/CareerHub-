import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import type { UserRole } from "@prisma/client";
import { prisma } from "./prisma";
import { normalizeUserRole } from "./constants";

export const SESSION_COOKIE_NAME = "careerhub_session";
const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 7; // 7 days

function getSecretKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET || "careerhub-dev-only-secret-change-in-production-32chars!";
  return new TextEncoder().encode(secret);
}

export interface SessionPayload {
  userId: string;
  email: string;
  role: UserRole;
  name: string;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function generateToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("hex");
}

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function getSessionCookieOptions(maxAge = SESSION_DURATION_SECONDS) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

export async function createSessionToken(payload: SessionPayload): Promise<string> {
  const role = normalizeUserRole(payload.role);
  if (!role) {
    throw new AuthError("Invalid user role.", 500);
  }
  return new SignJWT({
    userId: payload.userId,
    email: payload.email,
    role,
    name: payload.name,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION_SECONDS}s`)
    .sign(getSecretKey());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    const role = normalizeUserRole(payload.role);
    if (!payload.userId || !role || !payload.email) return null;
    return {
      userId: String(payload.userId),
      email: String(payload.email),
      role,
      name: String(payload.name || ""),
    };
  } catch {
    return null;
  }
}

export async function attachSessionCookie(
  res: NextResponse,
  payload: SessionPayload
): Promise<void> {
  const token = await createSessionToken(payload);
  res.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
}

export function clearSessionCookieOnResponse(res: NextResponse): void {
  res.cookies.set(SESSION_COOKIE_NAME, "", getSessionCookieOptions(0));
}

export async function setSessionCookie(payload: SessionPayload): Promise<void> {
  const token = await createSessionToken(payload);
  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, "", getSessionCookieOptions(0));
}

export async function getSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function getCurrentUser() {
  const session = await getSession();
  if (!session) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      avatarUrl: true,
      isActive: true,
      emailVerified: true,
      lastLoginAt: true,
      createdAt: true,
      candidateProfile: {
        select: { id: true, headline: true, location: true, isOpenToWork: true },
      },
      recruiterProfile: {
        select: {
          id: true,
          companyId: true,
          jobTitle: true,
          isVerified: true,
          company: { select: { id: true, name: true, slug: true, logoUrl: true } },
        },
      },
    },
  });

  if (!user || !user.isActive) return null;
  return user;
}

export class AuthError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.status = status;
  }
}

export async function requireAuth() {
  const user = await getCurrentUser();
  if (!user) {
    throw new AuthError("Authentication required. Please sign in.", 401);
  }
  return user;
}

export async function requireRole(allowedRoles: UserRole[]) {
  const user = await requireAuth();
  if (!allowedRoles.includes(user.role)) {
    throw new AuthError("You do not have permission to perform this action.", 403);
  }
  return user;
}
