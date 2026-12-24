"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { MapPin, Search, Layers } from "lucide-react";

export function HeroSearch({
  categories,
}: {
  categories: Array<{ id: string; name: string; slug: string }>;
}) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [location, setLocation] = useState("");
  const [category, setCategory] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (location.trim()) params.set("location", location.trim());
    if (category) params.set("category", category);
    router.push(`/jobs${params.toString() ? `?${params.toString()}` : ""}`);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto mt-8 max-w-4xl rounded-2xl bg-white p-2 shadow-2xl shadow-navy-950/40 ring-1 ring-white/20"
    >
      <div className="grid grid-cols-1 md:grid-cols-[1.4fr_1fr_1fr_auto] gap-2">
        <div className="relative flex items-center">
          <Search className="absolute left-3.5 h-4 w-4 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Job title, keyword, or skill..."
            className="h-12 w-full rounded-xl bg-slate-50 pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          />
        </div>

        <div className="relative flex items-center">
          <MapPin className="absolute left-3.5 h-4 w-4 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="City, state, or Remote"
            className="h-12 w-full rounded-xl bg-slate-50 pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          />
        </div>

        <div className="relative flex items-center">
          <Layers className="absolute left-3.5 h-4 w-4 text-slate-400 pointer-events-none" />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="h-12 w-full rounded-xl bg-slate-50 pl-10 pr-3 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          className="h-12 rounded-xl bg-blue-600 px-7 text-sm font-bold text-white shadow-md shadow-blue-600/25 hover:bg-blue-700 transition-colors shrink-0"
        >
          Search Jobs
        </button>
      </div>
    </form>
  );
}
