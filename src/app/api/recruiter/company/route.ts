import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { companySchema } from "@/lib/validators";
import { uniqueSlug } from "@/lib/utils";
import { deleteStoredFile, uploadFile } from "@/lib/storage";
import { handleApiError } from "@/lib/api";

export async function GET() {
  try {
    const user = await requireRole(["RECRUITER"]);
    const profile = await prisma.recruiterProfile.findUnique({
      where: { userId: user.id },
      include: { company: true },
    });
    return NextResponse.json({ company: profile?.company || null });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await requireRole(["RECRUITER"]);
    const body = await req.json();
    const data = companySchema.parse(body);

    const profile = await prisma.recruiterProfile.findUnique({
      where: { userId: user.id },
      select: { id: true, companyId: true },
    });

    if (profile?.companyId) {
      const company = await prisma.company.update({
        where: { id: profile.companyId },
        data: {
          name: data.name,
          description: data.description || null,
          industry: data.industry || null,
          companySize: data.companySize || null,
          website: data.website || null,
          location: data.location || null,
          foundedYear: data.foundedYear || null,
          email: data.email || null,
          phone: data.phone || null,
          linkedinUrl: data.linkedinUrl || null,
        },
      });
      return NextResponse.json({ company, message: "Company profile updated." });
    }

    const company = await prisma.$transaction(async (tx) => {
      const created = await tx.company.create({
        data: {
          name: data.name,
          slug: uniqueSlug(data.name),
          description: data.description || null,
          industry: data.industry || null,
          companySize: data.companySize || null,
          website: data.website || null,
          location: data.location || null,
          foundedYear: data.foundedYear || null,
          email: data.email || null,
          phone: data.phone || null,
          linkedinUrl: data.linkedinUrl || null,
          ownerId: user.id,
        },
      });
      await tx.recruiterProfile.upsert({
        where: { userId: user.id },
        create: { userId: user.id, companyId: created.id },
        update: { companyId: created.id },
      });
      return created;
    });

    return NextResponse.json({ company, message: "Company profile created." }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: Request) {
  // Upload company logo
  try {
    const user = await requireRole(["RECRUITER"]);
    const formData = await req.formData();
    const file = formData.get("logo");
    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ error: "Please select an image file." }, { status: 400 });
    }

    const profile = await prisma.recruiterProfile.findUnique({
      where: { userId: user.id },
      include: { company: true },
    });
    if (!profile?.company) {
      return NextResponse.json({ error: "Please save company details first." }, { status: 400 });
    }

    const stored = await uploadFile(file, "logo", profile.company.id);
    await prisma.company.update({
      where: { id: profile.company.id },
      data: { logoUrl: stored.url, logoKey: stored.key },
    });

    if (profile.company.logoKey) {
      await deleteStoredFile(profile.company.logoKey);
    }

    return NextResponse.json({ logoUrl: stored.url, message: "Company logo updated." });
  } catch (error) {
    return handleApiError(error);
  }
}
