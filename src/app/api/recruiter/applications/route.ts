import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { handleApiError } from "@/lib/api";
import type { Prisma } from "@prisma/client";

export async function GET(req: Request) {
  try {
    const user = await requireRole(["RECRUITER"]);
    const { searchParams } = new URL(req.url);
    const jobId = searchParams.get("jobId")?.trim() || "";
    const status = searchParams.get("status")?.trim() || "";
    const q = searchParams.get("q")?.trim() || "";

    const where: Prisma.ApplicationWhereInput = {
      job: { recruiterId: user.id },
    };
    if (jobId) {
      where.jobId = jobId;
    }
    if (status) {
      where.status = status as never;
    }
    if (q) {
      where.OR = [
        { candidate: { name: { contains: q, mode: "insensitive" } } },
        { candidate: { email: { contains: q, mode: "insensitive" } } },
        { job: { title: { contains: q, mode: "insensitive" } } },
        {
          candidate: {
            candidateProfile: {
              OR: [
                { headline: { contains: q, mode: "insensitive" } },
                { location: { contains: q, mode: "insensitive" } },
                { skills: { some: { name: { contains: q, mode: "insensitive" } } } },
              ],
            },
          },
        },
      ];
    }

    const applications = await prisma.application.findMany({
      where,
      orderBy: { appliedAt: "desc" },
      include: {
        job: {
          select: {
            id: true,
            title: true,
            location: true,
            jobType: true,
            company: { select: { name: true } },
          },
        },
        candidate: {
          select: {
            id: true,
            name: true,
            email: true,
            avatarUrl: true,
            candidateProfile: {
              include: {
                skills: true,
                education: { orderBy: { startDate: "desc" } },
                experience: { orderBy: { startDate: "desc" } },
              },
            },
          },
        },
        resume: { select: { id: true, title: true, fileName: true, fileUrl: true, fileSize: true } },
      },
    });

    return NextResponse.json({ applications });
  } catch (error) {
    return handleApiError(error);
  }
}
