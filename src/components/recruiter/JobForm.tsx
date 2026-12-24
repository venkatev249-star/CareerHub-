"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2, RefreshCw, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Input, Label, Select, Textarea } from "@/components/ui/Input";
import { Card } from "@/components/ui/Primitives";
import { EXPERIENCE_LEVEL_LABELS, JOB_TYPE_LABELS } from "@/lib/constants";

export interface JobFormValues {
  title: string;
  categoryId: string;
  description: string;
  responsibilities: string;
  requirements: string;
  benefits: string;
  location: string;
  isRemote: boolean;
  jobType: string;
  experienceLevel: string;
  salaryMin: string;
  salaryMax: string;
  salaryCurrency: string;
  showSalary: boolean;
  skillsRequired: string;
  openings: number;
  applicationDeadline: string;
  status: string;
}

export function JobForm({
  jobId,
  initialData,
}: {
  jobId?: string;
  initialData?: Partial<JobFormValues>;
}) {
  const router = useRouter();
  const [categories, setCategories] = useState<Array<{ id: string; name: string }>>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState<JobFormValues>({
    title: initialData?.title || "",
    categoryId: initialData?.categoryId || "",
    description: initialData?.description || "",
    responsibilities: initialData?.responsibilities || "",
    requirements: initialData?.requirements || "",
    benefits: initialData?.benefits || "",
    location: initialData?.location || "",
    isRemote: Boolean(initialData?.isRemote),
    jobType: initialData?.jobType || "FULL_TIME",
    experienceLevel: initialData?.experienceLevel || "MID",
    salaryMin: initialData?.salaryMin || "",
    salaryMax: initialData?.salaryMax || "",
    salaryCurrency: initialData?.salaryCurrency || "USD",
    showSalary: initialData?.showSalary ?? true,
    skillsRequired: initialData?.skillsRequired || "",
    openings: initialData?.openings || 1,
    applicationDeadline: initialData?.applicationDeadline || "",
    status: initialData?.status || "PENDING",
  });

  const loadCategories = useCallback(async () => {
    setCategoriesLoading(true);
    setCategoriesError(null);
    try {
      const res = await fetch("/api/categories", { cache: "no-store" });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Unable to load job categories from the server.");
      }
      const list: Array<{ id: string; name: string }> = Array.isArray(data?.categories)
        ? data.categories
        : [];
      setCategories(list);
      if (list.length === 0) {
        setCategoriesError(
          "No job categories are available yet. Ask an administrator to add categories or run the category seed script."
        );
      } else {
        setForm((prev) => {
          if (prev.categoryId && list.some((c) => c.id === prev.categoryId)) {
            return prev;
          }
          return { ...prev, categoryId: list[0].id };
        });
      }
    } catch (err) {
      setCategories([]);
      setCategoriesError(
        err instanceof Error
          ? err.message
          : "Failed to load job categories. Please check your connection and try again."
      );
    } finally {
      setCategoriesLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const handleSubmit = async (e: React.FormEvent, submitStatus?: "DRAFT" | "PENDING" | "CLOSED") => {
    e.preventDefault();
    if (!form.categoryId) {
      toast.error("Please select a job category before submitting.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        salaryMin: form.salaryMin ? Number(form.salaryMin) : null,
        salaryMax: form.salaryMax ? Number(form.salaryMax) : null,
        openings: Number(form.openings || 1),
        skillsRequired: form.skillsRequired
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        applicationDeadline: form.applicationDeadline || null,
        status: submitStatus || form.status,
      };

      const res = await fetch(jobId ? `/api/jobs/${jobId}` : "/api/jobs", {
        method: jobId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save job.");

      toast.success(
        jobId
          ? "Job updated successfully!"
          : submitStatus === "DRAFT"
          ? "Job saved as draft."
          : "Job submitted for review!"
      );
      router.push("/recruiter/jobs");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save job.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={(e) => handleSubmit(e)}>
      <Card className="p-6 sm:p-8 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <Label required>Job Title</Label>
            <Input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g., Senior Full-Stack Engineer"
            />
          </div>

          <div>
            <Label htmlFor="job-category" required>Category</Label>
            <div className="relative">
              <Select
                id="job-category"
                required
                disabled={categoriesLoading || categories.length === 0}
                value={categoriesLoading ? "" : form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                aria-busy={categoriesLoading}
                aria-invalid={Boolean(categoriesError)}
              >
                {categoriesLoading ? (
                  <option value="">Loading categories...</option>
                ) : categories.length === 0 ? (
                  <option value="">No categories available</option>
                ) : (
                  <>
                    <option value="">Select a category</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </>
                )}
              </Select>
              {categoriesLoading && (
                <Loader2 className="pointer-events-none absolute right-9 top-3 h-4 w-4 animate-spin text-blue-600" />
              )}
            </div>
            {categoriesError && (
              <div
                role="alert"
                className="mt-2 flex items-start justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
              >
                <span className="flex items-start gap-1.5">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{categoriesError}</span>
                </span>
                <button
                  type="button"
                  onClick={loadCategories}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-rose-200 bg-white px-2 py-1 font-semibold text-rose-700 hover:bg-rose-100 transition-colors"
                >
                  <RefreshCw className="h-3 w-3" /> Retry
                </button>
              </div>
            )}
          </div>

          <div>
            <Label required>Location</Label>
            <Input
              required
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="San Francisco, CA or Remote"
            />
          </div>

          <div>
            <Label required>Job Type</Label>
            <Select value={form.jobType} onChange={(e) => setForm({ ...form, jobType: e.target.value })}>
              {Object.entries(JOB_TYPE_LABELS).map(([k, label]) => (
                <option key={k} value={k}>{label}</option>
              ))}
            </Select>
          </div>

          <div>
            <Label required>Experience Level</Label>
            <Select value={form.experienceLevel} onChange={(e) => setForm({ ...form, experienceLevel: e.target.value })}>
              {Object.entries(EXPERIENCE_LEVEL_LABELS).map(([k, label]) => (
                <option key={k} value={k}>{label}</option>
              ))}
            </Select>
          </div>

          <div>
            <Label>Minimum Salary (Annual)</Label>
            <Input type="number" min="0" value={form.salaryMin} onChange={(e) => setForm({ ...form, salaryMin: e.target.value })} placeholder="90000" />
          </div>

          <div>
            <Label>Maximum Salary (Annual)</Label>
            <Input type="number" min="0" value={form.salaryMax} onChange={(e) => setForm({ ...form, salaryMax: e.target.value })} placeholder="135000" />
          </div>

          <div>
            <Label>Currency</Label>
            <Select value={form.salaryCurrency} onChange={(e) => setForm({ ...form, salaryCurrency: e.target.value })}>
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
              <option value="INR">INR (₹)</option>
            </Select>
          </div>

          <div>
            <Label>Number of Openings</Label>
            <Input type="number" min="1" value={form.openings} onChange={(e) => setForm({ ...form, openings: Number(e.target.value) })} />
          </div>

          <div>
            <Label>Application Deadline</Label>
            <Input type="date" value={form.applicationDeadline} onChange={(e) => setForm({ ...form, applicationDeadline: e.target.value })} />
          </div>

          <div>
            <Label>Required Skills (comma-separated)</Label>
            <Input value={form.skillsRequired} onChange={(e) => setForm({ ...form, skillsRequired: e.target.value })} placeholder="React, TypeScript, Node.js, PostgreSQL" />
          </div>

          <div className="md:col-span-2 flex flex-wrap gap-6 pt-1">
            <label className="flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
              <input type="checkbox" checked={form.isRemote} onChange={(e) => setForm({ ...form, isRemote: e.target.checked })} className="h-4 w-4 rounded border-slate-300 text-blue-600" />
              Remote friendly position
            </label>
            <label className="flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
              <input type="checkbox" checked={form.showSalary} onChange={(e) => setForm({ ...form, showSalary: e.target.checked })} className="h-4 w-4 rounded border-slate-300 text-blue-600" />
              Display salary range publicly
            </label>
          </div>

          <div className="md:col-span-2">
            <Label required>Job Description</Label>
            <Textarea required rows={5} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Describe the role, team, and impact..." />
          </div>

          <div className="md:col-span-2">
            <Label>Key Responsibilities</Label>
            <Textarea rows={4} value={form.responsibilities} onChange={(e) => setForm({ ...form, responsibilities: e.target.value })} placeholder="List main day-to-day responsibilities..." />
          </div>

          <div className="md:col-span-2">
            <Label>Requirements & Qualifications</Label>
            <Textarea rows={4} value={form.requirements} onChange={(e) => setForm({ ...form, requirements: e.target.value })} placeholder="Required experience, education, or certifications..." />
          </div>

          <div className="md:col-span-2">
            <Label>Benefits & Perks</Label>
            <Textarea rows={3} value={form.benefits} onChange={(e) => setForm({ ...form, benefits: e.target.value })} placeholder="Health coverage, equity, remote stipend, PTO..." />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-slate-100">
          <Button type="button" variant="outline" onClick={() => router.back()}>
            Cancel
          </Button>
          {!jobId && (
            <Button
              type="button"
              variant="secondary"
              loading={saving}
              disabled={categoriesLoading || categories.length === 0}
              onClick={(e) => handleSubmit(e, "DRAFT")}
            >
              Save as Draft
            </Button>
          )}
          <Button
            type="submit"
            size="lg"
            loading={saving}
            disabled={categoriesLoading || categories.length === 0}
          >
            <Save className="h-4 w-4" />
            {jobId ? "Save Changes" : "Publish for Review"}
          </Button>
        </div>
      </Card>
    </form>
  );
}
