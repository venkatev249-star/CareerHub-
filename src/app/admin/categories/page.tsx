"use client";

import React, { useCallback, useEffect, useState } from "react";
import { FolderKanban, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AdminLayoutShell } from "@/components/layout/AdminShell";
import { Button } from "@/components/ui/Button";
import { Input, Label, Select } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Badge, Card, Skeleton } from "@/components/ui/Primitives";

interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  icon: string;
  description?: string | null;
  _count: { jobs: number };
}

const ICONS = [
  "Code2",
  "BrainCircuit",
  "Globe",
  "BarChart3",
  "Terminal",
  "Smartphone",
  "Cloud",
  "Shield",
  "Palette",
  "CheckSquare",
  "Database",
  "TrendingUp",
  "Landmark",
  "Handshake",
  "Users",
  "Headphones",
  "Settings",
  "Briefcase",
];

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ name: "", description: "", icon: "Briefcase" });
  const [editing, setEditing] = useState<CategoryRow | null>(null);
  const [editForm, setEditForm] = useState({ name: "", description: "", icon: "Briefcase" });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/categories", { cache: "no-store" });
      const d = await res.json();
      setCategories(d.categories || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const d = await res.json();
    if (res.ok) {
      toast.success("Category created!");
      setForm({ name: "", description: "", icon: "Briefcase" });
      await load();
    } else {
      toast.error(d.error || "Could not create category.");
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const res = await fetch("/api/admin/categories", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: editing.id, ...editForm }),
    });
    const d = await res.json();
    if (res.ok) {
      toast.success("Category updated!");
      setEditing(null);
      await load();
    } else {
      toast.error(d.error || "Update failed.");
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/admin/categories?id=${id}`, { method: "DELETE" });
    const d = await res.json();
    if (res.ok) {
      toast.success("Category deleted.");
      await load();
    } else {
      toast.error(d.error || "Could not delete category.");
    }
  };

  return (
    <AdminLayoutShell title="Manage Job Categories" subtitle="Organize job listings across departments and industries.">
      <div className="space-y-6">
        <Card className="p-6">
          <h2 className="text-base font-bold text-[#0B1F3A] mb-4">Add New Category</h2>
          <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-[1fr_1.4fr_160px_auto] gap-3 items-end">
            <div><Label required>Category Name</Label><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g., Cybersecurity" /></div>
            <div><Label>Description</Label><Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Short description" /></div>
            <div>
              <Label>Icon</Label>
              <Select value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })}>
                {ICONS.map((ic) => <option key={ic} value={ic}>{ic}</option>)}
              </Select>
            </div>
            <Button type="submit"><Plus className="h-4 w-4" /> Add</Button>
          </form>
        </Card>

        {loading ? <Skeleton className="h-64" /> : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {categories.map((cat) => (
              <Card key={cat.id} className="p-5 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F2FF] text-blue-700">
                        <FolderKanban className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-[#0B1F3A]">{cat.name}</h3>
                        <p className="text-[11px] text-slate-400">/{cat.slug}</p>
                      </div>
                    </div>
                    <Badge variant="blue">{cat._count.jobs} jobs</Badge>
                  </div>
                  {cat.description && <p className="mt-3 text-xs text-slate-600">{cat.description}</p>}
                </div>
                <div className="flex justify-end gap-1 pt-2 border-t border-slate-100">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setEditing(cat);
                      setEditForm({ name: cat.name, description: cat.description || "", icon: cat.icon });
                    }}
                  >
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </Button>
                  <Button size="sm" variant="ghost" className="text-rose-600 hover:bg-rose-50" onClick={() => handleDelete(cat.id)}>
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title="Edit Category">
        <form onSubmit={handleUpdate} className="space-y-4">
          <div><Label required>Category Name</Label><Input required value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} /></div>
          <div><Label>Description</Label><Input value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} /></div>
          <div>
            <Label>Icon</Label>
            <Select value={editForm.icon} onChange={(e) => setEditForm({ ...editForm, icon: e.target.value })}>
              {ICONS.map((ic) => <option key={ic} value={ic}>{ic}</option>)}
            </Select>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            <Button type="submit">Save Changes</Button>
          </div>
        </form>
      </Modal>
    </AdminLayoutShell>
  );
}
