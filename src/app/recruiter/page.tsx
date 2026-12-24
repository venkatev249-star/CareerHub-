"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Briefcase, Eye, PlusCircle, Send, UserCheck, Users, ArrowRight } from "lucide-react";
import { RecruiterLayoutShell } from "@/components/layout/RecruiterShell";
import { Button } from "@/components/ui/Button";
import { Card, Skeleton, StatCard } from "@/components/ui/Primitives";
import { APPLICATION_STATUS_LABELS, JOB_STATUS_LABELS, JOB_STATUS_STYLES } from "@/lib/constants";
import type { JobStatus } from "@prisma/client";

interface RecruiterStats {
  totalJobs: number;
  activeJobs: number;
  pendingJobs: number;
  draftJobs: number;
  totalViews: number;
  totalApplications: number;
  statusCounts: Record<string, number>;
}

interface JobRow {
  id: string;
  title: string;
  status: JobStatus;
  location: string;
  viewsCount: number;
  _count: { applications: number };
}

export default function RecruiterOverviewPage() {
  const [stats, setStats] = useState<RecruiterStats | null>(null);
  const [companyName, setCompanyName] = useState<string>("");
  const [jobs, setJobs] = useState<JobRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/recruiter/profile", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/recruiter/jobs", { cache: "no-store" }).then((r) => r.json()),
    ])
      .then(([prof, jobsRes]) => {
        setStats(prof.stats || null);
        setCompanyName(prof.profile?.company?.name || "Your Company");
        setJobs(jobsRes.jobs || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const maxPipeline = Math.max(1, ...(stats ? Object.values(stats.statusCounts) : [1]));

  return (
    <RecruiterLayoutShell
      title="Recruiter Dashboard"
      subtitle={companyName ? `Hiring hub for ${companyName}` : "Manage jobs and applicants"}
      headerAction={
        <Link href="/recruiter/jobs/new">
          <Button size="sm"><PlusCircle className="h-4 w-4" /> Post New Job</Button>
        </Link>
      }
    >
      {loading || !stats ? (
        <div className="space-y-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28" />)}
          </div>
          <Skeleton className="h-72" />
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Published Jobs" value={stats.activeJobs} trend={`${stats.totalJobs} total · ${stats.pendingJobs} pending`} icon={<Briefcase className="h-5 w-5" />} accent="blue" />
            <StatCard label="Total Applications" value={stats.totalApplications} icon={<Users className="h-5 w-5" />} accent="navy" />
            <StatCard label="Shortlisted" value={stats.statusCounts.SHORTLISTED || 0} trend={`${stats.statusCounts.INTERVIEW || 0} in interview`} icon={<UserCheck className="h-5 w-5" />} accent="amber" />
            <StatCard label="Job Views" value={stats.totalViews.toLocaleString()} trend={`${stats.statusCounts.HIRED || 0} hired`} icon={<Eye className="h-5 w-5" />} accent="emerald" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="p-6">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-base font-bold text-[#0B1F3A]">Hiring Pipeline</h2>
                <Link href="/recruiter/applications" className="text-xs font-semibold text-blue-700 hover:underline inline-flex items-center gap-1">
                  Manage <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="space-y-3.5">
                {Object.entries(APPLICATION_STATUS_LABELS).map(([key, label]) => {
                  const count = stats.statusCounts[key] || 0;
                  const pct = Math.round((count / maxPipeline) * 100);
                  return (
                    <div key={key}>
                      <div className="flex justify-between text-xs font-semibold mb-1">
                        <span className="text-slate-700">{label}</span>
                        <span className="text-[#0B1F3A]">{count}</span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${key === "REJECTED" ? "bg-rose-400" : key === "HIRED" ? "bg-emerald-500" : "bg-blue-600"}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-[#0B1F3A]">Your Job Listings</h2>
                <Link href="/recruiter/jobs" className="text-xs font-semibold text-blue-700 hover:underline inline-flex items-center gap-1">
                  View all <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              {jobs.length === 0 ? (
                <div className="py-10 text-center space-y-3">
                  <Send className="h-8 w-8 text-slate-300 mx-auto" />
                  <p className="text-sm text-slate-500">You haven’t posted any jobs yet.</p>
                  <Link href="/recruiter/jobs/new"><Button size="sm">Post Your First Job</Button></Link>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {jobs.slice(0, 5).map((job) => (
                    <div key={job.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <Link href={`/recruiter/jobs/${job.id}/applications`} className="text-sm font-bold text-[#0B1F3A] hover:text-blue-700 truncate block">
                          {job.title}
                        </Link>
                        <p className="text-xs text-slate-500">{job.location} · {job._count.applications} applicants · {job.viewsCount} views</p>
                      </div>
                      <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold shrink-0 ${JOB_STATUS_STYLES[job.status]}`}>
                        {JOB_STATUS_LABELS[job.status]}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      )}
    </RecruiterLayoutShell>
  );
}
