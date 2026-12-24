"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  Briefcase,
  Building2,
  Bookmark,
  FileText,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  PlusCircle,
  ScrollText,
  ShieldCheck,
  UserCheck,
  UserCog,
  Users,
  X,
  ExternalLink,
  Award,
  Send,
} from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { Avatar, Badge } from "@/components/ui/Primitives";
import { useAuth } from "@/components/providers/AuthProvider";
import { ROLE_LABELS } from "@/lib/constants";
import { cn } from "@/lib/utils";

const ICONS = {
  LayoutDashboard,
  UserCog,
  FileText,
  Award,
  Send,
  Bookmark,
  Bell,
  Building2,
  Briefcase,
  PlusCircle,
  Users,
  UserCheck,
  FolderKanban,
  ScrollText,
  MessageSquare,
  ShieldCheck,
};

export interface NavItem {
  href: string;
  label: string;
  icon: keyof typeof ICONS;
  badge?: number;
}

export function DashboardShell({
  title,
  subtitle,
  navItems,
  children,
  headerAction,
}: {
  title: string;
  subtitle?: string;
  navItems: NavItem[];
  children: React.ReactNode;
  headerAction?: React.ReactNode;
}) {
  const pathname = usePathname();
  const { user, unreadNotifications, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isExactRoot = (href: string) =>
    href === "/candidate" || href === "/recruiter" || href === "/admin";

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0B1F3A] text-white">
      <div className="flex h-16 items-center justify-between px-5 border-b border-white/10">
        <Logo variant="light" />
        <button
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden rounded-lg p-1.5 text-blue-200 hover:bg-white/10"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="px-4 py-4 border-b border-white/10">
        <div className="flex items-center gap-3 rounded-xl bg-white/10 p-3">
          <Avatar src={user?.avatarUrl} name={user?.name} size="md" />
          <div className="min-w-0">
            <p className="text-sm font-bold text-white truncate">{user?.name || "Loading..."}</p>
            <p className="text-xs text-sky-300 truncate">
              {user ? ROLE_LABELS[user.role] : ""}
            </p>
          </div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const Icon = ICONS[item.icon];
          const active = isExactRoot(item.href)
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setSidebarOpen(false)}
              className={cn(
                "flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all",
                active
                  ? "bg-blue-600 text-white shadow-sm shadow-blue-900/40"
                  : "text-blue-100/80 hover:bg-white/10 hover:text-white"
              )}
            >
              <span className="flex items-center gap-3">
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </span>
              {item.badge !== undefined && item.badge > 0 && (
                <span className="rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-bold text-white">
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/10 space-y-1">
        <Link
          href="/jobs"
          className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-blue-100/80 hover:bg-white/10 hover:text-white transition-colors"
        >
          <ExternalLink className="h-4 w-4" />
          Browse Public Site
        </Link>
        <button
          onClick={logout}
          className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-rose-300 hover:bg-rose-500/15 hover:text-rose-200 transition-colors"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#061326]/60 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 w-64 max-w-[82vw] h-full shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 backdrop-blur-md px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-xl p-2 text-slate-600 hover:bg-slate-100"
              aria-label="Open sidebar"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-lg font-extrabold text-[#0B1F3A] truncate">{title}</h1>
              {subtitle && <p className="text-xs text-slate-500 truncate hidden sm:block">{subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {headerAction}
            {user && user.role !== "ADMIN" && (
              <Link
                href={`/${user.role.toLowerCase()}/notifications`}
                className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadNotifications > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-bold text-white">
                    {unreadNotifications > 9 ? "9+" : unreadNotifications}
                  </span>
                )}
              </Link>
            )}
            {user && (
              <Badge variant="blue" className="hidden sm:inline-flex">
                {ROLE_LABELS[user.role]}
              </Badge>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto animate-fade-up">
          {children}
        </main>
      </div>
    </div>
  );
}
