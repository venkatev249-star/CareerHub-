import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { readStoredFile } from "@/lib/storage";
import path from "path";

export async function GET(
  _req: Request,
  context: { params: Promise<{ key: string[] }> }
) {
  try {
    const { key: keyParts } = await context.params;
    const key = keyParts.join("/");

    if (!/^(resumes|avatars|companies)\/[a-zA-Z0-9._-]+$/.test(key)) {
      return NextResponse.json({ error: "Invalid file path." }, { status: 400 });
    }

    const isResume = key.startsWith("resumes/");
    let downloadName = path.basename(key);

    if (isResume) {
      const user = await getCurrentUser();
      if (!user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }

      if (user.role !== "ADMIN") {
        const resume = await prisma.resume.findFirst({
          where: { fileKey: key },
          select: { id: true, candidateId: true, fileName: true },
        });
        const application = await prisma.application.findFirst({
          where: {
            OR: [{ resumeKey: key }, { resume: { fileKey: key } }],
          },
          select: {
            candidateId: true,
            resumeName: true,
            job: { select: { recruiterId: true } },
          },
        });

        const isOwner = resume?.candidateId === user.id || application?.candidateId === user.id;
        const isRecruiterAuthorized =
          user.role === "RECRUITER" &&
          (await prisma.application.count({
            where: {
              job: { recruiterId: user.id },
              OR: [
                { resumeKey: key },
                { resume: { fileKey: key } },
                ...(resume ? [{ candidateId: resume.candidateId }] : []),
              ],
            },
          })) > 0;

        if (!isOwner && !isRecruiterAuthorized) {
          return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }

        downloadName = resume?.fileName || application?.resumeName || downloadName;
      }
    }

    const stored = await readStoredFile(key);
    if (!stored) {
      return NextResponse.json({ error: "File not found." }, { status: 404 });
    }

    const safeDownloadName = downloadName.replace(/[^\w.\-\s()]/g, "_");
    return new NextResponse(new Uint8Array(stored.buffer), {
      status: 200,
      headers: {
        "Content-Type": stored.mimeType,
        "Content-Disposition": isResume
          ? `attachment; filename="${safeDownloadName}"`
          : "inline",
        "Cache-Control": isResume ? "private, no-store" : "public, max-age=86400",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("File read error:", error);
    return NextResponse.json({ error: "Failed to serve file." }, { status: 500 });
  }
}
