"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  DollarSign,
  Eye,
  FileText,
  Globe,
  Loader2,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Upload,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { JobCard, type JobCardData } from "@/components/jobs/JobCard";
import { Button } from "@/components/ui/Button";
import { Input, Label, Textarea } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Avatar, Badge, Card, Skeleton } from "@/components/ui/Primitives";
import { APPLICATION_STATUS_LABELS, EXPERIENCE_LEVEL_LABELS, JOB_TYPE_LABELS } from "@/lib/constants";
import { formatFileSize, formatSalary, safeUrl, timeAgo, cn } from "@/lib/utils";
import { useAuth } from "@/components/providers/AuthProvider";

interface JobDetail extends JobCardData {
  description: string;
  responsibilities?: string | null;
  requirements?: string | null;
  benefits?: string | null;
  openings: number;
  applicationDeadline?: string | null;
  viewsCount: number;
  status: string;
  company: {
    id: string;
    name: string;
    slug: string;
    logoUrl?: string | null;
    description?: string | null;
    industry?: string | null;
    companySize?: string | null;
    website?: string | null;
    location?: string | null;
    isVerified?: boolean;
  };
  existingApplication?: { id: string; status: string; appliedAt: string } | null;
  _count?: { applications: number };
}

interface ResumeItem {
  id: string;
  title: string;
  fileName: string;
  fileSize: number;
  isPrimary: boolean;
}

export default function JobDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();

  const [job, setJob] = useState<JobDetail | null>(null);
  const [similarJobs, setSimilarJobs] = useState<JobCardData[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const [applyOpen, setApplyOpen] = useState(false);
  const [resumes, setResumes] = useState<ResumeItem[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState("");
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [coverLetter, setCoverLetter] = useState("");
  const [expectedSalary, setExpectedSalary] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadJob = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch(`/api/jobs/${id}`, { cache: "no-store" });
      const data = await res.json().catch(() => null);
      if (res.status === 404) {
        setJob(null);
        return;
      }
      if (!res.ok) {
        throw new Error(data?.error || "Unable to load job details right now.");
      }
      setJob(data?.job || null);
      setSaved(Boolean(data?.job?.isSaved));
      setSimilarJobs(Array.isArray(data?.similarJobs) ? data.similarJobs : []);
    } catch (err) {
      setJob(null);
      setLoadError(
        err instanceof Error ? err.message : "Failed to load job details. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadJob();
  }, [loadJob]);

  const openApplyModal = async () => {
    if (!user) {
      toast.info("Please sign in as a candidate to apply.");
      router.push(`/login?next=/jobs/${id}`);
      return;
    }
    if (user.role !== "CANDIDATE") {
      toast.error("Only candidate accounts can apply for jobs.");
      return;
    }
    setApplyOpen(true);
    try {
      const res = await fetch("/api/candidate/resumes", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        const list: ResumeItem[] = data.resumes || [];
        setResumes(list);
        const primary = list.find((r) => r.isPrimary) || list[0];
        if (primary) setSelectedResumeId(primary.id);
      }
    } catch {
      // ignore
    }
  };

  const handleSaveToggle = async () => {
    if (!job) return;
    if (!user) {
      toast.info("Please sign in to save jobs.");
      router.push(`/login?next=/jobs/${id}`);
      return;
    }
    const res = await fetch("/api/saved-jobs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobId: job.id }),
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data) {
      setSaved(data.saved);
      toast.success(data.saved ? "Job saved!" : "Removed from saved jobs.");
    } else {
      toast.error(data?.error || "Could not update saved state.");
    }
  };

  const handleApplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!job) return;
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("coverLetter", coverLetter);
      if (expectedSalary) fd.append("expectedSalary", expectedSalary);
      if (resumeFile) {
        fd.append("resume", resumeFile);
      } else if (selectedResumeId) {
        fd.append("resumeId", selectedResumeId);
      }

      const res = await fetch(`/api/jobs/${job.id}/apply`, {
        method: "POST",
        body: fd,
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || "Application failed");

      toast.success("Application submitted successfully!");
      setApplyOpen(false);
      setCoverLetter("");
      setResumeFile(null);
      await loadJob();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not submit application.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50">
        <Navbar />
        <main className="flex-1 mx-auto max-w-6xl w-full px-4 py-10 space-y-6" aria-busy="true">
          <div className="inline-flex items-center gap-2 text-sm font-medium text-blue-700">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading job details...
          </div>
          <Skeleton className="h-44 w-full" />
          <div className="grid lg:grid-cols-3 gap-6">
            <Skeleton className="lg:col-span-2 h-96" />
            <Skeleton className="h-72" />
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!job) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50">
        <Navbar />
        <main className="flex-1 flex flex-col items-center justify-center px-4 py-20 text-center">
          {loadError ? (
            <>
              <AlertCircle className="h-12 w-12 text-rose-500 mb-3" />
              <h1 className="text-2xl font-bold text-[#0B1F3A]">Unable to Load Job</h1>
              <p className="mt-2 text-sm text-slate-500 max-w-md">{loadError}</p>
              <div className="mt-5 flex items-center gap-2.5">
                <Button variant="outline" onClick={loadJob}>
                  <RefreshCw className="h-4 w-4" /> Retry
                </Button>
                <Link href="/jobs">
                  <Button>Browse All Jobs</Button>
                </Link>
              </div>
            </>
          ) : (
            <>
              <Briefcase className="h-12 w-12 text-slate-300 mb-3" />
              <h1 className="text-2xl font-bold text-[#0B1F3A]">Job Not Found</h1>
              <p className="mt-2 text-sm text-slate-500">This position may have been closed or removed.</p>
              <Link href="/jobs" className="mt-5">
                <Button>Browse All Jobs</Button>
              </Link>
            </>
          )}
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1 mx-auto max-w-6xl w-full px-4 py-8 sm:px-6 lg:px-8">
        <Link
          href="/jobs"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-[#0B1F3A] mb-5"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Jobs
        </Link>

        {/* Header Banner */}
        <Card className="p-6 sm:p-8 border-blue-100">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
            <div className="flex items-start gap-4">
              <Avatar src={job.company.logoUrl} name={job.company.name} size="xl" />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  {job.isFeatured && <Badge variant="blue">Featured</Badge>}
                  {job.category && <Badge>{job.category.name}</Badge>}
                  <Badge variant="navy">{JOB_TYPE_LABELS[job.jobType]}</Badge>
                </div>
                <h1 className="mt-2.5 text-2xl sm:text-3xl font-extrabold text-[#0B1F3A]">
                  {job.title}
                </h1>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
                  <Link
                    href={`/companies/${job.company.slug}`}
                    className="inline-flex items-center gap-1.5 font-semibold text-blue-700 hover:underline"
                  >
                    {job.company.name}
                    {job.company.isVerified && <ShieldCheck className="h-4 w-4" />}
                  </Link>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-4 w-4 text-slate-400" />
                    {job.location} {job.isRemote && "(Remote)"}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-4 w-4 text-slate-400" />
                    Posted {timeAgo(job.createdAt)}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <Button variant="outline" onClick={handleSaveToggle}>
                <Bookmark className={cn("h-4 w-4", saved && "fill-blue-600 text-blue-600")} />
                {saved ? "Saved" : "Save"}
              </Button>
              {job.existingApplication ? (
                <Link href="/candidate/applications">
                  <Button variant="secondary">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    {APPLICATION_STATUS_LABELS[job.existingApplication.status as keyof typeof APPLICATION_STATUS_LABELS] || "Applied"}
                  </Button>
                </Link>
              ) : (
                <Button size="lg" onClick={openApplyModal}>
                  Apply Now
                </Button>
              )}
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
            <div>
              <p className="text-xs font-medium text-slate-500">Salary Range</p>
              <p className="mt-0.5 font-bold text-[#0B1F3A] flex items-center gap-1">
                <DollarSign className="h-4 w-4 text-emerald-600" />
                {formatSalary(job.salaryMin, job.salaryMax, job.salaryCurrency, job.showSalary)}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Experience</p>
              <p className="mt-0.5 font-bold text-[#0B1F3A]">{EXPERIENCE_LEVEL_LABELS[job.experienceLevel]}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Openings</p>
              <p className="mt-0.5 font-bold text-[#0B1F3A]">{job.openings} {job.openings === 1 ? "position" : "positions"}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Applicants & Views</p>
              <p className="mt-0.5 font-bold text-[#0B1F3A] flex items-center gap-3">
                <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5 text-blue-600" />{job._count?.applications || 0}</span>
                <span className="inline-flex items-center gap-1 text-slate-500 font-medium"><Eye className="h-3.5 w-3.5" />{job.viewsCount}</span>
              </p>
            </div>
          </div>
        </Card>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Job Content */}
          <div className="lg:col-span-2 space-y-6">
            <Card className="p-6 sm:p-8 space-y-6">
              <div>
                <h2 className="text-lg font-bold text-[#0B1F3A] mb-3">Job Description</h2>
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">{job.description}</p>
              </div>

              {job.responsibilities && (
                <div>
                  <h2 className="text-lg font-bold text-[#0B1F3A] mb-3">Key Responsibilities</h2>
                  <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">{job.responsibilities}</p>
                </div>
              )}

              {job.requirements && (
                <div>
                  <h2 className="text-lg font-bold text-[#0B1F3A] mb-3">Requirements & Qualifications</h2>
                  <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">{job.requirements}</p>
                </div>
              )}

              {job.benefits && (
                <div>
                  <h2 className="text-lg font-bold text-[#0B1F3A] mb-3">Benefits & Perks</h2>
                  <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">{job.benefits}</p>
                </div>
              )}

              {job.skillsRequired && job.skillsRequired.length > 0 && (
                <div>
                  <h2 className="text-lg font-bold text-[#0B1F3A] mb-3">Required Skills</h2>
                  <div className="flex flex-wrap gap-2">
                    {job.skillsRequired.map((s) => (
                      <Badge key={s} variant="blue" className="px-3 py-1 text-xs">
                        {s}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          </div>

          {/* Sidebar Company Card */}
          <div className="space-y-5">
            {job.applicationDeadline && (
              <Card className="p-5 bg-[#E8F2FF]/70 border-blue-200">
                <div className="flex items-center gap-2.5 text-sm font-bold text-[#0B1F3A]">
                  <Calendar className="h-4 w-4 text-blue-700" />
                  Application Deadline
                </div>
                <p className="mt-1.5 text-sm font-semibold text-blue-800">
                  {new Date(job.applicationDeadline).toLocaleDateString("en-US", {
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                  })}
                </p>
              </Card>
            )}

            <Card className="p-6">
              <h2 className="text-base font-bold text-[#0B1F3A] mb-4 flex items-center gap-2">
                <Building2 className="h-4 w-4 text-blue-600" />
                About {job.company.name}
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                {job.company.description || "Verified employer hiring through CareerHub."}
              </p>
              <div className="mt-4 space-y-2.5 text-xs text-slate-600 border-t border-slate-100 pt-4">
                {job.company.industry && (
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Industry</span>
                    <span className="font-semibold text-[#0B1F3A] text-right">{job.company.industry}</span>
                  </div>
                )}
                {job.company.companySize && (
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Company Size</span>
                    <span className="font-semibold text-[#0B1F3A]">{job.company.companySize} employees</span>
                  </div>
                )}
                {job.company.location && (
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Headquarters</span>
                    <span className="font-semibold text-[#0B1F3A] text-right">{job.company.location}</span>
                  </div>
                )}
                {safeUrl(job.company.website) && (
                  <a
                    href={safeUrl(job.company.website)!}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-blue-700 font-semibold hover:underline pt-1"
                  >
                    <Globe className="h-3.5 w-3.5" /> Visit Website
                  </a>
                )}
              </div>
              <Link href={`/companies/${job.company.slug}`} className="block mt-5">
                <Button variant="outline" className="w-full">
                  View Company Profile
                </Button>
              </Link>
            </Card>
          </div>
        </div>

        {/* Similar Jobs */}
        {similarJobs.length > 0 && (
          <section className="mt-12">
            <h2 className="text-xl font-extrabold text-[#0B1F3A] mb-5">Similar Opportunities</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {similarJobs.map((sj) => (
                <JobCard key={sj.id} job={sj} />
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Apply Modal */}
      <Modal
        open={applyOpen}
        onClose={() => setApplyOpen(false)}
        title={`Apply for ${job.title}`}
        description={`Submit your application to ${job.company.name}`}
      >
        <form onSubmit={handleApplySubmit} className="space-y-4">
          {resumes.length > 0 && (
            <div>
              <Label>Select Saved Resume</Label>
              <div className="space-y-2">
                {resumes.map((r) => (
                  <label
                    key={r.id}
                    className={cn(
                      "flex items-center gap-3 rounded-xl border p-3 cursor-pointer transition-colors",
                      !resumeFile && selectedResumeId === r.id
                        ? "border-blue-600 bg-blue-50/50"
                        : "border-slate-200 hover:bg-slate-50"
                    )}
                  >
                    <input
                      type="radio"
                      name="resumeChoice"
                      checked={!resumeFile && selectedResumeId === r.id}
                      onChange={() => {
                        setResumeFile(null);
                        setSelectedResumeId(r.id);
                      }}
                    />
                    <FileText className="h-4 w-4 text-blue-600 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[#0B1F3A] truncate">{r.title}</p>
                      <p className="text-xs text-slate-500 truncate">
                        {r.fileName} · {formatFileSize(r.fileSize)}
                      </p>
                    </div>
                    {r.isPrimary && <Badge variant="blue">Primary</Badge>}
                  </label>
                ))}
              </div>
            </div>
          )}

          <div>
            <Label>Or Upload a New Resume (PDF, DOC, DOCX · max 5MB)</Label>
            <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-5 cursor-pointer hover:border-blue-400 hover:bg-blue-50/40 transition-colors">
              <Upload className="h-6 w-6 text-blue-600 mb-1.5" />
              <span className="text-sm font-semibold text-[#0B1F3A]">
                {resumeFile ? resumeFile.name : "Click to choose resume file"}
              </span>
              <span className="text-xs text-slate-500 mt-0.5">
                {resumeFile ? formatFileSize(resumeFile.size) : "PDF, DOC, or DOCX"}
              </span>
              <input
                type="file"
                accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                className="hidden"
                onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
              />
            </label>
          </div>

          <div>
            <Label htmlFor="expectedSalary">Expected Annual Salary (Optional, USD)</Label>
            <Input
              id="expectedSalary"
              type="number"
              min="0"
              value={expectedSalary}
              onChange={(e) => setExpectedSalary(e.target.value)}
              placeholder="e.g., 145000"
            />
          </div>

          <div>
            <Label htmlFor="coverLetter">Cover Letter</Label>
            <Textarea
              id="coverLetter"
              rows={5}
              value={coverLetter}
              onChange={(e) => setCoverLetter(e.target.value)}
              placeholder="Tell the hiring team why you are a great fit for this role..."
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <Button type="button" variant="outline" onClick={() => setApplyOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting}>
              Submit Application
            </Button>
          </div>
        </form>
      </Modal>

      <Footer />
    </div>
  );
}
