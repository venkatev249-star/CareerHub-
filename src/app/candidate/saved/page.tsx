"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bookmark } from "lucide-react";
import { CandidateLayoutShell } from "@/components/layout/CandidateShell";
import { JobCard, type JobCardData } from "@/components/jobs/JobCard";
import { Button } from "@/components/ui/Button";
import { EmptyState, Skeleton } from "@/components/ui/Primitives";

export default function CandidateSavedJobsPage() {
  const [jobs, setJobs] = useState<JobCardData[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/saved-jobs", { cache: "no-store" });
      const data = await res.json();
      setJobs(
        (data.savedJobs || []).map((s: { job: JobCardData; hasApplied: boolean }) => ({
          ...s.job,
          isSaved: true,
          hasApplied: s.hasApplied,
        }))
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <CandidateLayoutShell title="Saved Jobs" subtitle="Keep track of roles you want to revisit and apply to.">
      {loading ? (
        <div className="grid md:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-48" />)}
        </div>
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={<Bookmark className="h-6 w-6" />}
          title="No saved jobs yet"
          description="Tap the bookmark icon on any job listing to save it here."
          action={<Link href="/jobs"><Button>Explore Jobs</Button></Link>}
        />
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {jobs.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              onSaveToggle={(id, saved) => {
                if (!saved) setJobs((prev) => prev.filter((j) => j.id !== id));
              }}
            />
          ))}
        </div>
      )}
    </CandidateLayoutShell>
  );
}
