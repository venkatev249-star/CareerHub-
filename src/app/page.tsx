import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BrainCircuit,
  Briefcase,
  Building2,
  CheckCircle2,
  CheckSquare,
  Cloud,
  Code2,
  Database,
  Globe,
  Handshake,
  Headphones,
  Landmark,
  MapPin,
  Palette,
  Quote,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Terminal,
  TrendingUp,
  UserPlus,
  Users,
  Send,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { HeroSearch } from "@/components/home/HeroSearch";
import { JobCard } from "@/components/jobs/JobCard";
import { Avatar, Badge } from "@/components/ui/Primitives";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const CATEGORY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Code2,
  BrainCircuit,
  Palette,
  Cloud,
  TrendingUp,
  Landmark,
  Handshake,
  Users,
  Briefcase,
  Globe,
  BarChart3,
  Terminal,
  Smartphone,
  Shield,
  CheckSquare,
  Database,
  Headphones,
  Settings,
};

const TESTIMONIALS = [
  {
    name: "Elena Rostova",
    role: "Senior Frontend Engineer · NovaTech Systems",
    quote:
      "CareerHub made my job search effortless. Real-time application tracking and verified recruiters meant I landed my offer in just two weeks.",
  },
  {
    name: "Marcus Chen",
    role: "Senior Technical Recruiter · FinBridge Global",
    quote:
      "We cut our time-to-hire by nearly 40%. Managing job postings, shortlisting candidates, and scheduling interviews from one dashboard is seamless.",
  },
  {
    name: "Priya Nair",
    role: "People Operations Lead · MediSphere Health",
    quote:
      "The candidate profile quality and instant resume access help our hiring managers align on talent decisions faster than any platform we have tried.",
  },
];

export default async function HomePage() {
  let enrichedJobs: Array<{
    id: string;
    title: string;
    slug: string;
    location: string;
    isRemote: boolean;
    jobType: "FULL_TIME" | "PART_TIME" | "INTERNSHIP" | "CONTRACT" | "REMOTE";
    experienceLevel: "ENTRY" | "MID" | "SENIOR" | "LEAD" | "EXECUTIVE";
    salaryMin: number | null;
    salaryMax: number | null;
    salaryCurrency: string;
    showSalary: boolean;
    skillsRequired: string[];
    isFeatured: boolean;
    createdAt: Date;
    company: { id: string; name: string; slug: string; logoUrl: string | null; isVerified: boolean };
    category: { id: string; name: string; slug: string };
  }> = [];
  let categories: Array<{ id: string; name: string; slug: string; icon: string; _count: { jobs: number } }> = [];
  let topCompanies: Array<{
    id: string;
    name: string;
    slug: string;
    logoUrl: string | null;
    industry: string | null;
    location: string | null;
    isVerified: boolean;
    _count: { jobs: number };
  }> = [];
  let stats = { activeJobs: 0, companies: 0, candidates: 0, applications: 0 };

  try {
    const [jobsRes, catRes, compRes, activeJobs, companies, candidates, applications] = await Promise.all([
      prisma.job.findMany({
        where: { status: "APPROVED" },
        orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
        take: 6,
        include: {
          company: { select: { id: true, name: true, slug: true, logoUrl: true, isVerified: true } },
          category: { select: { id: true, name: true, slug: true } },
        },
      }),
      prisma.jobCategory.findMany({
        orderBy: { name: "asc" },
        include: { _count: { select: { jobs: { where: { status: "APPROVED" } } } } },
      }),
      prisma.company.findMany({
        orderBy: [{ isFeatured: "desc" }, { isVerified: "desc" }, { name: "asc" }],
        take: 8,
        include: { _count: { select: { jobs: { where: { status: "APPROVED" } } } } },
      }),
      prisma.job.count({ where: { status: "APPROVED" } }),
      prisma.company.count(),
      prisma.user.count({ where: { role: "CANDIDATE" } }),
      prisma.application.count(),
    ]);

    enrichedJobs = jobsRes;
    categories = catRes;
    topCompanies = compRes;
    stats = { activeJobs, companies, candidates, applications };
  } catch {
    // Database may not be configured yet during static/cold preview
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden bg-[#0B1F3A] bg-hero-grid text-white">
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8 text-center relative z-10">
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-sky-500/15 px-4 py-1.5 text-xs font-semibold text-sky-200 mb-6">
              <Sparkles className="h-3.5 w-3.5" />
              Trusted by ambitious talent & verified employers
            </div>

            <h1 className="mx-auto max-w-4xl text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl leading-[1.08]">
              Find Your Dream Job With{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-300 to-blue-400">
                CareerHub
              </span>
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base sm:text-lg text-blue-100/80 leading-relaxed">
              Discover curated roles across leading technology, finance, healthcare, and design companies. Build your profile once, apply in seconds, and track every stage in real time.
            </p>

            <HeroSearch categories={categories} />

            <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-xs text-blue-200/80">
              <span className="font-semibold text-blue-100">Popular searches:</span>
              {["Full-Stack", "Remote", "Product Designer", "Machine Learning", "DevOps"].map((term) => (
                <Link
                  key={term}
                  href={`/jobs?q=${encodeURIComponent(term)}`}
                  className="rounded-full bg-white/10 px-3 py-1 hover:bg-white/20 text-white transition-colors"
                >
                  {term}
                </Link>
              ))}
            </div>
          </div>
          <div className="h-12 bg-gradient-to-b from-transparent to-slate-50/10" />
        </section>

        {/* Live Stats Strip */}
        <section className="relative z-20 -mt-10 mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xl shadow-blue-950/5">
            {[
              { label: "Active Jobs", value: stats.activeJobs, icon: Briefcase },
              { label: "Hiring Companies", value: stats.companies, icon: Building2 },
              { label: "Registered Talent", value: stats.candidates, icon: Users },
              { label: "Applications Submitted", value: stats.applications, icon: CheckCircle2 },
            ].map((item) => (
              <div key={item.label} className="flex items-center gap-3.5 px-2">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#E8F2FF] text-blue-700">
                  <item.icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-2xl font-extrabold text-[#0B1F3A]">{item.value.toLocaleString()}</p>
                  <p className="text-xs font-medium text-slate-500">{item.label}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Popular Categories */}
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <Badge variant="blue">Explore by Field</Badge>
              <h2 className="mt-2 text-3xl font-extrabold text-[#0B1F3A] tracking-tight">
                Popular Job Categories
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Browse active roles tailored to your expertise and career ambitions.
              </p>
            </div>
            <Link
              href="/jobs"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-blue-700 hover:text-blue-800"
            >
              View All Jobs <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {categories.map((cat) => {
              const Icon = CATEGORY_ICONS[cat.icon] || Briefcase;
              return (
                <Link
                  key={cat.id}
                  href={`/jobs?category=${cat.slug}`}
                  className="group rounded-2xl border border-slate-200 bg-white p-5 transition-all hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-lg hover:shadow-blue-950/5"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#E8F2FF] text-blue-700 group-hover:bg-[#0B1F3A] group-hover:text-white transition-colors">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-[#0B1F3A] group-hover:text-blue-700">
                    {cat.name}
                  </h3>
                  <p className="mt-1 text-xs font-semibold text-blue-600">
                    {cat._count.jobs} open {cat._count.jobs === 1 ? "position" : "positions"}
                  </p>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Featured Jobs */}
        <section className="bg-white border-y border-slate-200/80 py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <Badge variant="blue">Handpicked Roles</Badge>
                <h2 className="mt-2 text-3xl font-extrabold text-[#0B1F3A] tracking-tight">
                  Featured Opportunities
                </h2>
                <p className="mt-1.5 text-sm text-slate-600">
                  Live positions published directly by verified hiring teams.
                </p>
              </div>
              <Link
                href="/jobs"
                className="inline-flex items-center justify-center rounded-xl bg-[#0B1F3A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1B3B6F] transition-colors"
              >
                Explore All Jobs <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </div>

            {enrichedJobs.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {enrichedJobs.map((job) => (
                  <JobCard key={job.id} job={job} />
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 py-14 text-center">
                <p className="text-sm font-medium text-slate-600">
                  Connect PostgreSQL and run the seed script to populate featured opportunities.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Top Hiring Companies */}
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <Badge variant="blue">Verified Employers</Badge>
              <h2 className="mt-2 text-3xl font-extrabold text-[#0B1F3A] tracking-tight">
                Top Hiring Companies
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Grow your career with organizations investing in people and engineering excellence.
              </p>
            </div>
            <Link
              href="/companies"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-blue-700 hover:text-blue-800"
            >
              Browse All Companies <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {topCompanies.map((company) => (
              <Link
                key={company.id}
                href={`/companies/${company.slug}`}
                className="group rounded-2xl border border-slate-200 bg-white p-5 hover:border-blue-300 hover:shadow-lg transition-all"
              >
                <div className="flex items-start justify-between">
                  <Avatar src={company.logoUrl} name={company.name} size="lg" />
                  {company.isVerified && (
                    <Badge variant="blue">
                      <ShieldCheck className="h-3 w-3" />
                      Verified
                    </Badge>
                  )}
                </div>
                <h3 className="mt-4 text-base font-bold text-[#0B1F3A] group-hover:text-blue-700">
                  {company.name}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">{company.industry || "Technology"}</p>
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1 text-slate-500 truncate">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    {company.location || "Global"}
                  </span>
                  <span className="font-bold text-blue-600 shrink-0">
                    {company._count.jobs} open
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* How It Works */}
        <section className="bg-[#E8F2FF]/60 border-y border-blue-100 py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <Badge variant="blue">Simple Process</Badge>
              <h2 className="mt-2 text-3xl font-extrabold text-[#0B1F3A] tracking-tight">
                How CareerHub Works
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                From discovering your next role to tracking interviews — every step happens in one place.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  step: "01",
                  title: "Create Your Profile",
                  desc: "Sign up as a candidate or recruiter. Showcase your skills, work history, education, and resume.",
                  icon: UserPlus,
                },
                {
                  step: "02",
                  title: "Search & Discover",
                  desc: "Filter verified roles by location, category, salary range, experience level, and remote flexibility.",
                  icon: Search,
                },
                {
                  step: "03",
                  title: "Apply & Track Progress",
                  desc: "Submit applications with a cover letter and resume, then follow every status update to your offer.",
                  icon: Send,
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="relative rounded-2xl border border-blue-100 bg-white p-7 shadow-sm"
                >
                  <div className="flex items-center justify-between mb-5">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#0B1F3A] text-white">
                      <item.icon className="h-5 w-5" />
                    </div>
                    <span className="text-3xl font-black text-blue-100">{item.step}</span>
                  </div>
                  <h3 className="text-lg font-bold text-[#0B1F3A]">{item.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Career Opportunities CTA Split */}
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-3xl bg-[#0B1F3A] p-8 sm:p-10 text-white relative overflow-hidden">
              <Badge className="bg-sky-400/20 text-sky-200 border-sky-400/30">For Job Seekers</Badge>
              <h3 className="mt-4 text-2xl sm:text-3xl font-extrabold">
                Accelerate your next career move
              </h3>
              <p className="mt-3 text-sm text-blue-100/80 leading-relaxed max-w-md">
                Upload multiple resumes, save interesting roles, receive instant status notifications, and connect directly with verified hiring teams.
              </p>
              <Link
                href="/register?role=CANDIDATE"
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-500 transition-colors"
              >
                Create Free Candidate Account <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="rounded-3xl bg-gradient-to-br from-blue-600 to-[#1B3B6F] p-8 sm:p-10 text-white relative overflow-hidden">
              <Badge className="bg-white/20 text-white border-white/30">For Recruiters & Companies</Badge>
              <h3 className="mt-4 text-2xl sm:text-3xl font-extrabold">
                Hire exceptional talent faster
              </h3>
              <p className="mt-3 text-sm text-blue-100/90 leading-relaxed max-w-md">
                Build your employer brand, post jobs in minutes, review candidate profiles and resumes securely, and manage your hiring pipeline effortlessly.
              </p>
              <Link
                href="/register?role=RECRUITER"
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#0B1F3A] hover:bg-blue-50 transition-colors"
              >
                Start Hiring Now <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* Testimonials */}
        <section className="bg-white border-t border-slate-200 py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <Badge variant="blue">Success Stories</Badge>
              <h2 className="mt-2 text-3xl font-extrabold text-[#0B1F3A] tracking-tight">
                Loved by Candidates & Hiring Teams
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {TESTIMONIALS.map((t) => (
                <div
                  key={t.name}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6 flex flex-col justify-between"
                >
                  <div>
                    <Quote className="h-7 w-7 text-blue-600/30 mb-3" />
                    <p className="text-sm text-slate-700 leading-relaxed">“{t.quote}”</p>
                  </div>
                  <div className="mt-6 pt-4 border-t border-slate-200/80 flex items-center gap-3">
                    <Avatar name={t.name} size="md" />
                    <div>
                      <p className="text-sm font-bold text-[#0B1F3A]">{t.name}</p>
                      <p className="text-xs text-slate-500">{t.role}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
