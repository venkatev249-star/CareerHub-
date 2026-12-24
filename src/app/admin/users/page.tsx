"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Ban, CheckCircle2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AdminLayoutShell } from "@/components/layout/AdminShell";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { ConfirmDialog } from "@/components/ui/Modal";
import { Avatar, Badge, Card, Skeleton } from "@/components/ui/Primitives";
import { ROLE_LABELS } from "@/lib/constants";
import type { UserRole } from "@prisma/client";

interface UserRow {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl?: string | null;
  isActive: boolean;
  createdAt: string;
  _count: { applications: number; postedJobs: number };
  recruiterProfile?: { company?: { name: string } | null } | null;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [role, setRole] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (role) params.set("role", role);
    try {
      const res = await fetch(`/api/admin/users?${params.toString()}`, { cache: "no-store" });
      const data = await res.json();
      setUsers(data.users || []);
    } finally {
      setLoading(false);
    }
  }, [q, role]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  const toggleActive = async (u: UserRow) => {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: u.id, isActive: !u.isActive }),
    });
    const d = await res.json();
    if (res.ok) {
      toast.success(`User ${!u.isActive ? "activated" : "deactivated"}.`);
      await load();
    } else {
      toast.error(d.error || "Update failed.");
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    const res = await fetch(`/api/admin/users?id=${deleteId}`, { method: "DELETE" });
    const d = await res.json();
    if (res.ok) {
      toast.success("User deleted.");
      setDeleteId(null);
      await load();
    } else {
      toast.error(d.error || "Delete failed.");
    }
  };

  return (
    <AdminLayoutShell title="Manage Users" subtitle="Control candidate, recruiter, and administrator accounts.">
      <div className="space-y-4">
        <Card className="p-4 flex flex-col sm:flex-row gap-3">
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or email..." className="flex-1" />
          <Select value={role} onChange={(e) => setRole(e.target.value)} className="sm:w-44">
            <option value="">All Roles</option>
            <option value="CANDIDATE">Candidates</option>
            <option value="RECRUITER">Recruiters</option>
            <option value="ADMIN">Admins</option>
          </Select>
        </Card>

        {loading ? <Skeleton className="h-72" /> : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5 text-left font-bold">User</th>
                    <th className="px-4 py-3.5 text-left font-bold">Role</th>
                    <th className="px-4 py-3.5 text-left font-bold">Activity</th>
                    <th className="px-4 py-3.5 text-left font-bold">Status</th>
                    <th className="px-5 py-3.5 text-right font-bold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <Avatar src={u.avatarUrl} name={u.name} size="sm" />
                          <div>
                            <p className="font-bold text-[#0B1F3A]">{u.name}</p>
                            <p className="text-xs text-slate-500">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge variant={u.role === "ADMIN" ? "navy" : u.role === "RECRUITER" ? "blue" : "default"}>
                          {ROLE_LABELS[u.role]}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        {u.role === "RECRUITER"
                          ? `${u._count.postedJobs} jobs${u.recruiterProfile?.company?.name ? ` · ${u.recruiterProfile.company.name}` : ""}`
                          : `${u._count.applications} applications`}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge variant={u.isActive ? "success" : "danger"}>{u.isActive ? "Active" : "Suspended"}</Badge>
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        {u.role !== "ADMIN" && (
                          <div className="inline-flex items-center gap-1">
                            <Button size="sm" variant="outline" onClick={() => toggleActive(u)}>
                              {u.isActive ? <><Ban className="h-3.5 w-3.5" /> Suspend</> : <><CheckCircle2 className="h-3.5 w-3.5" /> Activate</>}
                            </Button>
                            <Button size="sm" variant="ghost" className="text-rose-600 hover:bg-rose-50" onClick={() => setDeleteId(u.id)}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete User Account"
        message="This will permanently delete the user and all associated data. Are you sure?"
        confirmLabel="Delete User"
      />
    </AdminLayoutShell>
  );
}
