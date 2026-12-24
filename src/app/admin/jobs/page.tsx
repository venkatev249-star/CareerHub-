"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Check, Star, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { AdminLayoutShell } from "@/components/layout/AdminShell";
import { Button } from "@/components/ui/Button";
import { Input, Label, Select, Textarea } from "@/components/ui/Input";
import { ConfirmDialog, Modal } from "@/components/ui/Modal";
import { Card, Skeleton } from "@/components/ui/Primitives";
import { JOB_STATUS_LABELS, JOB_STATUS_STYLES } from "@/lib/constants";
import { timeAgo } from "@/lib/utils";
import type { JobStatus } from "@prisma/client";

interface AdminJob {
  id: string;
  title: string;
  slug: string;
  location: string;
  status: JobStatus;
  isFeatured: boolean;
  createdAt: string;
  company: { name: string };
  category: { name: string };
  recruiter: { name: string; email: string };
  _count: { applications: number };
}

export default function AdminJobsPage() {
  const [jobs, setJobs] = useState<AdminJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [rejectTarget, setRejectTarget] = useState<AdminJob | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (statusFilter) params.set("status", statusFilter);
    try {
      const res = await fetch(`/api/admin/jobs?${params.toString()}`, { cache: "no-store" });
      const data = await res.json();
      setJobs(data.jobs || []);
    } finally {
      setLoading(false);
    }
  }, [q, statusFilter]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  const updateJob = async (payload: Record<string, unknown>, msg: string) => {
    const res = await fetch("/api/admin/jobs", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      toast.success(msg);
      await load();
    } else {
      const d = await res.json();
      toast.error(d.error || "Update failed.");
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    const res = await fetch(`/api/admin/jobs?id=${deleteId}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Job removed.");
      setDeleteId(null);
      await load();
    }
  };

  return (
    <AdminLayoutShell title="Manage Job Listings" subtitle="Approve, reject, feature, or remove posted jobs.">
      <div className="space-y-4">
        <Card className="p-4 flex flex-col sm:flex-row gap-3">
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by job title or company..." className="flex-1" />
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="sm:w-48">
            <option value="">All Statuses</option>
            {Object.entries(JOB_STATUS_LABELS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
          </Select>
        </Card>

        {loading ? <Skeleton className="h-72" /> : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5 text-left font-bold">Job & Company</th>
                    <th className="px-4 py-3.5 text-left font-bold">Status</th>
                    <th className="px-4 py-3.5 text-left font-bold">Apps</th>
                    <th className="px-4 py-3.5 text-left font-bold">Posted</th>
                    <th className="px-5 py-3.5 text-right font-bold">Moderation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {jobs.map((job) => (
                    <tr key={job.id} className="hover:bg-slate-50">
                      <td className="px-5 py-4">
                        <Link href={`/jobs/${job.slug}`} className="font-bold text-[#0B1F3A] hover:text-blue-700">{job.title}</Link>
                        <p className="text-xs text-slate-500 mt-0.5">{job.company.name} · {job.category.name} · {job.location}</p>
                        <p className="text-[11px] text-slate-400">By {job.recruiter.name} ({job.recruiter.email})</p>
                      </td>
                      <td className="px-4 py-4">
                        <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${JOB_STATUS_STYLES[job.status]}`}>
                          {JOB_STATUS_LABELS[job.status]}
                        </span>
                      </td>
                      <td className="px-4 py-4 font-semibold text-slate-700">{job._count.applications}</td>
                      <td className="px-4 py-4 text-xs text-slate-500">{timeAgo(job.createdAt)}</td>
                      <td className="px-5 py-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {job.status !== "APPROVED" && (
                            <Button size="sm" variant="primary" onClick={() => updateJob({ id: job.id, status: "APPROVED" }, "Job approved and live!")}>
                              <Check className="h-3.5 w-3.5" /> Approve
                            </Button>
                          )}
                          {job.status !== "REJECTED" && (
                            <Button size="sm" variant="outline" className="text-amber-700 border-amber-200 hover:bg-amber-50" onClick={() => { setRejectTarget(job); setRejectReason(""); }}>
                              <X className="h-3.5 w-3.5" /> Reject
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="ghost"
                            title={job.isFeatured ? "Remove featured" : "Feature job"}
                            onClick={() => updateJob({ id: job.id, isFeatured: !job.isFeatured }, job.isFeatured ? "Unfeatured job." : "Job featured!")}
                          >
                            <Star className={`h-4 w-4 ${job.isFeatured ? "fill-amber-400 text-amber-500" : "text-slate-400"}`} />
                          </Button>
                          <Button size="sm" variant="ghost" className="text-rose-600 hover:bg-rose-50" onClick={() => setDeleteId(job.id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>

      <Modal open={Boolean(rejectTarget)} onClose={() => setRejectTarget(null)} title="Reject Job Listing" description={rejectTarget?.title}>
        <div className="space-y-4">
          <div>
            <Label>Rejection Reason (sent to recruiter)</Label>
            <Textarea rows={3} value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} placeholder="Explain what needs to be fixed..." />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRejectTarget(null)}>Cancel</Button>
            <Button
              variant="danger"
              onClick={async () => {
                if (!rejectTarget) return;
                await updateJob({ id: rejectTarget.id, status: "REJECTED", rejectionReason: rejectReason }, "Job rejected.");
                setRejectTarget(null);
              }}
            >
              Reject Job
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Remove Job Listing"
        message="Permanently delete this job listing and its applications?"
        confirmLabel="Remove"
      />
    </AdminLayoutShell>
  );
}
