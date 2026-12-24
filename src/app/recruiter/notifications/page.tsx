"use client";

import { RecruiterLayoutShell } from "@/components/layout/RecruiterShell";
import { NotificationsCenter } from "@/components/dashboard/NotificationsCenter";

export default function RecruiterNotificationsPage() {
  return (
    <RecruiterLayoutShell title="Notifications" subtitle="Alerts for new applications and job approval status.">
      <NotificationsCenter />
    </RecruiterLayoutShell>
  );
}
