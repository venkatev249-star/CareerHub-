import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, requireRole } from "@/lib/auth";
import { jobSchema } from "@/lib/validators";
import { handleApiError } from "@/lib/api";
import { logActivity } from "@/lib/activity";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const job = await prisma.job.findFirst({
      where: { OR: [{ id }, { slug: id }] },
      include: {
        company: true,
        category: true,
        recruiter: { select: { id: true, name: true, avatarUrl: true } },
        _count: { select: { applications: true, savedBy: true } },
      },
    });

    if (!job) {
      return NextResponse.json({ error: "Job not found." }, { status: 404 });
    }

    const user = await getCurrentUser();
    const isOwnerOrAdmin = user && (user.role === "ADMIN" || job.recruiterId === user.id);

    if (job.status !== "APPROVED" && !isOwnerOrAdmin) {
      return NextResponse.json({ error: "This job listing is not publicly available." }, { status: 404 });
    }

    if (job.status === "APPROVED" && !isOwnerOrAdmin) {
      await prisma.job.update({
        where: { id: job.id },
        data: { viewsCount: { increment: 1 } },
      }).catch(() => undefined);
    }

    let isSaved = false;
    let existingApplication: { id: string; status: string; appliedAt: Date } | null = null;
    if (user) {
      const [saved, app] = await Promise.all([
        prisma.savedJob.findUnique({ where: { jobId_userId: { jobId: job.id, userId: user.id } } }),
        prisma.application.findUnique({
          where: { jobId_candidateId: { jobId: job.id, candidateId: user.id } },
          select: { id: true, status: true, appliedAt: true },
        }),
      ]);
      isSaved = Boolean(saved);
      existingApplication = app;
    }

    const similarJobs = await prisma.job.findMany({
      where: {
        status: "APPROVED",
        id: { not: job.id },
        categoryId: job.categoryId,
      },
      take: 3,
      orderBy: { createdAt: "desc" },
      include: {
        company: { select: { id: true, name: true, slug: true, logoUrl: true, isVerified: true } },
        category: { select: { id: true, name: true } },
      },
    });

    return NextResponse.json(
      {
        job: { ...job, isSaved, existingApplication },
        similarJobs,
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireRole(["RECRUITER", "ADMIN"]);
    const { id } = await context.params;
    const existing = await prisma.job.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Job not found." }, { status: 404 });
    }
    if (user.role !== "ADMIN" && existing.recruiterId !== user.id) {
      return NextResponse.json({ error: "You can only edit your own job listings." }, { status: 403 });
    }

    const body = await req.json();
    const data = jobSchema.partial().parse(body);

    if (
      data.salaryMin !== undefined &&
      data.salaryMax !== undefined &&
      data.salaryMin &&
      data.salaryMax &&
      data.salaryMin > data.salaryMax
    ) {
      return NextResponse.json(
        { error: "Minimum salary cannot be greater than maximum salary." },
        { status: 400 }
      );
    }

    const nextStatus =
      data.status === "CLOSED"
        ? "CLOSED"
        : data.status === "DRAFT"
        ? "DRAFT"
        : data.status === "PENDING" && existing.status !== "APPROVED"
        ? "PENDING"
        : existing.status;

    const job = await prisma.job.update({
      where: { id },
      data: {
        ...(data.title !== undefined ? { title: data.title } : {}),
        ...(data.categoryId !== undefined ? { categoryId: data.categoryId } : {}),
        ...(data.description !== undefined ? { description: data.description } : {}),
        ...(data.responsibilities !== undefined ? { responsibilities: data.responsibilities } : {}),
        ...(data.requirements !== undefined ? { requirements: data.requirements } : {}),
        ...(data.benefits !== undefined ? { benefits: data.benefits } : {}),
        ...(data.location !== undefined ? { location: data.location } : {}),
        ...(data.isRemote !== undefined ? { isRemote: data.isRemote } : {}),
        ...(data.jobType !== undefined ? { jobType: data.jobType } : {}),
        ...(data.experienceLevel !== undefined ? { experienceLevel: data.experienceLevel } : {}),
        ...(data.salaryMin !== undefined ? { salaryMin: data.salaryMin } : {}),
        ...(data.salaryMax !== undefined ? { salaryMax: data.salaryMax } : {}),
        ...(data.salaryCurrency !== undefined ? { salaryCurrency: data.salaryCurrency } : {}),
        ...(data.showSalary !== undefined ? { showSalary: data.showSalary } : {}),
        ...(data.skillsRequired !== undefined ? { skillsRequired: data.skillsRequired } : {}),
        ...(data.openings !== undefined ? { openings: data.openings } : {}),
        ...(data.applicationDeadline !== undefined
          ? { applicationDeadline: data.applicationDeadline ? new Date(data.applicationDeadline) : null }
          : {}),
        status: nextStatus,
      },
      include: {
        company: { select: { id: true, name: true } },
        category: { select: { id: true, name: true } },
      },
    });

    await logActivity({
      actorId: user.id,
      action: "JOB_UPDATED",
      entityType: "Job",
      entityId: job.id,
      details: `Updated job "${job.title}".`,
    });

    return NextResponse.json({ job });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireRole(["RECRUITER", "ADMIN"]);
    const { id } = await context.params;
    const existing = await prisma.job.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Job not found." }, { status: 404 });
    }
    if (user.role !== "ADMIN" && existing.recruiterId !== user.id) {
      return NextResponse.json({ error: "You can only delete your own job listings." }, { status: 403 });
    }

    await prisma.job.delete({ where: { id } });
    await logActivity({
      actorId: user.id,
      action: "JOB_DELETED",
      entityType: "Job",
      entityId: id,
      details: `Deleted job "${existing.title}".`,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
