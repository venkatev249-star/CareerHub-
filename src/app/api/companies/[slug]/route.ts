import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/lib/api";

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const company = await prisma.company.findFirst({
      where: { OR: [{ slug }, { id: slug }] },
      include: {
        jobs: {
          where: { status: "APPROVED" },
          orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
          include: {
            category: { select: { id: true, name: true, slug: true } },
            _count: { select: { applications: true } },
          },
        },
      },
    });
    if (!company) {
      return NextResponse.json({ error: "Company not found." }, { status: 404 });
    }
    return NextResponse.json({ company });
  } catch (error) {
    return handleApiError(error);
  }
}
