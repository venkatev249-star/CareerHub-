import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { categorySchema } from "@/lib/validators";
import { slugify } from "@/lib/utils";
import { logActivity } from "@/lib/activity";
import { handleApiError } from "@/lib/api";

export async function GET() {
  try {
    await requireRole(["ADMIN"]);
    const categories = await prisma.jobCategory.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { jobs: true } } },
    });
    return NextResponse.json({ categories });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: Request) {
  try {
    const admin = await requireRole(["ADMIN"]);
    const body = await req.json();
    const data = categorySchema.parse(body);

    const category = await prisma.jobCategory.create({
      data: {
        name: data.name,
        slug: slugify(data.name),
        description: data.description || null,
        icon: data.icon || "Briefcase",
      },
    });

    await logActivity({
      actorId: admin.id,
      action: "CATEGORY_CREATED",
      entityType: "JobCategory",
      entityId: category.id,
      details: `Created category "${category.name}".`,
    });

    return NextResponse.json({ category }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: Request) {
  try {
    await requireRole(["ADMIN"]);
    const body = await req.json();
    const { id, ...rest } = body;
    const data = categorySchema.parse(rest);

    const category = await prisma.jobCategory.update({
      where: { id: String(id) },
      data: {
        name: data.name,
        slug: slugify(data.name),
        description: data.description || null,
        icon: data.icon || "Briefcase",
      },
    });
    return NextResponse.json({ category });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(req: Request) {
  try {
    await requireRole(["ADMIN"]);
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Category ID required." }, { status: 400 });

    const jobCount = await prisma.job.count({ where: { categoryId: id } });
    if (jobCount > 0) {
      return NextResponse.json(
        { error: `Cannot delete category with ${jobCount} existing job(s). Reassign them first.` },
        { status: 400 }
      );
    }

    await prisma.jobCategory.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
