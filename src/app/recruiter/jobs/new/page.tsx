"use client";

import { RecruiterLayoutShell } from "@/components/layout/RecruiterShell";
import { JobForm } from "@/components/recruiter/JobForm";

export default function NewJobPage() {
  return (
    <RecruiterLayoutShell title="Post a New Job" subtitle="Complete the details below. Listings go live once approved by admin.">
      <JobForm />
    </RecruiterLayoutShell>
  );
}
