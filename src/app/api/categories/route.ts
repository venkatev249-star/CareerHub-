import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const categories = await prisma.jobCategory.findMany({
      orderBy: { name: "asc" },
      include: {
        _count: {
          select: {
            jobs: { where: { status: "APPROVED" } },
          },
        },
      },
    });
    return NextResponse.json(
      { categories },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
