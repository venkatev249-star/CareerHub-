"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Building2, Briefcase, Lock, Mail, User, ArrowRight, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/ui/Logo";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/Input";
import { useAuth } from "@/components/providers/AuthProvider";
import { cn } from "@/lib/utils";

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refresh } = useAuth();

  const initialRole = searchParams.get("role") === "RECRUITER" ? "RECRUITER" : "CANDIDATE";
  const [role, setRole] = useState<"CANDIDATE" | "RECRUITER">(initialRole);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          password,
          role,
          ...(role === "RECRUITER" ? { companyName, jobTitle } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Registration failed.");

      await refresh();
      toast.success("Account created successfully! Welcome to CareerHub.");
      router.push(role === "RECRUITER" ? "/recruiter" : "/candidate");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not register.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-slate-50">
      <div className="hidden lg:flex flex-col justify-between bg-[#0B1F3A] bg-hero-grid p-12 text-white">
        <Logo variant="light" />
        <div className="space-y-4 max-w-md">
          <h1 className="text-4xl font-extrabold leading-tight">
            {role === "CANDIDATE"
              ? "Build your profile and get hired faster."
              : "Find the talent that powers your growth."}
          </h1>
          <p className="text-blue-100/80 text-sm leading-relaxed">
            {role === "CANDIDATE"
              ? "Upload resumes, showcase skills and experience, save roles, and follow every interview stage in one place."
              : "Create your company profile, publish verified jobs, review applications, and streamline hiring decisions."}
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-blue-200/75">
          <ShieldCheck className="h-4 w-4 text-sky-400" />
          Free to get started · Secure cloud-ready platform.
        </div>
      </div>

      <div className="flex flex-col justify-center px-6 py-10 sm:px-12 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          <div className="lg:hidden mb-6">
            <Logo />
          </div>

          <h2 className="text-2xl font-extrabold text-[#0B1F3A]">Create your CareerHub account</h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Already have an account?{" "}
            <Link href="/login" className="font-semibold text-blue-600 hover:underline">
              Sign in
            </Link>
          </p>

          <div className="mt-6 grid grid-cols-2 gap-2.5 rounded-2xl bg-slate-200/70 p-1.5">
            <button
              type="button"
              onClick={() => setRole("CANDIDATE")}
              className={cn(
                "flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition-all",
                role === "CANDIDATE"
                  ? "bg-white text-[#0B1F3A] shadow-sm"
                  : "text-slate-600 hover:text-[#0B1F3A]"
              )}
            >
              <Briefcase className="h-4 w-4 text-blue-600" /> Candidate
            </button>
            <button
              type="button"
              onClick={() => setRole("RECRUITER")}
              className={cn(
                "flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition-all",
                role === "RECRUITER"
                  ? "bg-white text-[#0B1F3A] shadow-sm"
                  : "text-slate-600 hover:text-[#0B1F3A]"
              )}
            >
              <Building2 className="h-4 w-4 text-blue-600" /> Recruiter
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <Label htmlFor="name" required>Full Name</Label>
              <div className="relative">
                <User className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <Input id="name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Alex Rivera" className="pl-10" />
              </div>
            </div>

            <div>
              <Label htmlFor="email" required>Email Address</Label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="alex@example.com" className="pl-10" />
              </div>
            </div>

            {role === "RECRUITER" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="companyName" required>Company Name</Label>
                  <Input id="companyName" required value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Acme Corp" />
                </div>
                <div>
                  <Label htmlFor="jobTitle">Your Title</Label>
                  <Input id="jobTitle" value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} placeholder="Talent Lead" />
                </div>
              </div>
            )}

            <div>
              <Label htmlFor="password" required>Password</Label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <Input id="password" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Min 8 chars, letters & numbers" className="pl-10" />
              </div>
            </div>

            <Button type="submit" size="lg" className="w-full" loading={loading}>
              Create {role === "RECRUITER" ? "Recruiter" : "Candidate"} Account <ArrowRight className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50" />}>
      <RegisterForm />
    </Suspense>
  );
}
