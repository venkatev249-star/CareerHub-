import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { handleApiError } from "@/lib/api";

export async function GET() {
  try {
    await requireRole(["ADMIN"]);
    const [logs, messages] = await Promise.all([
      prisma.activityLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
        include: { actor: { select: { name: true, email: true, role: true } } },
      }),
      prisma.contactMessage.findMany({
        orderBy: { createdAt: "desc" },
      }),
    ]);
    return NextResponse.json({ logs, messages });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: Request) {
  try {
    await requireRole(["ADMIN"]);
    const { id, status } = await req.json();
    const message = await prisma.contactMessage.update({
      where: { id: String(id) },
      data: { status },
    });
    return NextResponse.json({ message });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(req: Request) {
  try {
    await requireRole(["ADMIN"]);
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Message ID required." }, { status: 400 });
    await prisma.contactMessage.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
