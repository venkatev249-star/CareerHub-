import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { handleApiError } from "@/lib/api";

export async function GET() {
  try {
    await requireRole(["ADMIN"]);

    const [
      totalUsers,
      totalCandidates,
      totalRecruiters,
      totalCompanies,
      totalJobs,
      pendingJobs,
      approvedJobs,
      totalApplications,
      unreadMessages,
      totalCategories,
      jobsByStatus,
      appsByStatus,
      recentActivity,
      recentUsers,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { role: "CANDIDATE" } }),
      prisma.user.count({ where: { role: "RECRUITER" } }),
      prisma.company.count(),
      prisma.job.count(),
      prisma.job.count({ where: { status: "PENDING" } }),
      prisma.job.count({ where: { status: "APPROVED" } }),
      prisma.application.count(),
      prisma.contactMessage.count({ where: { status: "UNREAD" } }),
      prisma.jobCategory.count(),
      prisma.job.groupBy({ by: ["status"], _count: true }),
      prisma.application.groupBy({ by: ["status"], _count: true }),
      prisma.activityLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 15,
        include: { actor: { select: { name: true, role: true } } },
      }),
      prisma.user.findMany({
        orderBy: { createdAt: "desc" },
        take: 6,
        select: { id: true, name: true, email: true, role: true, isActive: true, createdAt: true },
      }),
    ]);

    return NextResponse.json({
      stats: {
        totalUsers,
        totalCandidates,
        totalRecruiters,
        totalCompanies,
        totalJobs,
        pendingJobs,
        approvedJobs,
        totalApplications,
        unreadMessages,
        totalCategories,
      },
      jobsByStatus: Object.fromEntries(jobsByStatus.map((r) => [r.status, r._count])),
      appsByStatus: Object.fromEntries(appsByStatus.map((r) => [r.status, r._count])),
      recentActivity,
      recentUsers,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
