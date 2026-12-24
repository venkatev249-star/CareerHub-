import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { educationSchema } from "@/lib/validators";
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
    const education = await prisma.education.findMany({
      where: { candidateId: profile.id },
      orderBy: [{ isCurrent: "desc" }, { startDate: "desc" }],
    });
    return NextResponse.json({ education });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireRole(["CANDIDATE"]);
    const profile = await ensureProfile(user.id);
    const body = await req.json();
    const data = educationSchema.parse(body);

    const record = await prisma.education.create({
      data: {
        candidateId: profile.id,
        institution: data.institution,
        degree: data.degree,
        fieldOfStudy: data.fieldOfStudy || null,
        startDate: new Date(data.startDate),
        endDate: data.isCurrent || !data.endDate ? null : new Date(data.endDate),
        isCurrent: Boolean(data.isCurrent),
        grade: data.grade || null,
        description: data.description || null,
      },
    });
    return NextResponse.json({ education: record }, { status: 201 });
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
    const data = educationSchema.parse(rest);

    const existing = await prisma.education.findFirst({ where: { id: String(id), candidateId: profile.id } });
    if (!existing) return NextResponse.json({ error: "Education entry not found." }, { status: 404 });

    const record = await prisma.education.update({
      where: { id: existing.id },
      data: {
        institution: data.institution,
        degree: data.degree,
        fieldOfStudy: data.fieldOfStudy || null,
        startDate: new Date(data.startDate),
        endDate: data.isCurrent || !data.endDate ? null : new Date(data.endDate),
        isCurrent: Boolean(data.isCurrent),
        grade: data.grade || null,
        description: data.description || null,
      },
    });
    return NextResponse.json({ education: record });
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
    if (!id) return NextResponse.json({ error: "Education ID required." }, { status: 400 });

    await prisma.education.deleteMany({ where: { id, candidateId: profile.id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
