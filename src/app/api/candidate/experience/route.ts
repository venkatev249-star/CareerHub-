import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { experienceSchema } from "@/lib/validators";
import { handleApiError } from "@/lib/api";

async function ensureProfile(userId: string) {
  return prisma.candidateProfile.upsert({
    where: { userId },
    create: { userId },
    update: {},
    select: { id: true },
  });
}

export async function GET() {
  try {
    const user = await requireRole(["CANDIDATE"]);
    const profile = await ensureProfile(user.id);
    const experience = await prisma.experience.findMany({
      where: { candidateId: profile.id },
      orderBy: [{ isCurrent: "desc" }, { startDate: "desc" }],
    });
    return NextResponse.json({ experience });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireRole(["CANDIDATE"]);
    const profile = await ensureProfile(user.id);
    const body = await req.json();
    const data = experienceSchema.parse(body);

    const record = await prisma.experience.create({
      data: {
        candidateId: profile.id,
        company: data.company,
        title: data.title,
        location: data.location || null,
        startDate: new Date(data.startDate),
        endDate: data.isCurrent || !data.endDate ? null : new Date(data.endDate),
        isCurrent: Boolean(data.isCurrent),
        description: data.description || null,
      },
    });
    return NextResponse.json({ experience: record }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await requireRole(["CANDIDATE"]);
    const profile = await ensureProfile(user.id);
    const body = await req.json();
    const { id, ...rest } = body;
    const data = experienceSchema.parse(rest);

    const existing = await prisma.experience.findFirst({ where: { id: String(id), candidateId: profile.id } });
    if (!existing) return NextResponse.json({ error: "Experience entry not found." }, { status: 404 });

    const record = await prisma.experience.update({
      where: { id: existing.id },
      data: {
        company: data.company,
        title: data.title,
        location: data.location || null,
        startDate: new Date(data.startDate),
        endDate: data.isCurrent || !data.endDate ? null : new Date(data.endDate),
        isCurrent: Boolean(data.isCurrent),
        description: data.description || null,
      },
    });
    return NextResponse.json({ experience: record });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(req: Request) {
  try {
    const user = await requireRole(["CANDIDATE"]);
    const profile = await ensureProfile(user.id);
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Experience ID required." }, { status: 400 });

    await prisma.experience.deleteMany({ where: { id, candidateId: profile.id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
