"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowRight, Bookmark, CheckCircle2, FileText, RefreshCw, Send, Sparkles, UserCog } from "lucide-react";
import { CandidateLayoutShell } from "@/components/layout/CandidateShell";
import { Button } from "@/components/ui/Button";
import { Avatar, Badge, Card, EmptyState, Skeleton, StatCard } from "@/components/ui/Primitives";
import { APPLICATION_STATUS_LABELS, APPLICATION_STATUS_STYLES } from "@/lib/constants";
import { timeAgo } from "@/lib/utils";
import type { ApplicationStatus } from "@prisma/client";

interface ProfilePayload {
  user: { name: string; email: string; avatarUrl?: string | null };
  profile: {
    headline?: string | null;
    bio?: string | null;
    location?: string | null;
    phone?: string | null;
    isOpenToWork: boolean;
    skills: Array<{ id: string; name: string }>;
    education: Array<{ id: string }>;
    experience: Array<{ id: string }>;
  };
  resumes: Array<{ id: string; title: string }>;
  counts: { applications: number; savedJobs: number };
}

interface AppRow {
  id: string;
  status: ApplicationStatus;
  appliedAt: string;
  interviewDate?: string | null;
  job: { id: string; title: string; slug: string; location: string; company: { name: string; logoUrl?: string | null } };
}

export default function CandidateOverviewPage() {
  const [data, setData] = useState<ProfilePayload | null>(null);
  const [apps, setApps] = useState<AppRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [profRes, appRes] = await Promise.all([
        fetch("/api/candidate/profile", { cache: "no-store" }),
        fetch("/api/candidate/applications", { cache: "no-store" }),
      ]);
      const prof = await profRes.json().catch(() => null);
      const appData = await appRes.json().catch(() => null);
      if (!profRes.ok) {
        throw new Error(prof?.error || "Unable to load your candidate profile.");
      }
      if (!appRes.ok) {
        throw new Error(appData?.error || "Unable to load your applications.");
      }
      setData(prof);
      setApps(Array.isArray(appData?.applications) ? appData.applications : []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load dashboard data. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return (
      <CandidateLayoutShell title="Candidate Dashboard" subtitle="Welcome back to CareerHub">
        <div className="space-y-6" aria-busy="true">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28" />)}
          </div>
          <Skeleton className="h-72" />
        </div>
      </CandidateLayoutShell>
    );
  }

  if (error || !data?.profile) {
    return (
      <CandidateLayoutShell title="Candidate Dashboard" subtitle="Welcome back to CareerHub">
        <EmptyState
          icon={<AlertCircle className="h-6 w-6 text-rose-600" />}
          title="Unable to load dashboard"
          description={error || "Could not load your candidate profile. Please try again."}
          action={
            <Button variant="outline" onClick={loadDashboard}>
              <RefreshCw className="h-4 w-4" /> Retry
            </Button>
          }
        />
      </CandidateLayoutShell>
    );
  }

  const checks = [
    Boolean(data.profile.headline),
    Boolean(data.profile.bio),
    Boolean(data.profile.location),
    Boolean(data.profile.phone),
    data.resumes.length > 0,
    data.profile.skills.length > 0,
    data.profile.experience.length > 0,
    data.profile.education.length > 0,
  ];
  const completion = Math.round((checks.filter(Boolean).length / checks.length) * 100);
  const interviewCount = apps.filter((a) => a.status === "INTERVIEW").length;
  const shortlistCount = apps.filter((a) => ["SHORTLISTED", "HIRED"].includes(a.status)).length;

  return (
    <CandidateLayoutShell
      title={`Welcome, ${data.user.name.split(" ")[0]}`}
      subtitle="Track your job search, profile strength, and applications."
      headerAction={
        <Link href="/jobs">
          <Button size="sm">
            <Sparkles className="h-4 w-4" /> Find Jobs
          </Button>
        </Link>
      }
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Applied Jobs" value={data.counts.applications} icon={<Send className="h-5 w-5" />} accent="blue" />
          <StatCard label="Shortlisted / Hired" value={shortlistCount} icon={<CheckCircle2 className="h-5 w-5" />} accent="emerald" />
          <StatCard label="Interviews" value={interviewCount} icon={<Sparkles className="h-5 w-5" />} accent="amber" />
          <StatCard label="Saved Jobs" value={data.counts.savedJobs} icon={<Bookmark className="h-5 w-5" />} accent="navy" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Profile Strength */}
          <Card className="p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3.5">
                <Avatar src={data.user.avatarUrl} name={data.user.name} size="lg" />
                <div className="min-w-0">
                  <h2 className="text-base font-bold text-[#0B1F3A] truncate">{data.user.name}</h2>
                  <p className="text-xs text-slate-500 truncate">{data.profile.headline || "Add a professional headline"}</p>
                  <Badge variant={data.profile.isOpenToWork ? "success" : "default"} className="mt-1.5">
                    {data.profile.isOpenToWork ? "Open to Work" : "Not Actively Looking"}
                  </Badge>
                </div>
              </div>

              <div className="mt-6">
                <div className="flex items-center justify-between text-xs font-semibold mb-2">
                  <span className="text-slate-600">Profile Completeness</span>
                  <span className="text-blue-700">{completion}%</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#0B1F3A] to-blue-600 transition-all"
                    style={{ width: `${completion}%` }}
                  />
                </div>
                <p className="mt-2.5 text-xs text-slate-500">
                  {completion === 100
                    ? "Awesome! Your profile is complete and ready for recruiters."
                    : "Complete your profile, resume, skills, and experience to stand out."}
                </p>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-2.5">
              <Link href="/candidate/profile">
                <Button variant="outline" size="sm" className="w-full">
                  <UserCog className="h-3.5 w-3.5" /> Edit Profile
                </Button>
              </Link>
              <Link href="/candidate/resumes">
                <Button variant="secondary" size="sm" className="w-full">
                  <FileText className="h-3.5 w-3.5" /> Resumes ({data.resumes.length})
                </Button>
              </Link>
            </div>
          </Card>

          {/* Recent Applications */}
          <Card className="lg:col-span-2 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-[#0B1F3A]">Recent Applications</h2>
              <Link href="/candidate/applications" className="text-xs font-semibold text-blue-700 hover:underline inline-flex items-center gap-1">
                View all <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {apps.length === 0 ? (
              <EmptyState
                icon={<Send className="h-5 w-5" />}
                title="No applications yet"
                description="Explore open positions and submit your first application."
                action={<Link href="/jobs"><Button size="sm">Browse Jobs</Button></Link>}
              />
            ) : (
              <div className="divide-y divide-slate-100">
                {apps.slice(0, 5).map((app) => (
                  <div key={app.id} className="py-3.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar src={app.job.company.logoUrl} name={app.job.company.name} size="md" />
                      <div className="min-w-0">
                        <Link href={`/jobs/${app.job.slug}`} className="text-sm font-bold text-[#0B1F3A] hover:text-blue-700 truncate block">
                          {app.job.title}
                        </Link>
                        <p className="text-xs text-slate-500 truncate">
                          {app.job.company.name} · {app.job.location} · {timeAgo(app.appliedAt)}
                        </p>
                      </div>
                    </div>
                    <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold shrink-0 ${APPLICATION_STATUS_STYLES[app.status]}`}>
                      {APPLICATION_STATUS_LABELS[app.status]}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </CandidateLayoutShell>
  );
}
