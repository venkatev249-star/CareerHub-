import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { handleApiError } from "@/lib/api";

export async function GET() {
  try {
    await requireRole(["ADMIN"]);
    const applications = await prisma.application.findMany({
      orderBy: { appliedAt: "desc" },
      include: {
        job: { select: { id: true, title: true, company: { select: { name: true } } } },
        candidate: { select: { id: true, name: true, email: true } },
      },
    });
    return NextResponse.json({ applications });
  } catch (error) {
    return handleApiError(error);
  }
}
