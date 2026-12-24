"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { RecruiterLayoutShell } from "@/components/layout/RecruiterShell";
import { JobForm, type JobFormValues } from "@/components/recruiter/JobForm";
import { Skeleton } from "@/components/ui/Primitives";

export default function EditJobPage() {
  const { id } = useParams<{ id: string }>();
  const [initialData, setInitialData] = useState<Partial<JobFormValues> | null>(null);

  useEffect(() => {
    fetch(`/api/jobs/${id}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        const j = d.job;
        if (!j) return;
        setInitialData({
          title: j.title,
          categoryId: j.categoryId,
          description: j.description,
          responsibilities: j.responsibilities || "",
          requirements: j.requirements || "",
          benefits: j.benefits || "",
          location: j.location,
          isRemote: j.isRemote,
          jobType: j.jobType,
          experienceLevel: j.experienceLevel,
          salaryMin: j.salaryMin ? String(j.salaryMin) : "",
          salaryMax: j.salaryMax ? String(j.salaryMax) : "",
          salaryCurrency: j.salaryCurrency || "USD",
          showSalary: j.showSalary,
          skillsRequired: (j.skillsRequired || []).join(", "),
          openings: j.openings || 1,
          applicationDeadline: j.applicationDeadline ? new Date(j.applicationDeadline).toISOString().slice(0, 10) : "",
          status: j.status,
        });
      });
  }, [id]);

  return (
    <RecruiterLayoutShell title="Edit Job Listing" subtitle="Update role requirements, compensation, or deadlines.">
      {initialData ? <JobForm jobId={id} initialData={initialData} /> : <Skeleton className="h-[540px]" />}
    </RecruiterLayoutShell>
  );
}
