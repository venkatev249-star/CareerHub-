import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { attachSessionCookie, hashPassword } from "@/lib/auth";
import { getDashboardPath } from "@/lib/constants";
import { registerSchema } from "@/lib/validators";
import { uniqueSlug } from "@/lib/utils";
import { handleApiError } from "@/lib/api";
import { createNotification, logActivity } from "@/lib/activity";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const data = registerSchema.parse(body);

    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email address already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(data.password);

    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          name: data.name,
          email: data.email,
          passwordHash,
          role: data.role,
          isActive: true,
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          avatarUrl: true,
        },
      });

      if (data.role === "CANDIDATE") {
        await tx.candidateProfile.create({
          data: {
            userId: created.id,
            isOpenToWork: true,
          },
        });
      } else {
        const companyName = data.companyName?.trim() || `${data.name}'s Company`;
        const company = await tx.company.create({
          data: {
            name: companyName,
            slug: uniqueSlug(companyName),
            ownerId: created.id,
            email: data.email,
          },
        });
        await tx.recruiterProfile.create({
          data: {
            userId: created.id,
            companyId: company.id,
            jobTitle: data.jobTitle?.trim() || "Recruiter",
          },
        });
      }

      return created;
    });

    await createNotification({
      userId: user.id,
      title: "Welcome to CareerHub!",
      message:
        user.role === "CANDIDATE"
          ? "Complete your profile, upload your resume, and start applying to your dream jobs."
          : "Complete your company profile and publish your first job listing to attract top talent.",
      type: "SYSTEM",
      link: user.role === "CANDIDATE" ? "/candidate/profile" : "/recruiter/company",
    });

    await logActivity({
      actorId: user.id,
      action: "USER_REGISTERED",
      entityType: "User",
      entityId: user.id,
      details: `${user.name} registered as ${user.role}.`,
    });

    const redirectTo = getDashboardPath(user.role);
    const response = NextResponse.json(
      { user, redirectTo },
      { status: 201, headers: { "Cache-Control": "no-store, max-age=0" } }
    );

    await attachSessionCookie(response, {
      userId: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    });

    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
