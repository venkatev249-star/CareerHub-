"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Calendar, CheckCircle2, FileText, MapPin, Send, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { CandidateLayoutShell } from "@/components/layout/CandidateShell";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Input";
import { ConfirmDialog } from "@/components/ui/Modal";
import { Avatar, Card, EmptyState, Skeleton } from "@/components/ui/Primitives";
import {
  APPLICATION_STATUS_LABELS,
  APPLICATION_STATUS_ORDER,
  APPLICATION_STATUS_STYLES,
} from "@/lib/constants";
import { timeAgo, cn } from "@/lib/utils";
import type { ApplicationStatus } from "@prisma/client";

interface AppItem {
  id: string;
  status: ApplicationStatus;
  appliedAt: string;
  interviewDate?: string | null;
  resumeName?: string | null;
  resumeUrl?: string | null;
  coverLetter?: string | null;
  job: {
    id: string;
    title: string;
    slug: string;
    location: string;
    company: { name: string; slug: string; logoUrl?: string | null };
  };
}

export default function CandidateApplicationsPage() {
  const [apps, setApps] = useState<AppItem[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [withdrawId, setWithdrawId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/candidate/applications${statusFilter ? `?status=${statusFilter}` : ""}`, {
        cache: "no-store",
      });
      const data = await res.json();
      setApps(data.applications || []);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => { load(); }, [load]);

  const handleWithdraw = async () => {
    if (!withdrawId) return;
    const res = await fetch(`/api/candidate/applications?id=${withdrawId}`, { method: "DELETE" });
    const data = await res.json();
    if (res.ok) {
      toast.success("Application withdrawn.");
      setWithdrawId(null);
      await load();
    } else {
      toast.error(data.error || "Could not withdraw application.");
    }
  };

  return (
    <CandidateLayoutShell
      title="Applied Jobs"
      subtitle="Track every application from submission through interview and offer."
      headerAction={
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-44 h-9 text-xs">
          <option value="">All Statuses</option>
          {Object.entries(APPLICATION_STATUS_LABELS).map(([k, label]) => (
            <option key={k} value={k}>{label}</option>
          ))}
        </Select>
      }
    >
      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-40" />)}
        </div>
      ) : apps.length === 0 ? (
        <EmptyState
          icon={<Send className="h-6 w-6" />}
          title="No applications found"
          description="Apply to roles that match your goals and track every hiring update right here."
          action={<Link href="/jobs"><Button>Browse Open Jobs</Button></Link>}
        />
      ) : (
        <div className="space-y-4">
          {apps.map((app) => {
            const currentIdx = APPLICATION_STATUS_ORDER.indexOf(app.status);
            const isRejected = app.status === "REJECTED";
            return (
              <Card key={app.id} className="p-6">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <Avatar src={app.job.company.logoUrl} name={app.job.company.name} size="lg" />
                    <div>
                      <Link href={`/jobs/${app.job.slug}`} className="text-base font-bold text-[#0B1F3A] hover:text-blue-700">
                        {app.job.title}
                      </Link>
                      <p className="text-sm font-medium text-slate-600">
                        {app.job.company.name} · <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{app.job.location}</span>
                      </p>
                      <p className="text-xs text-slate-400 mt-1">Applied {timeAgo(app.appliedAt)}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`rounded-full border px-3 py-1 text-xs font-bold ${APPLICATION_STATUS_STYLES[app.status]}`}>
                      {APPLICATION_STATUS_LABELS[app.status]}
                    </span>
                    {["APPLIED", "UNDER_REVIEW"].includes(app.status) && (
                      <Button variant="ghost" size="sm" className="text-rose-600 hover:bg-rose-50" onClick={() => setWithdrawId(app.id)}>
                        <Trash2 className="h-3.5 w-3.5" /> Withdraw
                      </Button>
                    )}
                  </div>
                </div>

                {/* Progress Stepper */}
                {!isRejected && (
                  <div className="mt-5 grid grid-cols-5 gap-2">
                    {APPLICATION_STATUS_ORDER.map((step, idx) => {
                      const done = idx <= currentIdx;
                      return (
                        <div key={step} className="space-y-1.5">
                          <div className={cn("h-1.5 rounded-full transition-colors", done ? "bg-blue-600" : "bg-slate-200")} />
                          <p className={cn("text-[11px] font-semibold flex items-center gap-1", done ? "text-blue-700" : "text-slate-400")}>
                            {done && <CheckCircle2 className="h-3 w-3 shrink-0" />}
                            <span className="truncate">{APPLICATION_STATUS_LABELS[step]}</span>
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="mt-4 pt-3.5 border-t border-slate-100 flex flex-wrap items-center gap-4 text-xs text-slate-600">
                  {app.interviewDate && (
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-1 font-semibold text-amber-800">
                      <Calendar className="h-3.5 w-3.5" />
                      Interview: {new Date(app.interviewDate).toLocaleString()}
                    </span>
                  )}
                  {app.resumeUrl && (
                    <a href={app.resumeUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline">
                      <FileText className="h-3.5 w-3.5" /> {app.resumeName || "Submitted Resume"}
                    </a>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(withdrawId)}
        onClose={() => setWithdrawId(null)}
        onConfirm={handleWithdraw}
        title="Withdraw Application"
        message="Are you sure you want to withdraw this job application?"
        confirmLabel="Withdraw"
      />
    </CandidateLayoutShell>
  );
}
