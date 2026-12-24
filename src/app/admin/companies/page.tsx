"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ShieldCheck, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AdminLayoutShell } from "@/components/layout/AdminShell";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/Modal";
import { Avatar, Badge, Card, Skeleton } from "@/components/ui/Primitives";

interface CompanyRow {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string | null;
  industry?: string | null;
  location?: string | null;
  isVerified: boolean;
  isFeatured: boolean;
  owner: { name: string; email: string };
  _count: { jobs: number; recruiters: number };
}

export default function AdminCompaniesPage() {
  const [companies, setCompanies] = useState<CompanyRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/companies", { cache: "no-store" });
      const d = await res.json();
      setCompanies(d.companies || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const update = async (id: string, data: Record<string, boolean>, msg: string) => {
    const res = await fetch("/api/admin/companies", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...data }),
    });
    if (res.ok) {
      toast.success(msg);
      await load();
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    await fetch(`/api/admin/companies?id=${deleteId}`, { method: "DELETE" });
    toast.success("Company deleted.");
    setDeleteId(null);
    await load();
  };

  return (
    <AdminLayoutShell title="Manage Companies" subtitle="Verify employer profiles, feature top companies, or remove accounts.">
      {loading ? <Skeleton className="h-72" /> : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5 text-left font-bold">Company</th>
                  <th className="px-4 py-3.5 text-left font-bold">Owner</th>
                  <th className="px-4 py-3.5 text-left font-bold">Jobs</th>
                  <th className="px-4 py-3.5 text-left font-bold">Status</th>
                  <th className="px-5 py-3.5 text-right font-bold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {companies.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <Avatar src={c.logoUrl} name={c.name} size="md" />
                        <div>
                          <Link href={`/companies/${c.slug}`} className="font-bold text-[#0B1F3A] hover:text-blue-700">{c.name}</Link>
                          <p className="text-xs text-slate-500">{c.industry || "General"} · {c.location || "Global"}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">{c.owner.name}<br /><span className="text-slate-400">{c.owner.email}</span></td>
                    <td className="px-4 py-3.5 font-semibold text-slate-700">{c._count.jobs}</td>
                    <td className="px-4 py-3.5">
                      <Badge variant={c.isVerified ? "success" : "warning"}>{c.isVerified ? "Verified" : "Unverified"}</Badge>
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <Button size="sm" variant="outline" onClick={() => update(c.id, { isVerified: !c.isVerified }, c.isVerified ? "Verification removed." : "Company verified!")}>
                          <ShieldCheck className="h-3.5 w-3.5" /> {c.isVerified ? "Unverify" : "Verify"}
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => update(c.id, { isFeatured: !c.isFeatured }, "Updated featured status.")}>
                          <Star className={`h-4 w-4 ${c.isFeatured ? "fill-amber-400 text-amber-500" : "text-slate-400"}`} />
                        </Button>
                        <Button size="sm" variant="ghost" className="text-rose-600 hover:bg-rose-50" onClick={() => setDeleteId(c.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      <ConfirmDialog open={Boolean(deleteId)} onClose={() => setDeleteId(null)} onConfirm={handleDelete} title="Delete Company" message="Deleting a company also deletes its job listings. Continue?" confirmLabel="Delete" />
    </AdminLayoutShell>
  );
}
