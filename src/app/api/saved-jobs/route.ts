import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { handleApiError } from "@/lib/api";

export async function GET() {
  try {
    const user = await requireAuth();
    const savedJobs = await prisma.savedJob.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: {
        job: {
          include: {
            company: { select: { id: true, name: true, slug: true, logoUrl: true, location: true, isVerified: true } },
            category: { select: { id: true, name: true, slug: true } },
            _count: { select: { applications: true } },
          },
        },
      },
    });
    const applied = await prisma.application.findMany({
      where: { candidateId: user.id },
      select: { jobId: true },
    });
    const appliedIds = new Set(applied.map((a) => a.jobId));

    return NextResponse.json({
      savedJobs: savedJobs.map((s) => ({
        ...s,
        hasApplied: appliedIds.has(s.jobId),
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireAuth();
    const { jobId } = await req.json();
    if (!jobId) {
      return NextResponse.json({ error: "jobId is required." }, { status: 400 });
    }

    const existing = await prisma.savedJob.findUnique({
      where: { jobId_userId: { jobId: String(jobId), userId: user.id } },
    });

    if (existing) {
      await prisma.savedJob.delete({ where: { id: existing.id } });
      return NextResponse.json({ saved: false, message: "Removed from saved jobs." });
    }

    await prisma.savedJob.create({
      data: { jobId: String(jobId), userId: user.id },
    });
    return NextResponse.json({ saved: true, message: "Job saved successfully." });
  } catch (error) {
    return handleApiError(error);
  }
}
