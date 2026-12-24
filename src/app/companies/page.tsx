"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Building2, MapPin, Search, ShieldCheck } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Avatar, Badge, EmptyState, Pagination, Skeleton } from "@/components/ui/Primitives";

interface CompanyItem {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string | null;
  industry?: string | null;
  companySize?: string | null;
  location?: string | null;
  description?: string | null;
  isVerified: boolean;
  isFeatured: boolean;
  _count: { jobs: number };
}

function CompaniesContent() {
  const [companies, setCompanies] = useState<CompanyItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [location, setLocation] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const loadCompanies = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (location.trim()) params.set("location", location.trim());
    params.set("page", String(page));
    params.set("limit", "12");

    try {
      const res = await fetch(`/api/companies?${params.toString()}`, { cache: "no-store" });
      const data = await res.json();
      setCompanies(data.companies || []);
      setTotalPages(data.pagination?.totalPages || 1);
    } finally {
      setLoading(false);
    }
  }, [q, location, page]);

  useEffect(() => {
    loadCompanies();
  }, [loadCompanies]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <section className="bg-[#0B1F3A] bg-hero-grid text-white py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-extrabold tracking-tight">Explore Hiring Companies</h1>
          <p className="mt-1.5 text-sm text-blue-100/80">
            Discover verified organizations, learn about their mission, and browse open roles.
          </p>

          <form
            onSubmit={(e) => { e.preventDefault(); setPage(1); loadCompanies(); }}
            className="mt-6 grid grid-cols-1 md:grid-cols-[1.4fr_1fr_auto] gap-2.5 rounded-2xl bg-white p-2 shadow-xl max-w-4xl"
          >
            <div className="relative flex items-center">
              <Search className="absolute left-3.5 h-4 w-4 text-slate-400" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Company name or industry..."
                className="h-11 pl-10 border-0 bg-slate-50"
              />
            </div>
            <div className="relative flex items-center">
              <MapPin className="absolute left-3.5 h-4 w-4 text-slate-400" />
              <Input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Headquarters city..."
                className="h-11 pl-10 border-0 bg-slate-50"
              />
            </div>
            <Button type="submit" size="lg" className="h-11 px-7">Search</Button>
          </form>
        </div>
      </section>

      <main className="flex-1 mx-auto max-w-7xl w-full px-4 py-10 sm:px-6 lg:px-8">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-52 w-full" />)}
          </div>
        ) : companies.length === 0 ? (
          <EmptyState
            icon={<Building2 className="h-6 w-6" />}
            title="No companies found"
            description="Try adjusting your search keywords or location."
            action={<Button variant="outline" onClick={() => { setQ(""); setLocation(""); setPage(1); }}>Reset Search</Button>}
          />
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {companies.map((c) => (
                <Link
                  key={c.id}
                  href={`/companies/${c.slug}`}
                  className="group rounded-2xl border border-slate-200 bg-white p-6 hover:border-blue-300 hover:shadow-lg transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <Avatar src={c.logoUrl} name={c.name} size="lg" />
                      {c.isVerified && (
                        <Badge variant="blue">
                          <ShieldCheck className="h-3 w-3" /> Verified
                        </Badge>
                      )}
                    </div>
                    <h2 className="mt-4 text-lg font-bold text-[#0B1F3A] group-hover:text-blue-700">
                      {c.name}
                    </h2>
                    <p className="text-xs font-medium text-blue-600 mt-0.5">{c.industry || "Enterprise"}</p>
                    <p className="mt-2.5 text-sm text-slate-600 line-clamp-2 leading-relaxed">
                      {c.description || "Verified employer actively hiring on CareerHub."}
                    </p>
                  </div>
                  <div className="mt-5 pt-3.5 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1 text-slate-500">
                      <MapPin className="h-3.5 w-3.5" /> {c.location || "Global"}
                    </span>
                    <span className="font-bold text-blue-700">{c._count.jobs} open jobs →</span>
                  </div>
                </Link>
              ))}
            </div>
            <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default function CompaniesPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50" />}>
      <CompaniesContent />
    </Suspense>
  );
}
