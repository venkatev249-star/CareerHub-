"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, Briefcase, Filter, Loader2, MapPin, RefreshCw, RotateCcw, Search, SlidersHorizontal, X } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { JobCard, type JobCardData } from "@/components/jobs/JobCard";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { EmptyState, Pagination, Skeleton } from "@/components/ui/Primitives";
import { EXPERIENCE_LEVEL_LABELS, JOB_TYPE_LABELS } from "@/lib/constants";

function JobsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const abortRef = useRef<AbortController | null>(null);

  const [jobs, setJobs] = useState<JobCardData[]>([]);
  const [categories, setCategories] = useState<Array<{ id: string; name: string; slug: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 });

  const [q, setQ] = useState(searchParams.get("q") || "");
  const [location, setLocation] = useState(searchParams.get("location") || "");
  const [category, setCategory] = useState(searchParams.get("category") || "");
  const [jobType, setJobType] = useState(searchParams.get("jobType") || "");
  const [experienceLevel, setExperienceLevel] = useState(searchParams.get("experienceLevel") || "");
  const [minSalary, setMinSalary] = useState(searchParams.get("minSalary") || "");
  const [remote, setRemote] = useState(searchParams.get("remote") === "true");
  const [sort, setSort] = useState(searchParams.get("sort") || "newest");
  const [page, setPage] = useState(Math.max(1, Number(searchParams.get("page")) || 1));

  useEffect(() => {
    fetch("/api/categories", { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) return;
        const d = await r.json();
        setCategories(Array.isArray(d?.categories) ? d.categories : []);
      })
      .catch(() => undefined);
  }, []);

  const hasActiveFilters = Boolean(
    q.trim() || location.trim() || category || jobType || experienceLevel || minSalary || remote
  );

  const loadJobs = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);

    const urlParams = new URLSearchParams();
    if (q.trim()) urlParams.set("q", q.trim());
    if (location.trim()) urlParams.set("location", location.trim());
    if (category) urlParams.set("category", category);
    if (jobType) urlParams.set("jobType", jobType);
    if (experienceLevel) urlParams.set("experienceLevel", experienceLevel);
    if (minSalary) urlParams.set("minSalary", minSalary);
    if (remote) urlParams.set("remote", "true");
    if (sort && sort !== "newest") urlParams.set("sort", sort);
    if (page > 1) urlParams.set("page", String(page));

    const queryStr = urlParams.toString();
    router.replace(queryStr ? `/jobs?${queryStr}` : "/jobs", { scroll: false });

    const apiParams = new URLSearchParams(urlParams);
    apiParams.set("page", String(page));
    apiParams.set("limit", "9");

    try {
      const res = await fetch(`/api/jobs?${apiParams.toString()}`, {
        cache: "no-store",
        signal: controller.signal,
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Unable to load job listings right now.");
      }
      setJobs(Array.isArray(data?.jobs) ? data.jobs : []);
      setPagination(data?.pagination || { page: 1, total: 0, totalPages: 1 });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      setJobs([]);
      setPagination({ page: 1, total: 0, totalPages: 1 });
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load job listings. Please check your connection and try again."
      );
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }, [q, location, category, jobType, experienceLevel, minSalary, remote, sort, page, router]);

  useEffect(() => {
    loadJobs();
    return () => {
      abortRef.current?.abort();
    };
  }, [loadJobs]);

  const resetFilters = () => {
    setQ("");
    setLocation("");
    setCategory("");
    setJobType("");
    setExperienceLevel("");
    setMinSalary("");
    setRemote(false);
    setSort("newest");
    setPage(1);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (page !== 1) {
      setPage(1);
    } else {
      loadJobs();
    }
  };

  const filterPanel = (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-[#0B1F3A] flex items-center gap-2">
          <Filter className="h-4 w-4 text-blue-600" />
          Filter Jobs
        </h2>
        <button
          onClick={resetFilters}
          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-800"
        >
          <RotateCcw className="h-3 w-3" /> Reset
        </button>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-600 mb-1.5">Category</label>
        <Select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}>
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>{c.name}</option>
          ))}
        </Select>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-600 mb-1.5">Job Type</label>
        <Select value={jobType} onChange={(e) => { setJobType(e.target.value); setPage(1); }}>
          <option value="">Any Type</option>
          {Object.entries(JOB_TYPE_LABELS).map(([val, label]) => (
            <option key={val} value={val}>{label}</option>
          ))}
        </Select>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-600 mb-1.5">Experience Level</label>
        <Select value={experienceLevel} onChange={(e) => { setExperienceLevel(e.target.value); setPage(1); }}>
          <option value="">Any Experience</option>
          {Object.entries(EXPERIENCE_LEVEL_LABELS).map(([val, label]) => (
            <option key={val} value={val}>{label}</option>
          ))}
        </Select>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-600 mb-1.5">Minimum Salary (per year)</label>
        <Select value={minSalary} onChange={(e) => { setMinSalary(e.target.value); setPage(1); }}>
          <option value="">Any Salary</option>
          <option value="10000">10,000+</option>
          <option value="25000">25,000+</option>
          <option value="50000">50,000+</option>
          <option value="80000">80,000+</option>
          <option value="100000">100,000+</option>
          <option value="130000">130,000+</option>
          <option value="160000">160,000+</option>
        </Select>
      </div>

      <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-700 cursor-pointer hover:bg-blue-50/50">
        <input
          type="checkbox"
          checked={remote}
          onChange={(e) => { setRemote(e.target.checked); setPage(1); }}
          className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
        />
        Remote friendly only
      </label>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <section className="bg-[#0B1F3A] bg-hero-grid text-white py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-extrabold tracking-tight">Find Your Next Opportunity</h1>
          <p className="mt-1.5 text-sm text-blue-100/80">
            Search verified jobs across top companies, filter by compensation, type, and location.
          </p>

          <form
            onSubmit={handleSearchSubmit}
            className="mt-6 grid grid-cols-1 md:grid-cols-[1.4fr_1fr_auto] gap-2.5 rounded-2xl bg-white p-2 shadow-xl"
          >
            <div className="relative flex items-center">
              <Search className="absolute left-3.5 h-4 w-4 text-slate-400" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Job title, keyword, company, or skill..."
                className="h-11 pl-10 border-0 bg-slate-50 focus:bg-white"
              />
            </div>
            <div className="relative flex items-center">
              <MapPin className="absolute left-3.5 h-4 w-4 text-slate-400" />
              <Input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Location or Remote"
                className="h-11 pl-10 border-0 bg-slate-50 focus:bg-white"
              />
            </div>
            <Button type="submit" size="lg" className="h-11 px-7">
              Search
            </Button>
          </form>
        </div>
      </section>

      <main className="flex-1 mx-auto max-w-7xl w-full px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Sidebar Desktop */}
          <aside className="hidden lg:block w-72 shrink-0">
            <div className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              {filterPanel}
            </div>
          </aside>

          {/* Mobile Filter Modal */}
          {showFilters && (
            <div className="fixed inset-0 z-50 lg:hidden flex">
              <div className="fixed inset-0 bg-[#061326]/60" onClick={() => setShowFilters(false)} />
              <div className="relative z-10 w-80 max-w-[88vw] bg-white h-full p-5 overflow-y-auto shadow-2xl">
                <div className="flex justify-end mb-2">
                  <button onClick={() => setShowFilters(false)} className="rounded-lg p-1.5 hover:bg-slate-100">
                    <X className="h-5 w-5" />
                  </button>
                </div>
                {filterPanel}
                <Button className="w-full mt-6" onClick={() => setShowFilters(false)}>
                  Apply Filters
                </Button>
              </div>
            </div>
          )}

          {/* Results */}
          <div className="flex-1 min-w-0">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-sm font-medium text-slate-600">
                {loading ? (
                  <span className="inline-flex items-center gap-2 text-blue-700">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Loading jobs...
                  </span>
                ) : (
                  <p>
                    Showing <span className="font-bold text-[#0B1F3A]">{pagination.total}</span>{" "}
                    {pagination.total === 1 ? "job" : "jobs"}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2.5">
                <Button
                  variant="outline"
                  size="sm"
                  className="lg:hidden"
                  onClick={() => setShowFilters(true)}
                >
                  <SlidersHorizontal className="h-4 w-4" />
                  Filters
                </Button>
                <Select
                  value={sort}
                  onChange={(e) => { setSort(e.target.value); setPage(1); }}
                  className="h-9 w-44 text-xs"
                >
                  <option value="newest">Sort: Newest First</option>
                  <option value="salary_desc">Sort: Highest Salary</option>
                  <option value="popular">Sort: Most Viewed</option>
                  <option value="oldest">Sort: Oldest First</option>
                </Select>
              </div>
            </div>

            {loading ? (
              <div className="space-y-4" aria-busy="true" aria-live="polite">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <Skeleton key={i} className="h-52 w-full rounded-2xl" />
                  ))}
                </div>
              </div>
            ) : error ? (
              <EmptyState
                icon={<AlertCircle className="h-6 w-6 text-rose-600" />}
                title="Unable to load jobs"
                description={error}
                action={
                  <Button variant="outline" onClick={loadJobs}>
                    <RefreshCw className="h-4 w-4" />
                    Retry
                  </Button>
                }
              />
            ) : jobs.length === 0 ? (
              <EmptyState
                icon={<Briefcase className="h-6 w-6" />}
                title={hasActiveFilters ? "No matching jobs found" : "No jobs available right now"}
                description={
                  hasActiveFilters
                    ? "Try broadening your keywords, clearing some filters, or checking another location."
                    : "There are currently no published job openings available. Please check back soon as employers publish new roles."
                }
                action={
                  hasActiveFilters ? (
                    <Button variant="outline" onClick={resetFilters}>
                      Clear All Filters
                    </Button>
                  ) : undefined
                }
              />
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {jobs.map((job) => (
                    <JobCard key={job.id} job={job} />
                  ))}
                </div>
                <Pagination
                  page={pagination.page}
                  totalPages={pagination.totalPages}
                  onPageChange={(p) => { setPage(p); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                />
              </>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default function JobsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50" />}>
      <JobsContent />
    </Suspense>
  );
}
