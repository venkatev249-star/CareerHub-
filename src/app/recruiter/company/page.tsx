"use client";

import React, { useEffect, useState } from "react";
import { Camera, Save } from "lucide-react";
import { toast } from "sonner";
import { RecruiterLayoutShell } from "@/components/layout/RecruiterShell";
import { Button } from "@/components/ui/Button";
import { Input, Label, Select, Textarea } from "@/components/ui/Input";
import { Avatar, Card, Skeleton } from "@/components/ui/Primitives";
import { COMPANY_SIZES } from "@/lib/constants";

export default function RecruiterCompanyPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "",
    industry: "",
    companySize: "51-200",
    website: "",
    location: "",
    foundedYear: "",
    email: "",
    phone: "",
    linkedinUrl: "",
    description: "",
  });

  useEffect(() => {
    fetch("/api/recruiter/company", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        const c = d.company;
        if (c) {
          setLogoUrl(c.logoUrl || null);
          setForm({
            name: c.name || "",
            industry: c.industry || "",
            companySize: c.companySize || "51-200",
            website: c.website || "",
            location: c.location || "",
            foundedYear: c.foundedYear ? String(c.foundedYear) : "",
            email: c.email || "",
            phone: c.phone || "",
            linkedinUrl: c.linkedinUrl || "",
            description: c.description || "",
          });
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/recruiter/company", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          foundedYear: form.foundedYear ? Number(form.foundedYear) : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      toast.success("Company profile saved!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save company.");
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("logo", file);
      const res = await fetch("/api/recruiter/company", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Logo upload failed");
      setLogoUrl(data.logoUrl);
      toast.success("Company logo updated!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  return (
    <RecruiterLayoutShell title="Company Profile" subtitle="Manage your employer brand displayed across job listings.">
      {loading ? (
        <Skeleton className="h-[480px]" />
      ) : (
        <div className="space-y-6">
          <Card className="p-6 flex items-center gap-5">
            <div className="relative">
              <Avatar src={logoUrl} name={form.name || "CO"} size="xl" />
              <label className="absolute -bottom-1.5 -right-1.5 flex h-8 w-8 items-center justify-center rounded-xl bg-blue-600 text-white shadow cursor-pointer hover:bg-blue-700">
                <Camera className="h-4 w-4" />
                <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handleLogoUpload} disabled={uploading} />
              </label>
            </div>
            <div>
              <h2 className="text-base font-bold text-[#0B1F3A]">Company Logo</h2>
              <p className="text-xs text-slate-500">PNG, JPG, or WEBP up to 2 MB. Save company info first if creating new.</p>
            </div>
          </Card>

          <form onSubmit={handleSave}>
            <Card className="p-6 sm:p-8 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div><Label required>Company Name</Label><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
                <div><Label>Industry</Label><Input value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} placeholder="e.g., Cloud Software, FinTech" /></div>
                <div>
                  <Label>Company Size</Label>
                  <Select value={form.companySize} onChange={(e) => setForm({ ...form, companySize: e.target.value })}>
                    {COMPANY_SIZES.map((s) => <option key={s} value={s}>{s} employees</option>)}
                  </Select>
                </div>
                <div><Label>Headquarters Location</Label><Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="San Francisco, CA" /></div>
                <div><Label>Website</Label><Input value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} placeholder="https://company.com" /></div>
                <div><Label>Founded Year</Label><Input type="number" min="1800" max="2030" value={form.foundedYear} onChange={(e) => setForm({ ...form, foundedYear: e.target.value })} /></div>
                <div><Label>Careers Email</Label><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
                <div><Label>Phone</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
                <div className="md:col-span-2"><Label>LinkedIn URL</Label><Input value={form.linkedinUrl} onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })} /></div>
                <div className="md:col-span-2"><Label>About Company</Label><Textarea rows={5} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Share your mission, culture, and what makes your team unique..." /></div>
              </div>
              <div className="flex justify-end">
                <Button type="submit" size="lg" loading={saving}><Save className="h-4 w-4" /> Save Company Profile</Button>
              </div>
            </Card>
          </form>
        </div>
      )}
    </RecruiterLayoutShell>
  );
}
