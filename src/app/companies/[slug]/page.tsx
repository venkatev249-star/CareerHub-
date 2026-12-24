import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, Globe, Mail, MapPin, ShieldCheck, Users } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { JobCard } from "@/components/jobs/JobCard";
import { Avatar, Badge, Card } from "@/components/ui/Primitives";
import { prisma } from "@/lib/prisma";
import { safeUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function CompanyDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const company = await prisma.company.findFirst({
    where: { OR: [{ slug }, { id: slug }] },
    include: {
      jobs: {
        where: { status: "APPROVED" },
        orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
        include: {
          company: { select: { id: true, name: true, slug: true, logoUrl: true, isVerified: true } },
          category: { select: { id: true, name: true, slug: true } },
        },
      },
    },
  });

  if (!company) notFound();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1 mx-auto max-w-6xl w-full px-4 py-8 sm:px-6 lg:px-8">
        <Link
          href="/companies"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-[#0B1F3A] mb-5"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Companies
        </Link>

        <Card className="overflow-hidden">
          <div className="h-36 bg-gradient-to-r from-[#0B1F3A] via-[#1B3B6F] to-blue-600 bg-hero-grid" />
          <div className="px-6 sm:px-8 pb-8">
            <div className="-mt-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="flex items-end gap-4">
                <div className="rounded-2xl bg-white p-1.5 shadow-lg border border-slate-100">
                  <Avatar src={company.logoUrl} name={company.name} size="xl" />
                </div>
                <div className="pb-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B1F3A]">{company.name}</h1>
                    {company.isVerified && (
                      <Badge variant="blue">
                        <ShieldCheck className="h-3.5 w-3.5" /> Verified Employer
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm font-medium text-slate-600 mt-0.5">{company.industry || "Technology & Innovation"}</p>
                </div>
              </div>

              {safeUrl(company.website) && (
                <a
                  href={safeUrl(company.website)!}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-[#0B1F3A] hover:bg-slate-50"
                >
                  <Globe className="h-4 w-4 text-blue-600" /> Official Website
                </a>
              )}
            </div>

            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600">
              {company.location && (
                <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4 text-blue-600" />{company.location}</span>
              )}
              {company.companySize && (
                <span className="inline-flex items-center gap-1.5"><Users className="h-4 w-4 text-blue-600" />{company.companySize} employees</span>
              )}
              {company.foundedYear && (
                <span className="inline-flex items-center gap-1.5"><Calendar className="h-4 w-4 text-blue-600" />Founded {company.foundedYear}</span>
              )}
              {company.email && (
                <a href={`mailto:${company.email}`} className="inline-flex items-center gap-1.5 hover:text-blue-700">
                  <Mail className="h-4 w-4 text-blue-600" />{company.email}
                </a>
              )}
            </div>

            {company.description && (
              <div className="mt-6 pt-6 border-t border-slate-100">
                <h2 className="text-base font-bold text-[#0B1F3A] mb-2">About {company.name}</h2>
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">{company.description}</p>
              </div>
            )}
          </div>
        </Card>

        <section className="mt-10">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xl font-extrabold text-[#0B1F3A]">
              Open Positions ({company.jobs.length})
            </h2>
          </div>

          {company.jobs.length === 0 ? (
            <Card className="p-10 text-center text-sm text-slate-500">
              No active openings right now. Check back soon!
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {company.jobs.map((job) => (
                <JobCard key={job.id} job={job} />
              ))}
            </div>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
}
