import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { skillSchema } from "@/lib/validators";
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
    const skills = await prisma.skill.findMany({
      where: { candidateId: profile.id },
      orderBy: { createdAt: "asc" },
    });
    return NextResponse.json({ skills });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireRole(["CANDIDATE"]);
    const profile = await ensureProfile(user.id);
    const body = await req.json();
    const data = skillSchema.parse(body);

    const skill = await prisma.skill.upsert({
      where: { candidateId_name: { candidateId: profile.id, name: data.name } },
      create: { candidateId: profile.id, name: data.name, level: data.level },
      update: { level: data.level },
    });
    return NextResponse.json({ skill }, { status: 201 });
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
    if (!id) return NextResponse.json({ error: "Skill ID required." }, { status: 400 });

    await prisma.skill.deleteMany({ where: { id, candidateId: profile.id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
