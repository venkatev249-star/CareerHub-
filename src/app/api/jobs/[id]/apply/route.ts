import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { uploadFile } from "@/lib/storage";
import { handleApiError } from "@/lib/api";
import { createNotification, logActivity } from "@/lib/activity";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireRole(["CANDIDATE"]);
    const { id: jobId } = await context.params;

    const job = await prisma.job.findUnique({
      where: { id: jobId },
      include: { company: { select: { name: true } } },
    });
    if (!job || job.status !== "APPROVED") {
      return NextResponse.json({ error: "This job is not open for applications." }, { status: 404 });
    }

    if (job.applicationDeadline && new Date(job.applicationDeadline) < new Date()) {
      return NextResponse.json({ error: "The application deadline for this job has passed." }, { status: 400 });
    }

    const existing = await prisma.application.findUnique({
      where: { jobId_candidateId: { jobId, candidateId: user.id } },
    });
    if (existing) {
      return NextResponse.json(
        { error: "You have already applied for this position." },
        { status: 409 }
      );
    }

    const formData = await req.formData();
    const coverLetter = String(formData.get("coverLetter") || "").trim() || null;
    const expectedSalaryRaw = formData.get("expectedSalary");
    const expectedSalary = expectedSalaryRaw ? Number(expectedSalaryRaw) || null : null;
    const resumeId = String(formData.get("resumeId") || "").trim() || null;
    const uploadedFile = formData.get("resume");

    let resolvedResumeId: string | null = null;
    let resumeUrl: string | null = null;
    let resumeKey: string | null = null;
    let resumeName: string | null = null;

    if (uploadedFile instanceof File && uploadedFile.size > 0) {
      const stored = await uploadFile(uploadedFile, "resume", user.id);
      const createdResume = await prisma.resume.create({
        data: {
          candidateId: user.id,
          title: uploadedFile.name.replace(/\.[^/.]+$/, "").slice(0, 80) || "Resume",
          fileName: stored.fileName,
          fileUrl: stored.url,
          fileKey: stored.key,
          mimeType: stored.mimeType,
          fileSize: stored.fileSize,
        },
      });
      resolvedResumeId = createdResume.id;
      resumeUrl = stored.url;
      resumeKey = stored.key;
      resumeName = stored.fileName;
    } else if (resumeId) {
      const existingResume = await prisma.resume.findFirst({
        where: { id: resumeId, candidateId: user.id },
      });
      if (!existingResume) {
        return NextResponse.json({ error: "Selected resume not found." }, { status: 404 });
      }
      resolvedResumeId = existingResume.id;
      resumeUrl = existingResume.fileUrl;
      resumeKey = existingResume.fileKey;
      resumeName = existingResume.fileName;
    } else {
      const primary = await prisma.resume.findFirst({
        where: { candidateId: user.id },
        orderBy: [{ isPrimary: "desc" }, { uploadedAt: "desc" }],
      });
      if (primary) {
        resolvedResumeId = primary.id;
        resumeUrl = primary.fileUrl;
        resumeKey = primary.fileKey;
        resumeName = primary.fileName;
      }
    }

    const application = await prisma.application.create({
      data: {
        jobId,
        candidateId: user.id,
        resumeId: resolvedResumeId,
        resumeUrl,
        resumeKey,
        resumeName,
        coverLetter,
        expectedSalary,
        status: "APPLIED",
      },
      include: {
        job: { select: { id: true, title: true, company: { select: { name: true } } } },
      },
    });

    await Promise.all([
      createNotification({
        userId: job.recruiterId,
        title: "New Application Received",
        message: `${user.name} applied for ${job.title}.`,
        type: "APPLICATION",
        link: `/recruiter/jobs/${job.id}/applications`,
      }),
      createNotification({
        userId: user.id,
        title: "Application Submitted",
        message: `Your application for ${job.title} at ${job.company.name} was submitted successfully.`,
        type: "APPLICATION",
        link: "/candidate/applications",
      }),
      logActivity({
        actorId: user.id,
        action: "APPLICATION_SUBMITTED",
        entityType: "Application",
        entityId: application.id,
        details: `${user.name} applied to "${job.title}".`,
      }),
    ]);

    return NextResponse.json({ application }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
