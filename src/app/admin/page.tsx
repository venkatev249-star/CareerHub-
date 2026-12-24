"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Briefcase, Building2, CheckCircle2, Clock, FolderKanban, MessageSquare, Send, Users } from "lucide-react";
import { AdminLayoutShell } from "@/components/layout/AdminShell";
import { Badge, Card, Skeleton, StatCard } from "@/components/ui/Primitives";
import { APPLICATION_STATUS_LABELS, JOB_STATUS_LABELS, ROLE_LABELS } from "@/lib/constants";
import { timeAgo } from "@/lib/utils";
import type { UserRole } from "@prisma/client";

interface OverviewData {
  stats: {
    totalUsers: number;
    totalCandidates: number;
    totalRecruiters: number;
    totalCompanies: number;
    totalJobs: number;
    pendingJobs: number;
    approvedJobs: number;
    totalApplications: number;
    unreadMessages: number;
    totalCategories: number;
  };
  jobsByStatus: Record<string, number>;
  appsByStatus: Record<string, number>;
  recentActivity: Array<{
    id: string;
    action: string;
    entityType: string;
    details?: string | null;
    createdAt: string;
    actor?: { name: string; role: string } | null;
  }>;
  recentUsers: Array<{ id: string; name: string; email: string; role: UserRole; isActive: boolean; createdAt: string }>;
}

export default function AdminOverviewPage() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/overview", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AdminLayoutShell title="Admin Command Center" subtitle="Platform-wide analytics, moderation, and audit overview.">
      {loading || !data?.stats ? (
        <div className="space-y-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28" />)}
          </div>
          <Skeleton className="h-72" />
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Total Users" value={data.stats.totalUsers} trend={`${data.stats.totalCandidates} candidates · ${data.stats.totalRecruiters} recruiters`} icon={<Users className="h-5 w-5" />} accent="navy" />
            <StatCard label="Jobs Pending Review" value={data.stats.pendingJobs} trend={`${data.stats.approvedJobs} active / ${data.stats.totalJobs} total`} icon={<Clock className="h-5 w-5" />} accent="amber" />
            <StatCard label="Hiring Companies" value={data.stats.totalCompanies} trend={`${data.stats.totalCategories} categories`} icon={<Building2 className="h-5 w-5" />} accent="blue" />
            <StatCard label="Applications" value={data.stats.totalApplications} trend={`${data.stats.unreadMessages} unread messages`} icon={<Send className="h-5 w-5" />} accent="emerald" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="p-6">
              <h2 className="text-base font-bold text-[#0B1F3A] mb-4 flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-blue-600" /> Jobs by Status
              </h2>
              <div className="space-y-3">
                {Object.entries(JOB_STATUS_LABELS).map(([k, label]) => (
                  <div key={k} className="flex items-center justify-between text-sm">
                    <span className="text-slate-600">{label}</span>
                    <span className="font-bold text-[#0B1F3A]">{data.jobsByStatus[k] || 0}</span>
                  </div>
                ))}
              </div>
              <Link href="/admin/jobs" className="mt-5 inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:underline">
                Review job queue <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Card>

            <Card className="p-6">
              <h2 className="text-base font-bold text-[#0B1F3A] mb-4 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Applications Funnel
              </h2>
              <div className="space-y-3">
                {Object.entries(APPLICATION_STATUS_LABELS).map(([k, label]) => (
                  <div key={k} className="flex items-center justify-between text-sm">
                    <span className="text-slate-600">{label}</span>
                    <span className="font-bold text-[#0B1F3A]">{data.appsByStatus[k] || 0}</span>
                  </div>
                ))}
              </div>
              <Link href="/admin/applications" className="mt-5 inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:underline">
                View all applications <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Card>

            <Card className="p-6 space-y-3">
              <h2 className="text-base font-bold text-[#0B1F3A] mb-2">Quick Actions</h2>
              {[
                { href: "/admin/jobs", label: "Approve Pending Jobs", icon: Briefcase, badge: data.stats.pendingJobs },
                { href: "/admin/users", label: "Manage Users", icon: Users },
                { href: "/admin/companies", label: "Verify Companies", icon: Building2 },
                { href: "/admin/categories", label: "Manage Categories", icon: FolderKanban },
                { href: "/admin/messages", label: "Contact Inbox", icon: MessageSquare, badge: data.stats.unreadMessages },
              ].map((a) => (
                <Link key={a.href} href={a.href} className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-[#0B1F3A] hover:border-blue-300 hover:bg-blue-50/50 transition-colors">
                  <span className="flex items-center gap-2.5"><a.icon className="h-4 w-4 text-blue-600" />{a.label}</span>
                  {a.badge ? <Badge variant="warning">{a.badge}</Badge> : <ArrowRight className="h-3.5 w-3.5 text-slate-400" />}
                </Link>
              ))}
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-[#0B1F3A]">Recent Users</h2>
                <Link href="/admin/users" className="text-xs font-semibold text-blue-700 hover:underline">Manage →</Link>
              </div>
              <div className="divide-y divide-slate-100">
                {data.recentUsers.map((u) => (
                  <div key={u.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#0B1F3A] truncate">{u.name}</p>
                      <p className="text-xs text-slate-500 truncate">{u.email}</p>
                    </div>
                    <Badge variant={u.role === "ADMIN" ? "navy" : u.role === "RECRUITER" ? "blue" : "default"}>
                      {ROLE_LABELS[u.role]}
                    </Badge>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-[#0B1F3A]">Recent Platform Activity</h2>
                <Link href="/admin/activity" className="text-xs font-semibold text-blue-700 hover:underline">Full log →</Link>
              </div>
              <div className="divide-y divide-slate-100">
                {data.recentActivity.slice(0, 6).map((act) => (
                  <div key={act.id} className="py-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-blue-700">{act.action.replace(/_/g, " ")}</span>
                      <span className="text-[11px] text-slate-400">{timeAgo(act.createdAt)}</span>
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">{act.details || `${act.entityType} updated`}</p>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}
    </AdminLayoutShell>
  );
}
