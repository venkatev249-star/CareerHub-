import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { attachSessionCookie, verifyPassword } from "@/lib/auth";
import { getDashboardPath, normalizeUserRole } from "@/lib/constants";
import { loginSchema } from "@/lib/validators";
import { handleApiError } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const data = loginSchema.parse(body);

    const user = await prisma.user.findUnique({
      where: { email: data.email },
      select: {
        id: true,
        name: true,
        email: true,
        passwordHash: true,
        role: true,
        avatarUrl: true,
        isActive: true,
      },
    });

    if (!user) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    if (!user.isActive) {
      return NextResponse.json(
        { error: "Your account has been deactivated. Please contact support." },
        { status: 403 }
      );
    }

    const valid = await verifyPassword(data.password, user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const role = normalizeUserRole(user.role);
    if (!role) {
      return NextResponse.json(
        { error: "Your account role is misconfigured. Please contact support." },
        { status: 500 }
      );
    }

    if (data.expectedRole && role !== data.expectedRole) {
      return NextResponse.json(
        { error: `This login portal is for ${data.expectedRole.toLowerCase()} accounts only.` },
        { status: 403 }
      );
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const redirectTo = getDashboardPath(role);
    const response = NextResponse.json(
      {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role,
          avatarUrl: user.avatarUrl,
        },
        redirectTo,
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );

    await attachSessionCookie(response, {
      userId: user.id,
      email: user.email,
      role,
      name: user.name,
    });

    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
