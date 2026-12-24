"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Briefcase, Eye, Pencil, PlusCircle, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { RecruiterLayoutShell } from "@/components/layout/RecruiterShell";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/Modal";
import { Card, EmptyState, Skeleton } from "@/components/ui/Primitives";
import { JOB_STATUS_LABELS, JOB_STATUS_STYLES, JOB_TYPE_LABELS } from "@/lib/constants";
import { timeAgo } from "@/lib/utils";
import type { JobStatus, JobType } from "@prisma/client";

interface JobRow {
  id: string;
  title: string;
  slug: string;
  location: string;
  jobType: JobType;
  status: JobStatus;
  rejectionReason?: string | null;
  viewsCount: number;
  createdAt: string;
  category: { name: string };
  _count: { applications: number };
}

export default function RecruiterJobsPage() {
  const [jobs, setJobs] = useState<JobRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/recruiter/jobs", { cache: "no-store" });
      const data = await res.json();
      setJobs(data.jobs || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const toggleClose = async (job: JobRow) => {
    const nextStatus = job.status === "CLOSED" ? "PENDING" : "CLOSED";
    const res = await fetch(`/api/jobs/${job.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      toast.success(nextStatus === "CLOSED" ? "Job closed." : "Job reopened for review.");
      await load();
    } else {
      toast.error("Could not update job status.");
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    const res = await fetch(`/api/jobs/${deleteId}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Job deleted.");
      setDeleteId(null);
      await load();
    } else {
      toast.error("Failed to delete job.");
    }
  };

  return (
    <RecruiterLayoutShell
      title="Manage Jobs"
      subtitle="View, edit, and monitor all job listings posted by your account."
      headerAction={
        <Link href="/recruiter/jobs/new">
          <Button size="sm"><PlusCircle className="h-4 w-4" /> Post New Job</Button>
        </Link>
      }
    >
      {loading ? (
        <Skeleton className="h-72" />
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="h-6 w-6" />}
          title="No jobs posted yet"
          description="Create your first job listing to start receiving qualified applications."
          action={<Link href="/recruiter/jobs/new"><Button>Post a Job</Button></Link>}
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3.5 text-left font-bold">Job Title</th>
                  <th className="px-4 py-3.5 text-left font-bold">Status</th>
                  <th className="px-4 py-3.5 text-left font-bold">Applicants</th>
                  <th className="px-4 py-3.5 text-left font-bold">Views</th>
                  <th className="px-4 py-3.5 text-left font-bold">Posted</th>
                  <th className="px-5 py-3.5 text-right font-bold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {jobs.map((job) => (
                  <tr key={job.id} className="hover:bg-slate-50/80">
                    <td className="px-5 py-4">
                      <Link href={`/jobs/${job.slug}`} className="font-bold text-[#0B1F3A] hover:text-blue-700">
                        {job.title}
                      </Link>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {job.category.name} · {JOB_TYPE_LABELS[job.jobType]} · {job.location}
                      </p>
                      {job.rejectionReason && (
                        <p className="text-xs text-rose-600 mt-1">Reason: {job.rejectionReason}</p>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${JOB_STATUS_STYLES[job.status]}`}>
                        {JOB_STATUS_LABELS[job.status]}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <Link href={`/recruiter/jobs/${job.id}/applications`} className="inline-flex items-center gap-1.5 font-semibold text-blue-700 hover:underline">
                        <Users className="h-3.5 w-3.5" /> {job._count.applications}
                      </Link>
                    </td>
                    <td className="px-4 py-4 text-slate-600">
                      <span className="inline-flex items-center gap-1"><Eye className="h-3.5 w-3.5 text-slate-400" /> {job.viewsCount}</span>
                    </td>
                    <td className="px-4 py-4 text-xs text-slate-500">{timeAgo(job.createdAt)}</td>
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        {job.status === "APPROVED" || job.status === "CLOSED" ? (
                          <Button variant="outline" size="sm" onClick={() => toggleClose(job)}>
                            {job.status === "CLOSED" ? "Reopen" : "Close"}
                          </Button>
                        ) : null}
                        <Link href={`/recruiter/jobs/${job.id}/edit`}>
                          <Button variant="ghost" size="sm" title="Edit job"><Pencil className="h-4 w-4" /></Button>
                        </Link>
                        <Button variant="ghost" size="sm" title="Delete job" className="text-rose-600 hover:bg-rose-50" onClick={() => setDeleteId(job.id)}>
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

      <ConfirmDialog
        open={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete Job Listing"
        message="Deleting this job will also remove all associated applications. This action cannot be undone."
        confirmLabel="Delete Job"
      />
    </RecruiterLayoutShell>
  );
}
