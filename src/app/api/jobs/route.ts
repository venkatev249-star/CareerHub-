import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, requireRole } from "@/lib/auth";
import { jobSchema } from "@/lib/validators";
import { uniqueSlug } from "@/lib/utils";
import { handleApiError } from "@/lib/api";
import { createNotification, logActivity } from "@/lib/activity";
import type { ExperienceLevel, JobType, Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q")?.trim() || "";
    const location = searchParams.get("location")?.trim() || "";
    const category = searchParams.get("category")?.trim() || "";
    const jobType = searchParams.get("jobType")?.trim() || "";
    const experienceLevel = searchParams.get("experienceLevel")?.trim() || "";
    const minSalaryParsed = Number(searchParams.get("minSalary") || 0);
    const maxSalaryParsed = Number(searchParams.get("maxSalary") || 0);
    const minSalary = Number.isFinite(minSalaryParsed) ? minSalaryParsed : 0;
    const maxSalary = Number.isFinite(maxSalaryParsed) ? maxSalaryParsed : 0;
    const remote = searchParams.get("remote") === "true";
    const featured = searchParams.get("featured") === "true";
    const sort = searchParams.get("sort") || "newest";
    const page = Math.max(1, Number(searchParams.get("page")) || 1);
    const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit")) || 10));

    const where: Prisma.JobWhereInput = { status: "APPROVED" };

    if (q) {
      where.OR = [
        { title: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
        { company: { name: { contains: q, mode: "insensitive" } } },
        { skillsRequired: { hasSome: [q] } },
      ];
    }
    if (location) {
      where.location = { contains: location, mode: "insensitive" };
    }
    if (category) {
      where.category = {
        OR: [{ slug: category }, { id: category }],
      };
    }
    if (jobType && ["FULL_TIME", "PART_TIME", "INTERNSHIP", "CONTRACT", "REMOTE"].includes(jobType)) {
      where.jobType = jobType as JobType;
    }
    if (experienceLevel && ["ENTRY", "MID", "SENIOR", "LEAD", "EXECUTIVE"].includes(experienceLevel)) {
      where.experienceLevel = experienceLevel as ExperienceLevel;
    }
    if (remote) {
      where.isRemote = true;
    }
    if (featured) {
      where.isFeatured = true;
    }
    if (minSalary > 0) {
      where.AND = [
        ...(Array.isArray(where.AND) ? where.AND : []),
        {
          OR: [{ salaryMax: { gte: minSalary } }, { salaryMin: { gte: minSalary } }],
        },
      ];
    }
    if (maxSalary > 0) {
      where.AND = [
        ...(Array.isArray(where.AND) ? where.AND : []),
        {
          OR: [{ salaryMin: { lte: maxSalary } }, { salaryMax: { lte: maxSalary } }],
        },
      ];
    }

    const orderBy: Prisma.JobOrderByWithRelationInput[] =
      sort === "salary_desc"
        ? [{ salaryMax: { sort: "desc", nulls: "last" } }, { salaryMin: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }]
        : sort === "popular"
        ? [{ viewsCount: "desc" }, { createdAt: "desc" }]
        : sort === "oldest"
        ? [{ createdAt: "asc" }]
        : [{ isFeatured: "desc" }, { createdAt: "desc" }];

    const [total, jobs, currentUser] = await Promise.all([
      prisma.job.count({ where }),
      prisma.job.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy,
        include: {
          company: {
            select: { id: true, name: true, slug: true, logoUrl: true, location: true, isVerified: true, industry: true },
          },
          category: { select: { id: true, name: true, slug: true, icon: true } },
          _count: { select: { applications: true } },
        },
      }),
      getCurrentUser(),
    ]);

    let savedIds = new Set<string>();
    let appliedIds = new Set<string>();
    if (currentUser) {
      const jobIds = jobs.map((j) => j.id);
      const [saved, applied] = await Promise.all([
        prisma.savedJob.findMany({
          where: { userId: currentUser.id, jobId: { in: jobIds } },
          select: { jobId: true },
        }),
        prisma.application.findMany({
          where: { candidateId: currentUser.id, jobId: { in: jobIds } },
          select: { jobId: true },
        }),
      ]);
      savedIds = new Set(saved.map((s) => s.jobId));
      appliedIds = new Set(applied.map((a) => a.jobId));
    }

    const enriched = jobs.map((j) => ({
      ...j,
      isSaved: savedIds.has(j.id),
      hasApplied: appliedIds.has(j.id),
    }));

    return NextResponse.json(
      {
        jobs: enriched,
        pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireRole(["RECRUITER", "ADMIN"]);
    const body = await req.json();
    const data = jobSchema.parse(body);

    let companyId: string | null = null;
    if (user.role === "RECRUITER") {
      companyId = user.recruiterProfile?.companyId || null;
      if (!companyId) {
        return NextResponse.json(
          { error: "Please create your company profile before posting a job." },
          { status: 400 }
        );
      }
    } else {
      const firstCompany = body.companyId
        ? await prisma.company.findUnique({ where: { id: String(body.companyId) } })
        : await prisma.company.findFirst();
      if (!firstCompany) {
        return NextResponse.json({ error: "No company found to attach this job to." }, { status: 400 });
      }
      companyId = firstCompany.id;
    }

    if (data.salaryMin && data.salaryMax && data.salaryMin > data.salaryMax) {
      return NextResponse.json(
        { error: "Minimum salary cannot be greater than maximum salary." },
        { status: 400 }
      );
    }

    const jobStatus = data.status === "DRAFT" ? "DRAFT" : user.role === "ADMIN" ? "APPROVED" : "PENDING";

    const job = await prisma.job.create({
      data: {
        title: data.title,
        slug: uniqueSlug(data.title),
        companyId,
        recruiterId: user.id,
        categoryId: data.categoryId,
        description: data.description,
        responsibilities: data.responsibilities || null,
        requirements: data.requirements || null,
        benefits: data.benefits || null,
        location: data.location,
        isRemote: Boolean(data.isRemote || data.jobType === "REMOTE"),
        jobType: data.jobType,
        experienceLevel: data.experienceLevel,
        salaryMin: data.salaryMin || null,
        salaryMax: data.salaryMax || null,
        salaryCurrency: data.salaryCurrency || "USD",
        showSalary: data.showSalary ?? true,
        skillsRequired: data.skillsRequired || [],
        openings: data.openings || 1,
        applicationDeadline: data.applicationDeadline ? new Date(data.applicationDeadline) : null,
        status: jobStatus,
      },
      include: {
        company: { select: { id: true, name: true, slug: true } },
        category: { select: { id: true, name: true } },
      },
    });

    if (jobStatus === "PENDING") {
      const admins = await prisma.user.findMany({
        where: { role: "ADMIN", isActive: true },
        select: { id: true },
      });
      await Promise.all(
        admins.map((a) =>
          createNotification({
            userId: a.id,
            title: "New Job Pending Approval",
            message: `${job.company.name} submitted "${job.title}" for review.`,
            type: "SYSTEM",
            link: "/admin/jobs",
          })
        )
      );
    }

    await logActivity({
      actorId: user.id,
      action: "JOB_CREATED",
      entityType: "Job",
      entityId: job.id,
      details: `Created job "${job.title}" (${job.status}).`,
    });

    return NextResponse.json({ job }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
