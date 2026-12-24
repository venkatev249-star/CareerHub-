import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { createNotification, logActivity } from "@/lib/activity";
import { handleApiError } from "@/lib/api";

export async function GET(req: Request) {
  try {
    await requireRole(["ADMIN"]);
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status")?.trim() || "";
    const q = searchParams.get("q")?.trim() || "";

    const jobs = await prisma.job.findMany({
      where: {
        ...(status ? { status: status as never } : {}),
        ...(q
          ? {
              OR: [
                { title: { contains: q, mode: "insensitive" } },
                { company: { name: { contains: q, mode: "insensitive" } } },
              ],
            }
          : {}),
      },
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      include: {
        company: { select: { id: true, name: true, slug: true, isVerified: true } },
        category: { select: { id: true, name: true } },
        recruiter: { select: { id: true, name: true, email: true } },
        _count: { select: { applications: true } },
      },
    });
    return NextResponse.json({ jobs });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: Request) {
  try {
    const admin = await requireRole(["ADMIN"]);
    const { id, status, isFeatured, rejectionReason } = await req.json();
    if (!id) return NextResponse.json({ error: "Job ID required." }, { status: 400 });

    const existing = await prisma.job.findUnique({ where: { id: String(id) } });
    if (!existing) return NextResponse.json({ error: "Job not found." }, { status: 404 });

    const updated = await prisma.job.update({
      where: { id: existing.id },
      data: {
        ...(status ? { status } : {}),
        ...(typeof isFeatured === "boolean" ? { isFeatured } : {}),
        ...(rejectionReason !== undefined ? { rejectionReason: rejectionReason || null } : {}),
      },
    });

    if (status === "APPROVED" && existing.status !== "APPROVED") {
      await createNotification({
        userId: existing.recruiterId,
        title: "Job Posting Approved",
        message: `Your job listing "${existing.title}" has been approved and is now live on CareerHub.`,
        type: "JOB_APPROVED",
        link: `/jobs/${existing.slug}`,
      });
    } else if (status === "REJECTED" && existing.status !== "REJECTED") {
      await createNotification({
        userId: existing.recruiterId,
        title: "Job Posting Rejected",
        message: `Your job listing "${existing.title}" was not approved.${rejectionReason ? ` Reason: ${rejectionReason}` : ""}`,
        type: "JOB_REJECTED",
        link: "/recruiter/jobs",
      });
    }

    await logActivity({
      actorId: admin.id,
      action: status ? `JOB_${status}` : "JOB_UPDATED_BY_ADMIN",
      entityType: "Job",
      entityId: existing.id,
      details: `Admin updated "${existing.title}"${status ? ` status to ${status}` : ""}${typeof isFeatured === "boolean" ? ` featured=${isFeatured}` : ""}.`,
    });

    return NextResponse.json({ job: updated });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(req: Request) {
  try {
    const admin = await requireRole(["ADMIN"]);
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Job ID required." }, { status: 400 });

    const existing = await prisma.job.delete({ where: { id } });
    await logActivity({
      actorId: admin.id,
      action: "JOB_REMOVED",
      entityType: "Job",
      entityId: id,
      details: `Admin removed job "${existing.title}".`,
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
