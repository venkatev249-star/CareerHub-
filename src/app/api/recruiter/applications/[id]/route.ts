import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { applicationUpdateSchema } from "@/lib/validators";
import { APPLICATION_STATUS_LABELS } from "@/lib/constants";
import { createNotification, logActivity } from "@/lib/activity";
import { handleApiError } from "@/lib/api";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireRole(["RECRUITER", "ADMIN"]);
    const { id } = await context.params;

    const existing = await prisma.application.findUnique({
      where: { id },
      include: {
        job: { select: { id: true, title: true, recruiterId: true, company: { select: { name: true } } } },
        candidate: { select: { id: true, name: true } },
      },
    });

    if (!existing) {
      return NextResponse.json({ error: "Application not found." }, { status: 404 });
    }
    if (user.role !== "ADMIN" && existing.job.recruiterId !== user.id) {
      return NextResponse.json({ error: "You can only manage applications for your own jobs." }, { status: 403 });
    }

    const body = await req.json();
    const data = applicationUpdateSchema.parse(body);

    const updated = await prisma.application.update({
      where: { id },
      data: {
        ...(data.status !== undefined ? { status: data.status } : {}),
        ...(data.recruiterNotes !== undefined ? { recruiterNotes: data.recruiterNotes } : {}),
        ...(data.interviewDate !== undefined
          ? { interviewDate: data.interviewDate ? new Date(data.interviewDate) : null }
          : {}),
      },
      include: {
        job: { select: { id: true, title: true } },
        candidate: { select: { id: true, name: true, email: true } },
      },
    });

    if (data.status && data.status !== existing.status) {
      await createNotification({
        userId: existing.candidateId,
        title: `Application ${APPLICATION_STATUS_LABELS[data.status]}`,
        message: `${existing.job.company.name} updated your application for ${existing.job.title} to ${APPLICATION_STATUS_LABELS[data.status]}.${
          data.interviewDate ? ` Interview scheduled for ${new Date(data.interviewDate).toLocaleString()}.` : ""
        }`,
        type: data.status === "INTERVIEW" ? "INTERVIEW" : "STATUS_UPDATE",
        link: "/candidate/applications",
      });

      await logActivity({
        actorId: user.id,
        action: "APPLICATION_STATUS_UPDATED",
        entityType: "Application",
        entityId: id,
        details: `Moved ${existing.candidate.name}'s application for "${existing.job.title}" to ${data.status}.`,
      });
    }

    return NextResponse.json({ application: updated, message: "Application updated." });
  } catch (error) {
    return handleApiError(error);
  }
}
