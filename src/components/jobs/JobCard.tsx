"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bookmark, CheckCircle2, Clock, DollarSign, MapPin, ShieldCheck, Briefcase } from "lucide-react";
import { toast } from "sonner";
import { Avatar, Badge } from "@/components/ui/Primitives";
import { EXPERIENCE_LEVEL_LABELS, JOB_TYPE_LABELS } from "@/lib/constants";
import { formatSalary, timeAgo, cn } from "@/lib/utils";
import { useAuth } from "@/components/providers/AuthProvider";
import type { ExperienceLevel, JobType } from "@prisma/client";

export interface JobCardData {
  id: string;
  title: string;
  slug: string;
  location: string;
  isRemote: boolean;
  jobType: JobType;
  experienceLevel: ExperienceLevel;
  salaryMin?: number | null;
  salaryMax?: number | null;
  salaryCurrency?: string;
  showSalary?: boolean;
  skillsRequired?: string[];
  isFeatured?: boolean;
  createdAt: string | Date;
  isSaved?: boolean;
  hasApplied?: boolean;
  company: {
    id: string;
    name: string;
    slug: string;
    logoUrl?: string | null;
    isVerified?: boolean;
  };
  category?: { id: string; name: string; slug?: string } | null;
}

export function JobCard({
  job,
  onSaveToggle,
}: {
  job: JobCardData;
  onSaveToggle?: (jobId: string, saved: boolean) => void;
}) {
  const { user } = useAuth();
  const router = useRouter();
  const [saved, setSaved] = useState(Boolean(job.isSaved));
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      toast.info("Please sign in to save jobs.");
      router.push(`/login?next=/jobs/${job.slug}`);
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/saved-jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId: job.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update saved job");
      setSaved(data.saved);
      onSaveToggle?.(job.id, data.saved);
      toast.success(data.saved ? "Job saved to your dashboard." : "Removed from saved jobs.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save job.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Link
      href={`/jobs/${job.slug}`}
      className={cn(
        "group block rounded-2xl border bg-white p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-blue-950/5",
        job.isFeatured ? "border-blue-200/90" : "border-slate-200/90 hover:border-blue-300"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3.5 min-w-0">
          <Avatar src={job.company.logoUrl} name={job.company.name} size="lg" />
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base font-bold text-[#0B1F3A] group-hover:text-blue-700 transition-colors truncate">
                {job.title}
              </h3>
              {job.isFeatured && <Badge variant="blue">Featured</Badge>}
              {job.hasApplied && (
                <Badge variant="success">
                  <CheckCircle2 className="h-3 w-3" />
                  Applied
                </Badge>
              )}
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-sm font-medium text-slate-600">
              <span>{job.company.name}</span>
              {job.company.isVerified && (
                <ShieldCheck className="h-4 w-4 text-blue-600 shrink-0" aria-label="Verified company" />
              )}
            </div>
          </div>
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          aria-label={saved ? "Unsave job" : "Save job"}
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-colors",
            saved
              ? "border-blue-200 bg-[#E8F2FF] text-blue-700"
              : "border-slate-200 bg-white text-slate-400 hover:border-blue-300 hover:text-blue-600"
          )}
        >
          <Bookmark className={cn("h-4 w-4", saved && "fill-current")} />
        </button>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5 text-slate-400" />
          {job.location}
          {job.isRemote && <span className="text-blue-600 font-semibold">(Remote)</span>}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Briefcase className="h-3.5 w-3.5 text-slate-400" />
          {JOB_TYPE_LABELS[job.jobType]} · {EXPERIENCE_LEVEL_LABELS[job.experienceLevel]}
        </span>
        <span className="inline-flex items-center gap-1.5 text-[#0B1F3A] font-semibold">
          <DollarSign className="h-3.5 w-3.5 text-emerald-600" />
          {formatSalary(job.salaryMin, job.salaryMax, job.salaryCurrency, job.showSalary)}
        </span>
      </div>

      {job.skillsRequired && job.skillsRequired.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {job.skillsRequired.slice(0, 4).map((skill) => (
            <span
              key={skill}
              className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600"
            >
              {skill}
            </span>
          ))}
          {job.skillsRequired.length > 4 && (
            <span className="rounded-lg bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-400">
              +{job.skillsRequired.length - 4}
            </span>
          )}
        </div>
      )}

      <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
        <span className="inline-flex items-center gap-1">
          <Clock className="h-3.5 w-3.5" />
          {timeAgo(job.createdAt)}
        </span>
        <span className="font-semibold text-blue-600 group-hover:translate-x-0.5 transition-transform">
          View Details →
        </span>
      </div>
    </Link>
  );
}
