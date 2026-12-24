"use client";

import React, { useEffect, useState } from "react";
import { Camera, Lock, Save } from "lucide-react";
import { toast } from "sonner";
import { RecruiterLayoutShell } from "@/components/layout/RecruiterShell";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/Input";
import { Avatar, Card, Skeleton } from "@/components/ui/Primitives";
import { useAuth } from "@/components/providers/AuthProvider";

export default function RecruiterProfilePage() {
  const { refresh } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", jobTitle: "", phone: "", department: "" });
  const [passwords, setPasswords] = useState({ currentPassword: "", newPassword: "" });

  useEffect(() => {
    fetch("/api/recruiter/profile", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        setAvatarUrl(d.user?.avatarUrl || null);
        setForm({
          name: d.user?.name || "",
          jobTitle: d.profile?.jobTitle || "",
          phone: d.profile?.phone || "",
          department: d.profile?.department || "",
        });
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/recruiter/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error("Could not update profile.");
      await refresh();
      toast.success("Profile updated!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setSaving(false);
    }
  };

  const handleAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("avatar", file);
    const res = await fetch("/api/upload/avatar", { method: "POST", body: fd });
    const data = await res.json();
    if (res.ok) {
      setAvatarUrl(data.avatarUrl);
      await refresh();
      toast.success("Photo updated!");
    } else {
      toast.error(data.error || "Upload failed");
    }
  };

  const handlePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/auth/change-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(passwords),
    });
    const d = await res.json();
    if (res.ok) {
      toast.success(d.message);
      setPasswords({ currentPassword: "", newPassword: "" });
    } else {
      toast.error(d.error || "Could not change password.");
    }
  };

  return (
    <RecruiterLayoutShell title="My Recruiter Account" subtitle="Manage your personal contact information and password.">
      {loading ? <Skeleton className="h-96" /> : (
        <div className="space-y-6">
          <Card className="p-6 flex items-center gap-5">
            <div className="relative">
              <Avatar src={avatarUrl} name={form.name} size="xl" />
              <label className="absolute -bottom-1.5 -right-1.5 flex h-8 w-8 items-center justify-center rounded-xl bg-blue-600 text-white shadow cursor-pointer">
                <Camera className="h-4 w-4" />
                <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handleAvatar} />
              </label>
            </div>
            <div>
              <h2 className="text-base font-bold text-[#0B1F3A]">{form.name}</h2>
              <p className="text-xs text-slate-500">{form.jobTitle || "Recruiter"}</p>
            </div>
          </Card>

          <Card className="p-6">
            <form onSubmit={handleSave} className="grid sm:grid-cols-2 gap-4">
              <div><Label required>Full Name</Label><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div><Label>Job Title</Label><Input value={form.jobTitle} onChange={(e) => setForm({ ...form, jobTitle: e.target.value })} /></div>
              <div><Label>Department</Label><Input value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} /></div>
              <div><Label>Phone</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
              <div className="sm:col-span-2 flex justify-end">
                <Button type="submit" loading={saving}><Save className="h-4 w-4" /> Save Account</Button>
              </div>
            </form>
          </Card>

          <Card className="p-6">
            <h2 className="text-base font-bold text-[#0B1F3A] mb-4 flex items-center gap-2">
              <Lock className="h-4 w-4 text-blue-600" /> Change Password
            </h2>
            <form onSubmit={handlePassword} className="grid md:grid-cols-3 gap-4 items-end">
              <div><Label required>Current Password</Label><Input type="password" required value={passwords.currentPassword} onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })} /></div>
              <div><Label required>New Password</Label><Input type="password" required minLength={8} value={passwords.newPassword} onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })} /></div>
              <Button type="submit" variant="navy">Update Password</Button>
            </form>
          </Card>
        </div>
      )}
    </RecruiterLayoutShell>
  );
}
