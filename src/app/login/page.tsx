"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, Mail, ArrowRight, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/ui/Logo";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/Input";
import { useAuth } from "@/components/providers/AuthProvider";
import { DASHBOARD_HOME } from "@/lib/constants";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refresh } = useAuth();
  const nextPath = searchParams.get("next");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Sign in failed.");

      await refresh();
      toast.success(`Welcome back, ${data.user.name}!`);
      const target =
        nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//")
          ? nextPath
          : DASHBOARD_HOME[data.user.role as keyof typeof DASHBOARD_HOME] || "/";
      router.push(target);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not sign in.");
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
            Your next big career move starts here.
          </h1>
          <p className="text-blue-100/80 text-sm leading-relaxed">
            Access your personalized dashboard to apply for verified jobs, manage resumes, track interview progress, or hire top talent.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-blue-200/75">
          <ShieldCheck className="h-4 w-4 text-sky-400" />
          Protected with encrypted sessions & role-based access control.
        </div>
      </div>

      <div className="flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          <div className="lg:hidden mb-8">
            <Logo />
          </div>

          <h2 className="text-2xl font-extrabold text-[#0B1F3A]">Sign in to CareerHub</h2>
          <p className="mt-1.5 text-sm text-slate-600">
            New here?{" "}
            <Link href="/register" className="font-semibold text-blue-600 hover:underline">
              Create an account
            </Link>
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div>
              <Label htmlFor="email" required>Email Address</Label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <Input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="pl-10"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <Label htmlFor="password" required className="mb-0">Password</Label>
                <Link href="/forgot-password" className="text-xs font-semibold text-blue-600 hover:underline">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <Input
                  id="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="pl-10"
                />
              </div>
            </div>

            <Button type="submit" size="lg" className="w-full" loading={loading}>
              Sign In <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <div className="mt-6 rounded-2xl border border-blue-100 bg-[#E8F2FF]/60 p-4 text-xs text-slate-700 space-y-1.5">
            <p className="font-bold text-[#0B1F3A]">Demo Credentials (after seeding)</p>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => { setEmail("candidate@careerhub.com"); setPassword("DemoPass123!"); }}
                className="rounded-lg bg-white px-2.5 py-1.5 font-semibold text-blue-700 border border-blue-200 hover:bg-blue-50"
              >
                Fill Candidate
              </button>
              <button
                type="button"
                onClick={() => { setEmail("recruiter@novatech.io"); setPassword("DemoPass123!"); }}
                className="rounded-lg bg-white px-2.5 py-1.5 font-semibold text-[#0B1F3A] border border-slate-200 hover:bg-slate-50"
              >
                Fill Recruiter
              </button>
              <Link
                href="/admin/login"
                className="rounded-lg bg-[#0B1F3A] px-2.5 py-1.5 font-semibold text-white hover:bg-[#1B3B6F]"
              >
                Admin Login →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50" />}>
      <LoginForm />
    </Suspense>
  );
}
