"use client";

import React from "react";
import { DashboardShell, type NavItem } from "@/components/layout/DashboardShell";
import { useAuth } from "@/components/providers/AuthProvider";

export function CandidateLayoutShell({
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
    { href: "/candidate", label: "Overview", icon: "LayoutDashboard" },
    { href: "/candidate/profile", label: "Profile & Preferences", icon: "UserCog" },
    { href: "/candidate/resumes", label: "Resumes", icon: "FileText" },
    { href: "/candidate/experience", label: "Skills & Experience", icon: "Award" },
    { href: "/candidate/applications", label: "Applied Jobs", icon: "Send" },
    { href: "/candidate/saved", label: "Saved Jobs", icon: "Bookmark" },
    { href: "/candidate/notifications", label: "Notifications", icon: "Bell", badge: unreadNotifications },
  ];

  return (
    <DashboardShell title={title} subtitle={subtitle} navItems={navItems} headerAction={headerAction}>
      {children}
    </DashboardShell>
  );
}
