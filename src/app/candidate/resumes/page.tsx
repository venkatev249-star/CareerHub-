"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Download, FileText, Star, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { CandidateLayoutShell } from "@/components/layout/CandidateShell";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/Input";
import { ConfirmDialog } from "@/components/ui/Modal";
import { Badge, Card, EmptyState, Skeleton } from "@/components/ui/Primitives";
import { formatFileSize, timeAgo } from "@/lib/utils";

interface ResumeItem {
  id: string;
  title: string;
  fileName: string;
  fileUrl: string;
  fileSize: number;
  isPrimary: boolean;
  uploadedAt: string;
}

export default function CandidateResumesPage() {
  const [resumes, setResumes] = useState<ResumeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [title, setTitle] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/candidate/resumes", { cache: "no-store" });
      const data = await res.json();
      setResumes(data.resumes || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      toast.error("Please select a PDF, DOC, or DOCX file.");
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("resume", file);
      if (title.trim()) fd.append("title", title.trim());
      const res = await fetch("/api/candidate/resumes", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      toast.success("Resume uploaded successfully!");
      setTitle("");
      setFile(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not upload resume.");
    } finally {
      setUploading(false);
    }
  };

  const setPrimary = async (id: string) => {
    const res = await fetch("/api/candidate/resumes", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, isPrimary: true }),
    });
    if (res.ok) {
      toast.success("Primary resume updated.");
      await load();
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    const res = await fetch(`/api/candidate/resumes?id=${deleteId}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Resume deleted.");
      setDeleteId(null);
      await load();
    } else {
      toast.error("Failed to delete resume.");
    }
  };

  return (
    <CandidateLayoutShell title="Resume Manager" subtitle="Upload and manage PDF, DOC, or DOCX resumes for quick applications.">
      <div className="space-y-6">
        <Card className="p-6">
          <h2 className="text-base font-bold text-[#0B1F3A] mb-4">Upload New Resume</h2>
          <form onSubmit={handleUpload} className="grid grid-cols-1 md:grid-cols-[1fr_1.4fr_auto] gap-4 items-end">
            <div>
              <Label>Resume Label</Label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Full-Stack Resume 2026" />
            </div>
            <div>
              <Label required>File (PDF / DOC / DOCX · max 5MB)</Label>
              <Input
                type="file"
                accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="pt-2"
              />
            </div>
            <Button type="submit" loading={uploading}>
              <Upload className="h-4 w-4" /> Upload
            </Button>
          </form>
        </Card>

        {loading ? (
          <Skeleton className="h-48" />
        ) : resumes.length === 0 ? (
          <EmptyState
            icon={<FileText className="h-6 w-6" />}
            title="No resumes uploaded yet"
            description="Upload your resume so you can apply to jobs in one click."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {resumes.map((r) => (
              <Card key={r.id} className="p-5 flex flex-col justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#E8F2FF] text-blue-700">
                    <FileText className="h-6 w-6" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm font-bold text-[#0B1F3A] truncate">{r.title}</h3>
                      {r.isPrimary && <Badge variant="blue">Primary</Badge>}
                    </div>
                    <p className="text-xs text-slate-500 truncate mt-0.5">{r.fileName}</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {formatFileSize(r.fileSize)} · Uploaded {timeAgo(r.uploadedAt)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
                  <div className="flex items-center gap-2">
                    <a href={r.fileUrl} target="_blank" rel="noreferrer">
                      <Button variant="outline" size="sm">
                        <Download className="h-3.5 w-3.5" /> Download
                      </Button>
                    </a>
                    {!r.isPrimary && (
                      <Button variant="ghost" size="sm" onClick={() => setPrimary(r.id)}>
                        <Star className="h-3.5 w-3.5" /> Set Primary
                      </Button>
                    )}
                  </div>
                  <Button variant="ghost" size="sm" className="text-rose-600 hover:bg-rose-50" onClick={() => setDeleteId(r.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete Resume"
        message="Are you sure you want to remove this resume from your library? Historical applications that used it will remain intact."
        confirmLabel="Delete Resume"
      />
    </CandidateLayoutShell>
  );
}
