import Link from "next/link";
import { Compass } from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { Button } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 px-4 text-center">
      <Logo className="mb-8" />
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#E8F2FF] text-blue-700 mb-4">
        <Compass className="h-8 w-8" />
      </div>
      <h1 className="text-4xl font-extrabold text-[#0B1F3A]">404</h1>
      <p className="mt-2 text-base font-semibold text-slate-700">Page Not Found</p>
      <p className="mt-1 text-sm text-slate-500 max-w-md">
        The page you’re looking for doesn’t exist or may have been moved.
      </p>
      <div className="mt-6 flex gap-3">
        <Link href="/"><Button>Go Home</Button></Link>
        <Link href="/jobs"><Button variant="outline">Browse Jobs</Button></Link>
      </div>
    </div>
  );
}
