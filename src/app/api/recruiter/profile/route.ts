import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { recruiterProfileSchema } from "@/lib/validators";
import { handleApiError } from "@/lib/api";

export async function GET() {
  try {
    const user = await requireRole(["RECRUITER"]);
    const [profile, jobs, applications] = await Promise.all([
      prisma.recruiterProfile.findUnique({
        where: { userId: user.id },
        include: { company: true },
      }),
      prisma.job.findMany({
        where: { recruiterId: user.id },
        select: { id: true, status: true, viewsCount: true },
      }),
      prisma.application.groupBy({
        by: ["status"],
        where: { job: { recruiterId: user.id } },
        _count: true,
      }),
    ]);

    const statusCounts: Record<string, number> = {
      APPLIED: 0,
      UNDER_REVIEW: 0,
      SHORTLISTED: 0,
      INTERVIEW: 0,
      REJECTED: 0,
      HIRED: 0,
    };
    let totalApplications = 0;
    for (const row of applications) {
      statusCounts[row.status] = row._count;
      totalApplications += row._count;
    }

    const totalViews = jobs.reduce((sum, j) => sum + j.viewsCount, 0);

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        avatarUrl: user.avatarUrl,
        role: user.role,
      },
      profile,
      stats: {
        totalJobs: jobs.length,
        activeJobs: jobs.filter((j) => j.status === "APPROVED").length,
        pendingJobs: jobs.filter((j) => j.status === "PENDING").length,
        draftJobs: jobs.filter((j) => j.status === "DRAFT").length,
        totalViews,
        totalApplications,
        statusCounts,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await requireRole(["RECRUITER"]);
    const body = await req.json();
    const data = recruiterProfileSchema.parse(body);

    const updated = await prisma.$transaction(async (tx) => {
      if (data.name) {
        await tx.user.update({ where: { id: user.id }, data: { name: data.name } });
      }
      const { name: _name, ...fields } = data;
      return tx.recruiterProfile.upsert({
        where: { userId: user.id },
        create: { userId: user.id, ...fields },
        update: fields,
        include: { company: true },
      });
    });

    return NextResponse.json({ profile: updated, message: "Recruiter profile updated." });
  } catch (error) {
    return handleApiError(error);
  }
}
