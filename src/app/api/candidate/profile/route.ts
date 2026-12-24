import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { candidateProfileSchema } from "@/lib/validators";
import { handleApiError } from "@/lib/api";

export async function GET() {
  try {
    const user = await requireRole(["CANDIDATE"]);

    let profile = await prisma.candidateProfile.findUnique({
      where: { userId: user.id },
      include: {
        education: { orderBy: [{ isCurrent: "desc" }, { startDate: "desc" }] },
        experience: { orderBy: [{ isCurrent: "desc" }, { startDate: "desc" }] },
        skills: { orderBy: { createdAt: "asc" } },
      },
    });

    if (!profile) {
      profile = await prisma.candidateProfile.create({
        data: { userId: user.id },
        include: {
          education: true,
          experience: true,
          skills: true,
        },
      });
    }

    const [resumes, applicationCount, savedCount] = await Promise.all([
      prisma.resume.findMany({
        where: { candidateId: user.id },
        orderBy: [{ isPrimary: "desc" }, { uploadedAt: "desc" }],
      }),
      prisma.application.count({ where: { candidateId: user.id } }),
      prisma.savedJob.count({ where: { userId: user.id } }),
    ]);

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        avatarUrl: user.avatarUrl,
        role: user.role,
        createdAt: user.createdAt,
      },
      profile,
      resumes,
      counts: { applications: applicationCount, savedJobs: savedCount },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await requireRole(["CANDIDATE"]);
    const body = await req.json();
    const data = candidateProfileSchema.parse(body);

    const updated = await prisma.$transaction(async (tx) => {
      if (data.name) {
        await tx.user.update({
          where: { id: user.id },
          data: { name: data.name },
        });
      }

      const { name: _name, ...profileFields } = data;
      return tx.candidateProfile.upsert({
        where: { userId: user.id },
        create: {
          userId: user.id,
          ...profileFields,
        },
        update: profileFields,
        include: {
          education: { orderBy: [{ isCurrent: "desc" }, { startDate: "desc" }] },
          experience: { orderBy: [{ isCurrent: "desc" }, { startDate: "desc" }] },
          skills: { orderBy: { createdAt: "asc" } },
        },
      });
    });

    return NextResponse.json({ profile: updated, message: "Profile updated successfully." });
  } catch (error) {
    return handleApiError(error);
  }
}
