"use client";

import { RecruiterLayoutShell } from "@/components/layout/RecruiterShell";
import { ApplicationsManager } from "@/components/recruiter/ApplicationsManager";

export default function RecruiterCandidatesPage() {
  return (
    <RecruiterLayoutShell title="Candidate Talent Pool" subtitle="Search and filter candidates who have applied to your open positions.">
      <ApplicationsManager />
    </RecruiterLayoutShell>
  );
}
