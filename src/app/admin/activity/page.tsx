"use client";

import React, { useEffect, useState } from "react";
import { AdminLayoutShell } from "@/components/layout/AdminShell";
import { Badge, Card, Skeleton } from "@/components/ui/Primitives";
import { timeAgo } from "@/lib/utils";

interface LogRow {
  id: string;
  action: string;
  entityType: string;
  details?: string | null;
  createdAt: string;
  actor?: { name: string; email: string; role: string } | null;
}

export default function AdminActivityPage() {
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/activity", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setLogs(d.logs || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AdminLayoutShell title="Platform Activity Log" subtitle="Chronological audit trail of key platform events.">
      {loading ? <Skeleton className="h-72" /> : (
        <Card className="divide-y divide-slate-100 overflow-hidden">
          {logs.map((l) => (
            <div key={l.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant="blue">{l.action.replace(/_/g, " ")}</Badge>
                  <span className="text-xs font-semibold text-slate-500">{l.entityType}</span>
                </div>
                <p className="text-sm text-[#0B1F3A] mt-1">{l.details || "Action recorded."}</p>
                {l.actor && <p className="text-xs text-slate-400 mt-0.5">Actor: {l.actor.name} ({l.actor.role})</p>}
              </div>
              <span className="text-xs text-slate-400 shrink-0">{timeAgo(l.createdAt)}</span>
            </div>
          ))}
        </Card>
      )}
    </AdminLayoutShell>
  );
}
