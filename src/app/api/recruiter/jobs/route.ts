import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { handleApiError } from "@/lib/api";

export async function GET(req: Request) {
  try {
    const user = await requireRole(["RECRUITER"]);
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status")?.trim() || "";
    const q = searchParams.get("q")?.trim() || "";

    const jobs = await prisma.job.findMany({
      where: {
        recruiterId: user.id,
        ...(status ? { status: status as never } : {}),
        ...(q ? { title: { contains: q, mode: "insensitive" } } : {}),
      },
      orderBy: { createdAt: "desc" },
      include: {
        category: { select: { id: true, name: true } },
        company: { select: { id: true, name: true, slug: true, logoUrl: true } },
        _count: { select: { applications: true, savedBy: true } },
      },
    });

    return NextResponse.json({ jobs });
  } catch (error) {
    return handleApiError(error);
  }
}
