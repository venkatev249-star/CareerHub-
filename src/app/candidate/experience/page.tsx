"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Award, Briefcase, GraduationCap, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { CandidateLayoutShell } from "@/components/layout/CandidateShell";
import { Button } from "@/components/ui/Button";
import { Input, Label, Select, Textarea } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Badge, Card, Skeleton } from "@/components/ui/Primitives";
import { SKILL_LEVEL_LABELS } from "@/lib/constants";
import type { SkillLevel } from "@prisma/client";

interface Skill { id: string; name: string; level: SkillLevel }
interface Education {
  id: string; institution: string; degree: string; fieldOfStudy?: string | null;
  startDate: string; endDate?: string | null; isCurrent: boolean; grade?: string | null; description?: string | null;
}
interface Experience {
  id: string; company: string; title: string; location?: string | null;
  startDate: string; endDate?: string | null; isCurrent: boolean; description?: string | null;
}

export default function CandidateExperiencePage() {
  const [loading, setLoading] = useState(true);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [education, setEducation] = useState<Education[]>([]);
  const [experience, setExperience] = useState<Experience[]>([]);

  const [newSkill, setNewSkill] = useState({ name: "", level: "INTERMEDIATE" as SkillLevel });
  const [eduModal, setEduModal] = useState(false);
  const [expModal, setExpModal] = useState(false);

  const [eduForm, setEduForm] = useState({
    institution: "", degree: "", fieldOfStudy: "", startDate: "", endDate: "", isCurrent: false, grade: "", description: "",
  });
  const [expForm, setExpForm] = useState({
    company: "", title: "", location: "", startDate: "", endDate: "", isCurrent: false, description: "",
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/candidate/profile", { cache: "no-store" });
      const data = await res.json();
      setSkills(data.profile?.skills || []);
      setEducation(data.profile?.education || []);
      setExperience(data.profile?.experience || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const addSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSkill.name.trim()) return;
    const res = await fetch("/api/candidate/skills", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newSkill),
    });
    if (res.ok) {
      toast.success("Skill saved.");
      setNewSkill({ name: "", level: "INTERMEDIATE" });
      await load();
    } else {
      const d = await res.json();
      toast.error(d.error || "Could not add skill.");
    }
  };

  const deleteSkill = async (id: string) => {
    await fetch(`/api/candidate/skills?id=${id}`, { method: "DELETE" });
    setSkills((prev) => prev.filter((s) => s.id !== id));
    toast.success("Skill removed.");
  };

  const addEducation = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/candidate/education", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(eduForm),
    });
    if (res.ok) {
      toast.success("Education added.");
      setEduModal(false);
      setEduForm({ institution: "", degree: "", fieldOfStudy: "", startDate: "", endDate: "", isCurrent: false, grade: "", description: "" });
      await load();
    } else {
      const d = await res.json();
      toast.error(d.error || "Failed to save education.");
    }
  };

  const deleteEducation = async (id: string) => {
    await fetch(`/api/candidate/education?id=${id}`, { method: "DELETE" });
    toast.success("Education removed.");
    await load();
  };

  const addExperience = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/candidate/experience", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(expForm),
    });
    if (res.ok) {
      toast.success("Work experience added.");
      setExpModal(false);
      setExpForm({ company: "", title: "", location: "", startDate: "", endDate: "", isCurrent: false, description: "" });
      await load();
    } else {
      const d = await res.json();
      toast.error(d.error || "Failed to save experience.");
    }
  };

  const deleteExperience = async (id: string) => {
    await fetch(`/api/candidate/experience?id=${id}`, { method: "DELETE" });
    toast.success("Experience removed.");
    await load();
  };

  const fmtDate = (d?: string | null) =>
    d ? new Date(d).toLocaleDateString("en-US", { month: "short", year: "numeric" }) : "Present";

  return (
    <CandidateLayoutShell title="Skills, Experience & Education" subtitle="Showcase your background to stand out to recruiters.">
      {loading ? (
        <Skeleton className="h-96" />
      ) : (
        <div className="space-y-6">
          {/* Skills */}
          <Card className="p-6">
            <h2 className="text-base font-bold text-[#0B1F3A] flex items-center gap-2 mb-4">
              <Award className="h-5 w-5 text-blue-600" /> Skills
            </h2>

            <form onSubmit={addSkill} className="flex flex-col sm:flex-row gap-3 mb-5">
              <Input
                value={newSkill.name}
                onChange={(e) => setNewSkill({ ...newSkill, name: e.target.value })}
                placeholder="Add a skill (e.g., TypeScript, SQL, Product Strategy)"
                className="flex-1"
              />
              <Select
                value={newSkill.level}
                onChange={(e) => setNewSkill({ ...newSkill, level: e.target.value as SkillLevel })}
                className="sm:w-44"
              >
                {Object.entries(SKILL_LEVEL_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>{label}</option>
                ))}
              </Select>
              <Button type="submit"><Plus className="h-4 w-4" /> Add Skill</Button>
            </form>

            {skills.length === 0 ? (
              <p className="text-sm text-slate-500">No skills added yet.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {skills.map((s) => (
                  <span
                    key={s.id}
                    className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-[#E8F2FF] px-3 py-1.5 text-xs font-semibold text-[#0B1F3A]"
                  >
                    {s.name}
                    <span className="text-blue-600 font-medium">· {SKILL_LEVEL_LABELS[s.level]}</span>
                    <button onClick={() => deleteSkill(s.id)} className="text-slate-400 hover:text-rose-600" aria-label="Remove skill">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </Card>

          {/* Experience */}
          <Card className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-[#0B1F3A] flex items-center gap-2">
                <Briefcase className="h-5 w-5 text-blue-600" /> Work Experience
              </h2>
              <Button size="sm" onClick={() => setExpModal(true)}><Plus className="h-4 w-4" /> Add Experience</Button>
            </div>

            {experience.length === 0 ? (
              <p className="text-sm text-slate-500">No work experience entries yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {experience.map((exp) => (
                  <div key={exp.id} className="py-4 flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm font-bold text-[#0B1F3A]">{exp.title}</h3>
                        {exp.isCurrent && <Badge variant="success">Current</Badge>}
                      </div>
                      <p className="text-sm font-medium text-blue-700">{exp.company}{exp.location ? ` · ${exp.location}` : ""}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{fmtDate(exp.startDate)} – {exp.isCurrent ? "Present" : fmtDate(exp.endDate)}</p>
                      {exp.description && <p className="text-sm text-slate-600 mt-2 leading-relaxed">{exp.description}</p>}
                    </div>
                    <button onClick={() => deleteExperience(exp.id)} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Education */}
          <Card className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-[#0B1F3A] flex items-center gap-2">
                <GraduationCap className="h-5 w-5 text-blue-600" /> Education
              </h2>
              <Button size="sm" onClick={() => setEduModal(true)}><Plus className="h-4 w-4" /> Add Education</Button>
            </div>

            {education.length === 0 ? (
              <p className="text-sm text-slate-500">No education entries yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {education.map((ed) => (
                  <div key={ed.id} className="py-4 flex items-start justify-between gap-4">
                    <div>
                      <h3 className="text-sm font-bold text-[#0B1F3A]">{ed.degree}{ed.fieldOfStudy ? ` in ${ed.fieldOfStudy}` : ""}</h3>
                      <p className="text-sm font-medium text-blue-700">{ed.institution}{ed.grade ? ` · ${ed.grade}` : ""}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{fmtDate(ed.startDate)} – {ed.isCurrent ? "Present" : fmtDate(ed.endDate)}</p>
                      {ed.description && <p className="text-sm text-slate-600 mt-2">{ed.description}</p>}
                    </div>
                    <button onClick={() => deleteEducation(ed.id)} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Experience Modal */}
      <Modal open={expModal} onClose={() => setExpModal(false)} title="Add Work Experience">
        <form onSubmit={addExperience} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div><Label required>Job Title</Label><Input required value={expForm.title} onChange={(e) => setExpForm({ ...expForm, title: e.target.value })} /></div>
            <div><Label required>Company</Label><Input required value={expForm.company} onChange={(e) => setExpForm({ ...expForm, company: e.target.value })} /></div>
          </div>
          <div><Label>Location</Label><Input value={expForm.location} onChange={(e) => setExpForm({ ...expForm, location: e.target.value })} placeholder="Remote / City" /></div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div><Label required>Start Date</Label><Input type="date" required value={expForm.startDate} onChange={(e) => setExpForm({ ...expForm, startDate: e.target.value })} /></div>
            <div><Label>End Date</Label><Input type="date" disabled={expForm.isCurrent} value={expForm.endDate} onChange={(e) => setExpForm({ ...expForm, endDate: e.target.value })} /></div>
          </div>
          <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
            <input type="checkbox" checked={expForm.isCurrent} onChange={(e) => setExpForm({ ...expForm, isCurrent: e.target.checked })} /> I currently work here
          </label>
          <div><Label>Description</Label><Textarea rows={3} value={expForm.description} onChange={(e) => setExpForm({ ...expForm, description: e.target.value })} /></div>
          <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setExpModal(false)}>Cancel</Button><Button type="submit">Save Experience</Button></div>
        </form>
      </Modal>

      {/* Education Modal */}
      <Modal open={eduModal} onClose={() => setEduModal(false)} title="Add Education">
        <form onSubmit={addEducation} className="space-y-4">
          <div><Label required>Institution</Label><Input required value={eduForm.institution} onChange={(e) => setEduForm({ ...eduForm, institution: e.target.value })} /></div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div><Label required>Degree</Label><Input required value={eduForm.degree} onChange={(e) => setEduForm({ ...eduForm, degree: e.target.value })} placeholder="B.S., M.S., etc." /></div>
            <div><Label>Field of Study</Label><Input value={eduForm.fieldOfStudy} onChange={(e) => setEduForm({ ...eduForm, fieldOfStudy: e.target.value })} placeholder="Computer Science" /></div>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div><Label required>Start Date</Label><Input type="date" required value={eduForm.startDate} onChange={(e) => setEduForm({ ...eduForm, startDate: e.target.value })} /></div>
            <div><Label>End Date</Label><Input type="date" disabled={eduForm.isCurrent} value={eduForm.endDate} onChange={(e) => setEduForm({ ...eduForm, endDate: e.target.value })} /></div>
          </div>
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
              <input type="checkbox" checked={eduForm.isCurrent} onChange={(e) => setEduForm({ ...eduForm, isCurrent: e.target.checked })} /> Currently studying
            </label>
            <Input className="w-36" value={eduForm.grade} onChange={(e) => setEduForm({ ...eduForm, grade: e.target.value })} placeholder="GPA / Grade" />
          </div>
          <div><Label>Notes / Description</Label><Textarea rows={2} value={eduForm.description} onChange={(e) => setEduForm({ ...eduForm, description: e.target.value })} /></div>
          <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setEduModal(false)}>Cancel</Button><Button type="submit">Save Education</Button></div>
        </form>
      </Modal>
    </CandidateLayoutShell>
  );
}
