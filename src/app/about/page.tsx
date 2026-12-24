import Link from "next/link";
import { ArrowRight, Award, Globe2, HeartHandshake, ShieldCheck, Target, Users } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Badge, Card } from "@/components/ui/Primitives";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AboutPage() {
  let stats = { jobs: 0, companies: 0, candidates: 0 };
  try {
    const [jobs, companies, candidates] = await Promise.all([
      prisma.job.count({ where: { status: "APPROVED" } }),
      prisma.company.count(),
      prisma.user.count({ where: { role: "CANDIDATE" } }),
    ]);
    stats = { jobs, companies, candidates };
  } catch {
    // ignore
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <section className="bg-[#0B1F3A] bg-hero-grid text-white py-20">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
          <Badge className="bg-sky-400/20 text-sky-200 border-sky-400/30">About CareerHub</Badge>
          <h1 className="mt-4 text-4xl sm:text-5xl font-extrabold tracking-tight">
            Building transparent bridges between talent and opportunity
          </h1>
          <p className="mt-5 text-base sm:text-lg text-blue-100/80 leading-relaxed">
            CareerHub – Smart Job Portal is a centralized recruitment platform crafted to simplify hiring for modern companies while empowering job seekers with clarity, speed, and real-time progress tracking.
          </p>
        </div>
      </section>

      <main className="flex-1 mx-auto max-w-6xl w-full px-4 py-16 sm:px-6 lg:px-8 space-y-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { label: "Active Verified Jobs", value: stats.jobs },
            { label: "Hiring Companies", value: stats.companies },
            { label: "Registered Professionals", value: stats.candidates },
          ].map((s) => (
            <Card key={s.label} className="p-7 text-center border-blue-100">
              <p className="text-4xl font-extrabold text-[#0B1F3A]">{s.value.toLocaleString()}</p>
              <p className="mt-2 text-sm font-medium text-slate-500">{s.label}</p>
            </Card>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            { icon: Target, title: "Our Mission", desc: "Make every hiring decision faster, fairer, and better informed through structured profiles and modern workflow tools." },
            { icon: ShieldCheck, title: "Verified Trust", desc: "Every job posting goes through administrative quality review so candidates spend time only on authentic roles." },
            { icon: HeartHandshake, title: "Human-Centered UX", desc: "Real-time status tracking replaces the black-box application experience with clear communication at every stage." },
            { icon: Globe2, title: "Global Reach", desc: "Support for remote, hybrid, and on-site roles across industries from engineering and AI to finance and design." },
            { icon: Users, title: "Built for Teams", desc: "Dedicated dashboards for Candidates, Recruiters, and Administrators keep permissions strict and workflows clean." },
            { icon: Award, title: "Security First", desc: "Industry-standard password hashing, role-based access control, Zod validation, and protected resume storage." },
          ].map((item) => (
            <Card key={item.title} className="p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E8F2FF] text-blue-700 mb-4">
                <item.icon className="h-5 w-5" />
              </div>
              <h2 className="text-lg font-bold text-[#0B1F3A]">{item.title}</h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
            </Card>
          ))}
        </div>

        <div className="rounded-3xl bg-gradient-to-r from-[#0B1F3A] to-blue-700 p-8 sm:p-12 text-white flex flex-col md:flex-row items-center justify-between gap-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold">Ready to take the next step?</h2>
            <p className="mt-2 text-sm text-blue-100/85">Join thousands of candidates and hiring teams using CareerHub today.</p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              href="/jobs"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#0B1F3A] hover:bg-blue-50"
            >
              Browse Jobs <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-500/30 border border-white/30 px-5 py-3 text-sm font-bold text-white hover:bg-white/20"
            >
              Contact Us
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
