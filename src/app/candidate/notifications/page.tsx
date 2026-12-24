"use client";

import { CandidateLayoutShell } from "@/components/layout/CandidateShell";
import { NotificationsCenter } from "@/components/dashboard/NotificationsCenter";

export default function CandidateNotificationsPage() {
  return (
    <CandidateLayoutShell title="Notifications" subtitle="Stay updated on application reviews and interview invitations.">
      <NotificationsCenter />
    </CandidateLayoutShell>
  );
}
