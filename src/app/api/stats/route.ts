import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/lib/api";

export async function GET() {
  try {
    const [activeJobs, companies, candidates, applications, categories] = await Promise.all([
      prisma.job.count({ where: { status: "APPROVED" } }),
      prisma.company.count(),
      prisma.user.count({ where: { role: "CANDIDATE" } }),
      prisma.application.count(),
      prisma.jobCategory.count(),
    ]);
    return NextResponse.json({
      stats: { activeJobs, companies, candidates, applications, categories },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
