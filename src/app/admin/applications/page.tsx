"use client";

import React, { useEffect, useState } from "react";
import { AdminLayoutShell } from "@/components/layout/AdminShell";
import { Card, Skeleton } from "@/components/ui/Primitives";
import { APPLICATION_STATUS_LABELS, APPLICATION_STATUS_STYLES } from "@/lib/constants";
import { timeAgo } from "@/lib/utils";
import type { ApplicationStatus } from "@prisma/client";

interface Row {
  id: string;
  status: ApplicationStatus;
  appliedAt: string;
  candidate: { name: string; email: string };
  job: { title: string; company: { name: string } };
}

export default function AdminApplicationsPage() {
  const [apps, setApps] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/applications", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setApps(d.applications || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AdminLayoutShell title="All Applications" subtitle="Monitor candidate application activity across the entire platform.">
      {loading ? <Skeleton className="h-72" /> : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5 text-left font-bold">Candidate</th>
                  <th className="px-4 py-3.5 text-left font-bold">Job</th>
                  <th className="px-4 py-3.5 text-left font-bold">Company</th>
                  <th className="px-4 py-3.5 text-left font-bold">Status</th>
                  <th className="px-5 py-3.5 text-right font-bold">Applied</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {apps.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3.5"><p className="font-bold text-[#0B1F3A]">{a.candidate.name}</p><p className="text-xs text-slate-500">{a.candidate.email}</p></td>
                    <td className="px-4 py-3.5 font-medium text-slate-800">{a.job.title}</td>
                    <td className="px-4 py-3.5 text-slate-600">{a.job.company.name}</td>
                    <td className="px-4 py-3.5">
                      <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${APPLICATION_STATUS_STYLES[a.status]}`}>
                        {APPLICATION_STATUS_LABELS[a.status]}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right text-xs text-slate-500">{timeAgo(a.appliedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </AdminLayoutShell>
  );
}
