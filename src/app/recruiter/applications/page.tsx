"use client";

import { RecruiterLayoutShell } from "@/components/layout/RecruiterShell";
import { ApplicationsManager } from "@/components/recruiter/ApplicationsManager";

export default function RecruiterApplicationsPage() {
  return (
    <RecruiterLayoutShell title="Job Applications" subtitle="Review candidates, download resumes, shortlist, and schedule interviews.">
      <ApplicationsManager />
    </RecruiterLayoutShell>
  );
}
