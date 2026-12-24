import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { handleApiError } from "@/lib/api";

export async function GET() {
  try {
    await requireRole(["ADMIN"]);
    const companies = await prisma.company.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        owner: { select: { name: true, email: true } },
        _count: { select: { jobs: true, recruiters: true } },
      },
    });
    return NextResponse.json({ companies });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: Request) {
  try {
    const admin = await requireRole(["ADMIN"]);
    const { id, isVerified, isFeatured } = await req.json();
    if (!id) return NextResponse.json({ error: "Company ID required." }, { status: 400 });

    const company = await prisma.company.update({
      where: { id: String(id) },
      data: {
        ...(typeof isVerified === "boolean" ? { isVerified } : {}),
        ...(typeof isFeatured === "boolean" ? { isFeatured } : {}),
      },
    });

    await logActivity({
      actorId: admin.id,
      action: "COMPANY_UPDATED",
      entityType: "Company",
      entityId: company.id,
      details: `Updated company "${company.name}" (verified=${company.isVerified}, featured=${company.isFeatured}).`,
    });
    return NextResponse.json({ company });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(req: Request) {
  try {
    const admin = await requireRole(["ADMIN"]);
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Company ID required." }, { status: 400 });

    const deleted = await prisma.company.delete({ where: { id } });
    await logActivity({
      actorId: admin.id,
      action: "COMPANY_DELETED",
      entityType: "Company",
      entityId: id,
      details: `Deleted company "${deleted.name}".`,
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
