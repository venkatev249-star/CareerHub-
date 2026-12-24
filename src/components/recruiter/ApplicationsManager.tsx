"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Calendar, Download, FileText, Mail, MapPin, Search, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Input, Label, Select, Textarea } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Avatar, Badge, Card, EmptyState, Skeleton } from "@/components/ui/Primitives";
import { APPLICATION_STATUS_LABELS, APPLICATION_STATUS_STYLES, SKILL_LEVEL_LABELS } from "@/lib/constants";
import { timeAgo } from "@/lib/utils";
import type { ApplicationStatus, SkillLevel } from "@prisma/client";

export interface RecruiterApplication {
  id: string;
  status: ApplicationStatus;
  appliedAt: string;
  coverLetter?: string | null;
  expectedSalary?: number | null;
  recruiterNotes?: string | null;
  interviewDate?: string | null;
  resumeUrl?: string | null;
  resumeName?: string | null;
  job: { id: string; title: string; location: string };
  candidate: {
    id: string;
    name: string;
    email: string;
    avatarUrl?: string | null;
    candidateProfile?: {
      headline?: string | null;
      bio?: string | null;
      phone?: string | null;
      location?: string | null;
      yearsExperience?: number;
      linkedinUrl?: string | null;
      githubUrl?: string | null;
      skills: Array<{ id: string; name: string; level: SkillLevel }>;
      education: Array<{ id: string; institution: string; degree: string; fieldOfStudy?: string | null }>;
      experience: Array<{ id: string; company: string; title: string; startDate: string; endDate?: string | null; isCurrent: boolean }>;
    } | null;
  };
}

export function ApplicationsManager({ fixedJobId }: { fixedJobId?: string }) {
  const [apps, setApps] = useState<RecruiterApplication[]>([]);
  const [jobs, setJobs] = useState<Array<{ id: string; title: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [jobId, setJobId] = useState(fixedJobId || "");
  const [statusFilter, setStatusFilter] = useState("");

  const [selected, setSelected] = useState<RecruiterApplication | null>(null);
  const [editStatus, setEditStatus] = useState<ApplicationStatus>("APPLIED");
  const [editNotes, setEditNotes] = useState("");
  const [editInterview, setEditInterview] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (jobId) params.set("jobId", jobId);
    if (statusFilter) params.set("status", statusFilter);

    try {
      const res = await fetch(`/api/recruiter/applications?${params.toString()}`, { cache: "no-store" });
      const data = await res.json();
      setApps(data.applications || []);
    } finally {
      setLoading(false);
    }
  }, [q, jobId, statusFilter]);

  useEffect(() => {
    if (!fixedJobId) {
      fetch("/api/recruiter/jobs")
        .then((r) => r.json())
        .then((d) => setJobs(d.jobs || []));
    }
  }, [fixedJobId]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  const openDetail = (app: RecruiterApplication) => {
    setSelected(app);
    setEditStatus(app.status);
    setEditNotes(app.recruiterNotes || "");
    setEditInterview(app.interviewDate ? new Date(app.interviewDate).toISOString().slice(0, 16) : "");
  };

  const quickStatus = async (id: string, status: ApplicationStatus) => {
    const res = await fetch(`/api/recruiter/applications/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      toast.success(`Candidate marked as ${APPLICATION_STATUS_LABELS[status]}.`);
      await load();
    } else {
      const d = await res.json();
      toast.error(d.error || "Update failed.");
    }
  };

  const saveDetail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/recruiter/applications/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: editStatus,
          recruiterNotes: editNotes || null,
          interviewDate: editInterview || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save.");
      toast.success("Application updated and candidate notified.");
      setSelected(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update application.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <Card className="p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search candidate, skill, location..."
            className="pl-10"
          />
        </div>
        {!fixedJobId && (
          <Select value={jobId} onChange={(e) => setJobId(e.target.value)}>
            <option value="">All Jobs</option>
            {jobs.map((j) => <option key={j.id} value={j.id}>{j.title}</option>)}
          </Select>
        )}
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          {Object.entries(APPLICATION_STATUS_LABELS).map(([k, label]) => (
            <option key={k} value={k}>{label}</option>
          ))}
        </Select>
      </Card>

      {loading ? (
        <Skeleton className="h-64" />
      ) : apps.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="No applications found"
          description="Applications matching your current filters will appear here."
        />
      ) : (
        <div className="space-y-3">
          {apps.map((app) => (
            <Card key={app.id} className="p-5 hover:border-blue-200 transition-colors">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5 min-w-0">
                  <Avatar src={app.candidate.avatarUrl} name={app.candidate.name} size="lg" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        onClick={() => openDetail(app)}
                        className="text-base font-bold text-[#0B1F3A] hover:text-blue-700"
                      >
                        {app.candidate.name}
                      </button>
                      <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${APPLICATION_STATUS_STYLES[app.status]}`}>
                        {APPLICATION_STATUS_LABELS[app.status]}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-blue-700 mt-0.5">
                      Applied for: {app.job.title}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1"><Mail className="h-3.5 w-3.5" />{app.candidate.email}</span>
                      {app.candidate.candidateProfile?.location && (
                        <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{app.candidate.candidateProfile.location}</span>
                      )}
                      <span>{timeAgo(app.appliedAt)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {app.resumeUrl && (
                    <a href={app.resumeUrl} target="_blank" rel="noreferrer">
                      <Button variant="outline" size="sm">
                        <Download className="h-3.5 w-3.5" /> Resume
                      </Button>
                    </a>
                  )}
                  <Button variant="secondary" size="sm" onClick={() => openDetail(app)}>
                    Review Profile
                  </Button>
                  {app.status !== "SHORTLISTED" && app.status !== "HIRED" && (
                    <Button variant="outline" size="sm" className="text-blue-700 border-blue-200 hover:bg-blue-50" onClick={() => quickStatus(app.id, "SHORTLISTED")}>
                      Shortlist
                    </Button>
                  )}
                  {app.status !== "REJECTED" && app.status !== "HIRED" && (
                    <Button variant="ghost" size="sm" className="text-rose-600 hover:bg-rose-50" onClick={() => quickStatus(app.id, "REJECTED")}>
                      Reject
                    </Button>
                  )}
                </div>
              </div>

              {app.candidate.candidateProfile?.skills && app.candidate.candidateProfile.skills.length > 0 && (
                <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap gap-1.5">
                  {app.candidate.candidateProfile.skills.slice(0, 6).map((s) => (
                    <Badge key={s.id} variant="default">{s.name}</Badge>
                  ))}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      {/* Candidate Review Modal */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.candidate.name || "Candidate Review"}
        description={selected ? `${selected.job.title} · ${selected.candidate.email}` : ""}
        maxWidth="max-w-2xl"
      >
        {selected && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[#0B1F3A]">
                  {selected.candidate.candidateProfile?.headline || "Candidate Profile"}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {selected.candidate.candidateProfile?.location || "Location not provided"}
                  {selected.candidate.candidateProfile?.yearsExperience
                    ? ` · ${selected.candidate.candidateProfile.yearsExperience} yrs experience`
                    : ""}
                  {selected.expectedSalary ? ` · Expected $${selected.expectedSalary.toLocaleString()}/yr` : ""}
                </p>
              </div>
              {selected.resumeUrl && (
                <a href={selected.resumeUrl} target="_blank" rel="noreferrer">
                  <Button size="sm" variant="navy">
                    <FileText className="h-4 w-4" /> Download Resume
                  </Button>
                </a>
              )}
            </div>

            {selected.coverLetter && (
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-1.5">Cover Letter</p>
                <p className="text-sm text-slate-700 whitespace-pre-line">{selected.coverLetter}</p>
              </div>
            )}

            {selected.candidate.candidateProfile?.skills && selected.candidate.candidateProfile.skills.length > 0 && (
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-2">Skills</p>
                <div className="flex flex-wrap gap-1.5">
                  {selected.candidate.candidateProfile.skills.map((s) => (
                    <Badge key={s.id} variant="blue">{s.name} ({SKILL_LEVEL_LABELS[s.level]})</Badge>
                  ))}
                </div>
              </div>
            )}

            {selected.candidate.candidateProfile?.experience && selected.candidate.candidateProfile.experience.length > 0 && (
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-2">Work Experience</p>
                <div className="space-y-2">
                  {selected.candidate.candidateProfile.experience.map((e) => (
                    <div key={e.id} className="rounded-xl border border-slate-200 p-3">
                      <p className="text-sm font-bold text-[#0B1F3A]">{e.title}</p>
                      <p className="text-xs text-blue-700">{e.company}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <form onSubmit={saveDetail} className="space-y-4 pt-4 border-t border-slate-200">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <Label>Application Status</Label>
                  <Select value={editStatus} onChange={(e) => setEditStatus(e.target.value as ApplicationStatus)}>
                    {Object.entries(APPLICATION_STATUS_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>{label}</option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label>Interview Date & Time (Optional)</Label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-3 h-4 w-4 text-slate-400 pointer-events-none" />
                    <Input
                      type="datetime-local"
                      value={editInterview}
                      onChange={(e) => setEditInterview(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                </div>
              </div>
              <div>
                <Label>Internal Recruiter Notes</Label>
                <Textarea
                  rows={3}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder="Private notes about this candidate..."
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setSelected(null)}>Close</Button>
                <Button type="submit" loading={saving}>Update Application</Button>
              </div>
            </form>
          </div>
        )}
      </Modal>
    </div>
  );
}
