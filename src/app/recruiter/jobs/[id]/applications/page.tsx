"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { RecruiterLayoutShell } from "@/components/layout/RecruiterShell";
import { ApplicationsManager } from "@/components/recruiter/ApplicationsManager";
import { Button } from "@/components/ui/Button";

export default function JobApplicationsPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <RecruiterLayoutShell
      title="Job Applicants"
      subtitle="Manage candidates who applied to this position."
      headerAction={
        <Link href="/recruiter/jobs">
          <Button variant="outline" size="sm"><ArrowLeft className="h-4 w-4" /> Back to Jobs</Button>
        </Link>
      }
    >
      <ApplicationsManager fixedJobId={id} />
    </RecruiterLayoutShell>
  );
}
