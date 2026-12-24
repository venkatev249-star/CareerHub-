"use client";

import React, { useEffect, useState } from "react";
import { Camera, Save, Lock } from "lucide-react";
import { toast } from "sonner";
import { CandidateLayoutShell } from "@/components/layout/CandidateShell";
import { Button } from "@/components/ui/Button";
import { Input, Label, Textarea } from "@/components/ui/Input";
import { Avatar, Card, Skeleton } from "@/components/ui/Primitives";
import { useAuth } from "@/components/providers/AuthProvider";

export default function CandidateProfilePage() {
  const { refresh } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: "",
    headline: "",
    bio: "",
    phone: "",
    location: "",
    website: "",
    linkedinUrl: "",
    githubUrl: "",
    currentTitle: "",
    yearsExperience: 0,
    expectedSalaryMin: "",
    expectedSalaryMax: "",
    preferredJobTypes: "",
    preferredLocations: "",
    preferredCategories: "",
    isOpenToWork: true,
  });

  const [passwords, setPasswords] = useState({ currentPassword: "", newPassword: "" });
  const [changingPw, setChangingPw] = useState(false);

  useEffect(() => {
    fetch("/api/candidate/profile", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        setAvatarUrl(data.user?.avatarUrl || null);
        const p = data.profile || {};
        setForm({
          name: data.user?.name || "",
          headline: p.headline || "",
          bio: p.bio || "",
          phone: p.phone || "",
          location: p.location || "",
          website: p.website || "",
          linkedinUrl: p.linkedinUrl || "",
          githubUrl: p.githubUrl || "",
          currentTitle: p.currentTitle || "",
          yearsExperience: p.yearsExperience || 0,
          expectedSalaryMin: p.expectedSalaryMin ? String(p.expectedSalaryMin) : "",
          expectedSalaryMax: p.expectedSalaryMax ? String(p.expectedSalaryMax) : "",
          preferredJobTypes: (p.preferredJobTypes || []).join(", "),
          preferredLocations: (p.preferredLocations || []).join(", "),
          preferredCategories: (p.preferredCategories || []).join(", "),
          isOpenToWork: Boolean(p.isOpenToWork),
        });
      })
      .finally(() => setLoading(false));
  }, []);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("avatar", file);
      const res = await fetch("/api/upload/avatar", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      setAvatarUrl(data.avatarUrl);
      await refresh();
      toast.success("Profile photo updated!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const splitList = (s: string) => s.split(",").map((v) => v.trim()).filter(Boolean);
      const res = await fetch("/api/candidate/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          headline: form.headline || null,
          bio: form.bio || null,
          phone: form.phone || null,
          location: form.location || null,
          website: form.website || null,
          linkedinUrl: form.linkedinUrl || null,
          githubUrl: form.githubUrl || null,
          currentTitle: form.currentTitle || null,
          yearsExperience: Number(form.yearsExperience || 0),
          expectedSalaryMin: form.expectedSalaryMin ? Number(form.expectedSalaryMin) : null,
          expectedSalaryMax: form.expectedSalaryMax ? Number(form.expectedSalaryMax) : null,
          preferredJobTypes: splitList(form.preferredJobTypes),
          preferredLocations: splitList(form.preferredLocations),
          preferredCategories: splitList(form.preferredCategories),
          isOpenToWork: form.isOpenToWork,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      await refresh();
      toast.success("Profile saved successfully!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save profile.");
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setChangingPw(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(passwords),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not change password.");
      toast.success(data.message);
      setPasswords({ currentPassword: "", newPassword: "" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update password.");
    } finally {
      setChangingPw(false);
    }
  };

  return (
    <CandidateLayoutShell title="Profile & Job Preferences" subtitle="Keep your personal information up to date for recruiters.">
      {loading ? (
        <Skeleton className="h-[520px] w-full" />
      ) : (
        <div className="space-y-6">
          <Card className="p-6 flex flex-col sm:flex-row items-center gap-5">
            <div className="relative">
              <Avatar src={avatarUrl} name={form.name} size="xl" />
              <label className="absolute -bottom-1.5 -right-1.5 flex h-8 w-8 items-center justify-center rounded-xl bg-blue-600 text-white shadow cursor-pointer hover:bg-blue-700">
                <Camera className="h-4 w-4" />
                <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handleAvatarUpload} disabled={uploading} />
              </label>
            </div>
            <div>
              <h2 className="text-base font-bold text-[#0B1F3A]">Profile Photo</h2>
              <p className="text-xs text-slate-500 mt-0.5">Upload a clear PNG, JPG, or WEBP headshot (max 2 MB).</p>
              {uploading && <p className="text-xs font-semibold text-blue-600 mt-1">Uploading photo...</p>}
            </div>
          </Card>

          <form onSubmit={handleSave}>
            <Card className="p-6 space-y-6">
              <div>
                <h2 className="text-base font-bold text-[#0B1F3A] mb-4">Personal Information</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label required>Full Name</Label>
                    <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                  </div>
                  <div>
                    <Label>Current Job Title</Label>
                    <Input value={form.currentTitle} onChange={(e) => setForm({ ...form, currentTitle: e.target.value })} placeholder="e.g., Full-Stack Engineer" />
                  </div>
                  <div className="md:col-span-2">
                    <Label>Professional Headline</Label>
                    <Input value={form.headline} onChange={(e) => setForm({ ...form, headline: e.target.value })} placeholder="Senior Engineer · TypeScript, React & PostgreSQL" />
                  </div>
                  <div>
                    <Label>Phone Number</Label>
                    <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+1 (555) 123-4567" />
                  </div>
                  <div>
                    <Label>Location</Label>
                    <Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="San Francisco, CA" />
                  </div>
                  <div>
                    <Label>Years of Experience</Label>
                    <Input type="number" min="0" max="60" value={form.yearsExperience} onChange={(e) => setForm({ ...form, yearsExperience: Number(e.target.value) })} />
                  </div>
                  <div>
                    <Label>Portfolio / Website</Label>
                    <Input value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} placeholder="https://yoursite.com" />
                  </div>
                  <div>
                    <Label>LinkedIn URL</Label>
                    <Input value={form.linkedinUrl} onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })} placeholder="https://linkedin.com/in/..." />
                  </div>
                  <div>
                    <Label>GitHub URL</Label>
                    <Input value={form.githubUrl} onChange={(e) => setForm({ ...form, githubUrl: e.target.value })} placeholder="https://github.com/..." />
                  </div>
                  <div className="md:col-span-2">
                    <Label>About / Bio</Label>
                    <Textarea rows={4} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} placeholder="Summarize your experience, strengths, and career goals..." />
                  </div>
                </div>
              </div>

              <div className="pt-5 border-t border-slate-100">
                <h2 className="text-base font-bold text-[#0B1F3A] mb-4">Job Preferences</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label>Expected Salary Min (USD/yr)</Label>
                    <Input type="number" min="0" value={form.expectedSalaryMin} onChange={(e) => setForm({ ...form, expectedSalaryMin: e.target.value })} placeholder="100000" />
                  </div>
                  <div>
                    <Label>Expected Salary Max (USD/yr)</Label>
                    <Input type="number" min="0" value={form.expectedSalaryMax} onChange={(e) => setForm({ ...form, expectedSalaryMax: e.target.value })} placeholder="150000" />
                  </div>
                  <div>
                    <Label>Preferred Job Types (comma-separated)</Label>
                    <Input value={form.preferredJobTypes} onChange={(e) => setForm({ ...form, preferredJobTypes: e.target.value })} placeholder="FULL_TIME, REMOTE" />
                  </div>
                  <div>
                    <Label>Preferred Locations (comma-separated)</Label>
                    <Input value={form.preferredLocations} onChange={(e) => setForm({ ...form, preferredLocations: e.target.value })} placeholder="Remote, San Francisco, New York" />
                  </div>
                  <div className="md:col-span-2">
                    <Label>Preferred Categories (comma-separated)</Label>
                    <Input value={form.preferredCategories} onChange={(e) => setForm({ ...form, preferredCategories: e.target.value })} placeholder="Software Engineering, Data & AI" />
                  </div>
                  <div className="md:col-span-2">
                    <label className="flex items-center gap-2.5 text-sm font-semibold text-[#0B1F3A] cursor-pointer">
                      <input type="checkbox" checked={form.isOpenToWork} onChange={(e) => setForm({ ...form, isOpenToWork: e.target.checked })} className="h-4 w-4 rounded border-slate-300 text-blue-600" />
                      Open to new job opportunities
                    </label>
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <Button type="submit" size="lg" loading={saving}>
                  <Save className="h-4 w-4" /> Save Profile Changes
                </Button>
              </div>
            </Card>
          </form>

          <Card className="p-6">
            <h2 className="text-base font-bold text-[#0B1F3A] mb-4 flex items-center gap-2">
              <Lock className="h-4 w-4 text-blue-600" /> Security & Password
            </h2>
            <form onSubmit={handlePasswordChange} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
              <div>
                <Label required>Current Password</Label>
                <Input type="password" required value={passwords.currentPassword} onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })} />
              </div>
              <div>
                <Label required>New Password</Label>
                <Input type="password" required minLength={8} value={passwords.newPassword} onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })} placeholder="Min 8 chars, letters & numbers" />
              </div>
              <Button type="submit" variant="navy" loading={changingPw}>Update Password</Button>
            </form>
          </Card>
        </div>
      )}
    </CandidateLayoutShell>
  );
}
