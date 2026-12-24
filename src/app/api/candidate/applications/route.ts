import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { handleApiError } from "@/lib/api";

export async function GET(req: Request) {
  try {
    const user = await requireRole(["CANDIDATE"]);
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status")?.trim() || "";

    const applications = await prisma.application.findMany({
      where: {
        candidateId: user.id,
        ...(status ? { status: status as never } : {}),
      },
      orderBy: { appliedAt: "desc" },
      include: {
        job: {
          include: {
            company: { select: { id: true, name: true, slug: true, logoUrl: true, location: true, isVerified: true } },
            category: { select: { id: true, name: true } },
          },
        },
        resume: { select: { id: true, title: true, fileName: true, fileUrl: true } },
      },
    });

    return NextResponse.json({ applications });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(req: Request) {
  try {
    const user = await requireRole(["CANDIDATE"]);
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Application ID required." }, { status: 400 });

    const existing = await prisma.application.findFirst({ where: { id, candidateId: user.id } });
    if (!existing) return NextResponse.json({ error: "Application not found." }, { status: 404 });
    if (!["APPLIED", "UNDER_REVIEW"].includes(existing.status)) {
      return NextResponse.json(
        { error: "You can only withdraw applications that are still in Applied or Under Review stage." },
        { status: 400 }
      );
    }

    await prisma.application.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
