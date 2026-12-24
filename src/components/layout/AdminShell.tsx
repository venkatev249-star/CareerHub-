"use client";

import React from "react";
import { DashboardShell, type NavItem } from "@/components/layout/DashboardShell";

const ADMIN_NAV: NavItem[] = [
  { href: "/admin", label: "Overview", icon: "LayoutDashboard" },
  { href: "/admin/jobs", label: "Manage Jobs", icon: "Briefcase" },
  { href: "/admin/users", label: "Users & Roles", icon: "Users" },
  { href: "/admin/companies", label: "Companies", icon: "Building2" },
  { href: "/admin/categories", label: "Categories", icon: "FolderKanban" },
  { href: "/admin/applications", label: "Applications", icon: "Send" },
  { href: "/admin/messages", label: "Contact Messages", icon: "MessageSquare" },
  { href: "/admin/activity", label: "Activity Log", icon: "ScrollText" },
];

export function AdminLayoutShell({
  title,
  subtitle,
  children,
  headerAction,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  headerAction?: React.ReactNode;
}) {
  return (
    <DashboardShell title={title} subtitle={subtitle} navItems={ADMIN_NAV} headerAction={headerAction}>
      {children}
    </DashboardShell>
  );
}
