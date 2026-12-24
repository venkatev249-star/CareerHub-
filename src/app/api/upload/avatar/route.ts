import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { deleteStoredFile, uploadFile } from "@/lib/storage";
import { handleApiError } from "@/lib/api";

export async function POST(req: Request) {
  try {
    const user = await requireRole(["CANDIDATE", "RECRUITER", "ADMIN"]);
    const formData = await req.formData();
    const file = formData.get("avatar");
    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ error: "Please select an image file." }, { status: 400 });
    }

    const existing = await prisma.user.findUnique({
      where: { id: user.id },
      select: { avatarKey: true },
    });

    const stored = await uploadFile(file, "avatar", user.id);

    await prisma.user.update({
      where: { id: user.id },
      data: { avatarUrl: stored.url, avatarKey: stored.key },
    });

    if (existing?.avatarKey) {
      await deleteStoredFile(existing.avatarKey);
    }

    return NextResponse.json({ avatarUrl: stored.url, message: "Profile photo updated." });
  } catch (error) {
    return handleApiError(error);
  }
}
