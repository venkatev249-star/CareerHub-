import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { deleteStoredFile, uploadFile } from "@/lib/storage";
import { handleApiError } from "@/lib/api";

export async function GET() {
  try {
    const user = await requireRole(["CANDIDATE"]);
    const resumes = await prisma.resume.findMany({
      where: { candidateId: user.id },
      orderBy: [{ isPrimary: "desc" }, { uploadedAt: "desc" }],
    });
    return NextResponse.json({ resumes });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireRole(["CANDIDATE"]);
    const formData = await req.formData();
    const file = formData.get("resume");
    const titleRaw = String(formData.get("title") || "").trim();
    const setPrimary = formData.get("isPrimary") === "true";

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ error: "Please select a PDF, DOC, or DOCX file." }, { status: 400 });
    }

    const stored = await uploadFile(file, "resume", user.id);
    const existingCount = await prisma.resume.count({ where: { candidateId: user.id } });
    const shouldBePrimary = setPrimary || existingCount === 0;

    const resume = await prisma.$transaction(async (tx) => {
      if (shouldBePrimary) {
        await tx.resume.updateMany({
          where: { candidateId: user.id },
          data: { isPrimary: false },
        });
      }
      return tx.resume.create({
        data: {
          candidateId: user.id,
          title: titleRaw || file.name.replace(/\.[^/.]+$/, "").slice(0, 80) || "Resume",
          fileName: stored.fileName,
          fileUrl: stored.url,
          fileKey: stored.key,
          mimeType: stored.mimeType,
          fileSize: stored.fileSize,
          isPrimary: shouldBePrimary,
        },
      });
    });

    return NextResponse.json({ resume, message: "Resume uploaded successfully." }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await requireRole(["CANDIDATE"]);
    const { id, title, isPrimary } = await req.json();
    const existing = await prisma.resume.findFirst({ where: { id: String(id), candidateId: user.id } });
    if (!existing) {
      return NextResponse.json({ error: "Resume not found." }, { status: 404 });
    }

    const resume = await prisma.$transaction(async (tx) => {
      if (isPrimary) {
        await tx.resume.updateMany({
          where: { candidateId: user.id },
          data: { isPrimary: false },
        });
      }
      return tx.resume.update({
        where: { id: existing.id },
        data: {
          ...(title ? { title: String(title).trim().slice(0, 80) } : {}),
          ...(typeof isPrimary === "boolean" ? { isPrimary } : {}),
        },
      });
    });

    return NextResponse.json({ resume });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(req: Request) {
  try {
    const user = await requireRole(["CANDIDATE"]);
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Resume ID required." }, { status: 400 });
    }
    const existing = await prisma.resume.findFirst({ where: { id, candidateId: user.id } });
    if (!existing) {
      return NextResponse.json({ error: "Resume not found." }, { status: 404 });
    }

    await prisma.resume.delete({ where: { id } });

    // Only delete file from storage if not referenced by any historical application
    const refs = await prisma.application.count({ where: { resumeKey: existing.fileKey } });
    if (refs === 0) {
      await deleteStoredFile(existing.fileKey);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
