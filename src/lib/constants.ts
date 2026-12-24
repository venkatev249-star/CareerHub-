import type { ApplicationStatus, ExperienceLevel, JobStatus, JobType, SkillLevel, UserRole } from "@prisma/client";

export const JOB_TYPE_LABELS: Record<JobType, string> = {
  FULL_TIME: "Full-time",
  PART_TIME: "Part-time",
  INTERNSHIP: "Internship",
  CONTRACT: "Contract",
  REMOTE: "Remote",
};

export const EXPERIENCE_LEVEL_LABELS: Record<ExperienceLevel, string> = {
  ENTRY: "Entry Level",
  MID: "Mid Level",
  SENIOR: "Senior Level",
  LEAD: "Lead / Staff",
  EXECUTIVE: "Executive",
};

export const JOB_STATUS_LABELS: Record<JobStatus, string> = {
  DRAFT: "Draft",
  PENDING: "Pending Review",
  APPROVED: "Active",
  REJECTED: "Rejected",
  CLOSED: "Closed",
};

export const JOB_STATUS_STYLES: Record<JobStatus, string> = {
  DRAFT: "bg-slate-100 text-slate-700 border-slate-200",
  PENDING: "bg-amber-50 text-amber-700 border-amber-200",
  APPROVED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  REJECTED: "bg-rose-50 text-rose-700 border-rose-200",
  CLOSED: "bg-slate-100 text-slate-600 border-slate-300",
};

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  APPLIED: "Applied",
  UNDER_REVIEW: "Under Review",
  SHORTLISTED: "Shortlisted",
  INTERVIEW: "Interview",
  REJECTED: "Rejected",
  HIRED: "Hired",
};

export const APPLICATION_STATUS_STYLES: Record<ApplicationStatus, string> = {
  APPLIED: "bg-sky-50 text-sky-700 border-sky-200",
  UNDER_REVIEW: "bg-indigo-50 text-indigo-700 border-indigo-200",
  SHORTLISTED: "bg-blue-50 text-blue-700 border-blue-200",
  INTERVIEW: "bg-amber-50 text-amber-700 border-amber-200",
  REJECTED: "bg-rose-50 text-rose-700 border-rose-200",
  HIRED: "bg-emerald-50 text-emerald-700 border-emerald-200",
};

export const APPLICATION_STATUS_ORDER: ApplicationStatus[] = [
  "APPLIED",
  "UNDER_REVIEW",
  "SHORTLISTED",
  "INTERVIEW",
  "HIRED",
];

export const SKILL_LEVEL_LABELS: Record<SkillLevel, string> = {
  BEGINNER: "Beginner",
  INTERMEDIATE: "Intermediate",
  ADVANCED: "Advanced",
  EXPERT: "Expert",
};

export const ROLE_LABELS: Record<UserRole, string> = {
  CANDIDATE: "Candidate",
  RECRUITER: "Recruiter",
  ADMIN: "Administrator",
};

export const COMPANY_SIZES = [
  "1-10",
  "11-50",
  "51-200",
  "201-500",
  "501-1000",
  "1001-5000",
  "5000+",
];

export const DASHBOARD_HOME: Record<UserRole, string> = {
  CANDIDATE: "/candidate",
  RECRUITER: "/recruiter",
  ADMIN: "/admin",
};

const VALID_USER_ROLES = new Set<UserRole>(["CANDIDATE", "RECRUITER", "ADMIN"]);

export function normalizeUserRole(role: unknown): UserRole | null {
  if (typeof role !== "string") return null;
  const upper = role.trim().toUpperCase() as UserRole;
  return VALID_USER_ROLES.has(upper) ? upper : null;
}

export function getDashboardPath(role: UserRole): string {
  return DASHBOARD_HOME[role];
}

export function resolvePostLoginRedirect(role: UserRole, nextPath?: string | null): string {
  const home = getDashboardPath(role);
  if (!nextPath || typeof nextPath !== "string") return home;

  const trimmed = nextPath.trim();
  // Only allow safe relative paths (prevent open redirects)
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) {
    return home;
  }

  const pathname = trimmed.split("?")[0].split("#")[0];

  // Never bounce back to auth pages
  const authPaths = ["/login", "/register", "/admin/login", "/forgot-password", "/reset-password"];
  if (authPaths.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    return home;
  }

  // Enforce role-compatible dashboard targets — ignore cross-role `next` params
  const rolePrefixes: Array<{ prefix: string; requiredRole: UserRole }> = [
    { prefix: "/candidate", requiredRole: "CANDIDATE" },
    { prefix: "/recruiter", requiredRole: "RECRUITER" },
    { prefix: "/admin", requiredRole: "ADMIN" },
  ];
  const matched = rolePrefixes.find((r) => pathname === r.prefix || pathname.startsWith(`${r.prefix}/`));
  if (matched && matched.requiredRole !== role) {
    return home;
  }

  return trimmed;
}
