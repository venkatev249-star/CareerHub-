"use client";

import React from "react";
import { DashboardShell, type NavItem } from "@/components/layout/DashboardShell";
import { useAuth } from "@/components/providers/AuthProvider";

export function RecruiterLayoutShell({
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
  const { unreadNotifications } = useAuth();
  const navItems: NavItem[] = [
    { href: "/recruiter", label: "Overview", icon: "LayoutDashboard" },
    { href: "/recruiter/company", label: "Company Profile", icon: "Building2" },
    { href: "/recruiter/jobs/new", label: "Post New Job", icon: "PlusCircle" },
    { href: "/recruiter/jobs", label: "Manage Jobs", icon: "Briefcase" },
    { href: "/recruiter/applications", label: "Applications", icon: "Users" },
    { href: "/recruiter/candidates", label: "Candidates", icon: "UserCheck" },
    { href: "/recruiter/profile", label: "My Account", icon: "UserCog" },
    { href: "/recruiter/notifications", label: "Notifications", icon: "Bell", badge: unreadNotifications },
  ];

  return (
    <DashboardShell title={title} subtitle={subtitle} navItems={navItems} headerAction={headerAction}>
      {children}
    </DashboardShell>
  );
}
