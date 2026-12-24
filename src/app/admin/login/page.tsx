"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, Mail, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/ui/Logo";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/Input";
import { Card } from "@/components/ui/Primitives";
import { useAuth } from "@/components/providers/AuthProvider";

export default function AdminLoginPage() {
  const router = useRouter();
  const { refresh } = useAuth();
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
        body: JSON.stringify({ email, password, expectedRole: "ADMIN" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Admin sign in failed.");
      await refresh();
      toast.success("Admin authenticated.");
      router.push("/admin");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not sign in.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0B1F3A] bg-hero-grid p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="flex justify-center">
          <Logo variant="light" />
        </div>
        <Card className="p-8 shadow-2xl">
          <div className="flex items-center gap-3 mb-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E8F2FF] text-[#0B1F3A]">
              <ShieldCheck className="h-6 w-6 text-blue-700" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-[#0B1F3A]">Admin Control Portal</h1>
              <p className="text-xs text-slate-500">Restricted to platform administrators</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="email" required>Administrator Email</Label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@careerhub.com" className="pl-10" />
              </div>
            </div>
            <div>
              <Label htmlFor="password" required>Password</Label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <Input id="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••••••" className="pl-10" />
              </div>
            </div>
            <Button type="submit" variant="navy" size="lg" className="w-full" loading={loading}>
              Sign In as Admin
            </Button>
          </form>

          <div className="mt-5 text-center text-xs text-slate-500">
            <Link href="/login" className="font-semibold text-blue-600 hover:underline">
              ← Return to standard login
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
