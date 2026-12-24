import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({
  variant = "dark",
  className,
}: {
  variant?: "dark" | "light";
  className?: string;
}) {
  return (
    <Link href="/" className={cn("inline-flex items-center gap-2.5 group shrink-0", className)}>
      <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-[#0B1F3A] shadow-md shadow-blue-500/20 transition-transform group-hover:scale-105">
        <svg
          className="h-5 w-5 text-white"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
          <rect x="2" y="7" width="20" height="14" rx="3" />
          <path d="M8 13l2.5 2.5L16 10" />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "text-lg font-extrabold tracking-tight",
            variant === "light" ? "text-white" : "text-[#0B1F3A]"
          )}
        >
          Career<span className={variant === "light" ? "text-sky-300" : "text-blue-600"}>Hub</span>
        </span>
        <span
          className={cn(
            "text-[10px] font-medium tracking-widest uppercase mt-0.5",
            variant === "light" ? "text-blue-200/80" : "text-slate-500"
          )}
        >
          Smart Job Portal
        </span>
      </span>
    </Link>
  );
}
