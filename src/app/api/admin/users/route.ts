import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { handleApiError } from "@/lib/api";

export async function GET(req: Request) {
  try {
    await requireRole(["ADMIN"]);
    const { searchParams } = new URL(req.url);
    const role = searchParams.get("role")?.trim() || "";
    const q = searchParams.get("q")?.trim() || "";

    const users = await prisma.user.findMany({
      where: {
        ...(role ? { role: role as never } : {}),
        ...(q
          ? {
              OR: [
                { name: { contains: q, mode: "insensitive" } },
                { email: { contains: q, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        avatarUrl: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true,
        _count: { select: { applications: true, postedJobs: true } },
        recruiterProfile: { select: { company: { select: { name: true } } } },
        candidateProfile: { select: { location: true, headline: true } },
      },
    });
    return NextResponse.json({ users });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: Request) {
  try {
    const admin = await requireRole(["ADMIN"]);
    const { id, isActive } = await req.json();
    if (!id || typeof isActive !== "boolean") {
      return NextResponse.json({ error: "User ID and isActive boolean required." }, { status: 400 });
    }
    if (id === admin.id && !isActive) {
      return NextResponse.json({ error: "You cannot deactivate your own admin account." }, { status: 400 });
    }

    const updated = await prisma.user.update({
      where: { id: String(id) },
      data: { isActive },
      select: { id: true, name: true, email: true, role: true, isActive: true },
    });

    await logActivity({
      actorId: admin.id,
      action: isActive ? "USER_ACTIVATED" : "USER_DEACTIVATED",
      entityType: "User",
      entityId: updated.id,
      details: `${isActive ? "Activated" : "Deactivated"} ${updated.email}.`,
    });

    return NextResponse.json({ user: updated });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(req: Request) {
  try {
    const admin = await requireRole(["ADMIN"]);
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "User ID required." }, { status: 400 });
    if (id === admin.id) return NextResponse.json({ error: "Cannot delete your own admin account." }, { status: 400 });

    const deleted = await prisma.user.delete({ where: { id } });
    await logActivity({
      actorId: admin.id,
      action: "USER_DELETED",
      entityType: "User",
      entityId: id,
      details: `Deleted user ${deleted.email}.`,
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
