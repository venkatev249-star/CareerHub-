import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, requireAuth, verifyPassword } from "@/lib/auth";
import { changePasswordSchema } from "@/lib/validators";
import { handleApiError } from "@/lib/api";

export async function POST(req: Request) {
  try {
    const sessionUser = await requireAuth();
    const body = await req.json();
    const data = changePasswordSchema.parse(body);

    const user = await prisma.user.findUnique({
      where: { id: sessionUser.id },
      select: { passwordHash: true },
    });
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const valid = await verifyPassword(data.currentPassword, user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: "Current password is incorrect." }, { status: 400 });
    }

    const passwordHash = await hashPassword(data.newPassword);
    await prisma.user.update({
      where: { id: sessionUser.id },
      data: { passwordHash },
    });

    return NextResponse.json({ message: "Password changed successfully." });
  } catch (error) {
    return handleApiError(error);
  }
}
