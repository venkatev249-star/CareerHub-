import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().trim().email("Please enter a valid email address").toLowerCase(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(100)
    .regex(/[A-Za-z]/, "Password must contain at least one letter")
    .regex(/[0-9]/, "Password must contain at least one number"),
  role: z.enum(["CANDIDATE", "RECRUITER"]),
  companyName: z.string().trim().min(2).max(120).optional(),
  jobTitle: z.string().trim().max(100).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address").toLowerCase(),
  password: z.string().min(1, "Password is required"),
  expectedRole: z.enum(["CANDIDATE", "RECRUITER", "ADMIN"]).optional(),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address").toLowerCase(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10, "Invalid reset token"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(100)
    .regex(/[A-Za-z]/, "Password must contain at least one letter")
    .regex(/[0-9]/, "Password must contain at least one number"),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(100)
    .regex(/[A-Za-z]/, "Password must contain at least one letter")
    .regex(/[0-9]/, "Password must contain at least one number"),
});

export const candidateProfileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  headline: z.string().trim().max(160).optional().nullable(),
  bio: z.string().trim().max(2500).optional().nullable(),
  phone: z.string().trim().max(40).optional().nullable(),
  location: z.string().trim().max(120).optional().nullable(),
  website: z.string().trim().max(200).optional().nullable(),
  linkedinUrl: z.string().trim().max(200).optional().nullable(),
  githubUrl: z.string().trim().max(200).optional().nullable(),
  currentTitle: z.string().trim().max(120).optional().nullable(),
  yearsExperience: z.coerce.number().int().min(0).max(60).optional(),
  expectedSalaryMin: z.coerce.number().int().min(0).max(10000000).optional().nullable(),
  expectedSalaryMax: z.coerce.number().int().min(0).max(10000000).optional().nullable(),
  salaryCurrency: z.string().trim().max(8).optional(),
  preferredJobTypes: z.array(z.string()).optional(),
  preferredLocations: z.array(z.string()).optional(),
  preferredCategories: z.array(z.string()).optional(),
  isOpenToWork: z.boolean().optional(),
});

export const educationSchema = z.object({
  institution: z.string().trim().min(2, "Institution is required").max(160),
  degree: z.string().trim().min(2, "Degree is required").max(120),
  fieldOfStudy: z.string().trim().max(120).optional().nullable(),
  startDate: z.string().min(1, "Start date is required"),
  endDate: z.string().optional().nullable(),
  isCurrent: z.boolean().optional(),
  grade: z.string().trim().max(40).optional().nullable(),
  description: z.string().trim().max(1500).optional().nullable(),
});

export const experienceSchema = z.object({
  company: z.string().trim().min(2, "Company is required").max(160),
  title: z.string().trim().min(2, "Job title is required").max(120),
  location: z.string().trim().max(120).optional().nullable(),
  startDate: z.string().min(1, "Start date is required"),
  endDate: z.string().optional().nullable(),
  isCurrent: z.boolean().optional(),
  description: z.string().trim().max(2000).optional().nullable(),
});

export const skillSchema = z.object({
  name: z.string().trim().min(1, "Skill name is required").max(60),
  level: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED", "EXPERT"]).default("INTERMEDIATE"),
});

export const companySchema = z.object({
  name: z.string().trim().min(2, "Company name is required").max(140),
  description: z.string().trim().max(3000).optional().nullable(),
  industry: z.string().trim().max(100).optional().nullable(),
  companySize: z.string().trim().max(40).optional().nullable(),
  website: z.string().trim().max(200).optional().nullable(),
  location: z.string().trim().max(140).optional().nullable(),
  foundedYear: z.coerce.number().int().min(1800).max(2030).optional().nullable(),
  email: z.string().trim().email().optional().nullable().or(z.literal("")),
  phone: z.string().trim().max(40).optional().nullable(),
  linkedinUrl: z.string().trim().max(200).optional().nullable(),
});

export const recruiterProfileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  jobTitle: z.string().trim().max(100).optional().nullable(),
  phone: z.string().trim().max(40).optional().nullable(),
  department: z.string().trim().max(100).optional().nullable(),
});

export const jobSchema = z.object({
  title: z.string().trim().min(3, "Job title must be at least 3 characters").max(160),
  categoryId: z.string().min(1, "Category is required"),
  description: z.string().trim().min(20, "Description must be at least 20 characters").max(10000),
  responsibilities: z.string().trim().max(6000).optional().nullable(),
  requirements: z.string().trim().max(6000).optional().nullable(),
  benefits: z.string().trim().max(4000).optional().nullable(),
  location: z.string().trim().min(2, "Location is required").max(140),
  isRemote: z.boolean().optional().default(false),
  jobType: z.enum(["FULL_TIME", "PART_TIME", "INTERNSHIP", "CONTRACT", "REMOTE"]),
  experienceLevel: z.enum(["ENTRY", "MID", "SENIOR", "LEAD", "EXECUTIVE"]),
  salaryMin: z.coerce.number().int().min(0).max(10000000).optional().nullable(),
  salaryMax: z.coerce.number().int().min(0).max(10000000).optional().nullable(),
  salaryCurrency: z.string().trim().max(8).optional().default("USD"),
  showSalary: z.boolean().optional().default(true),
  skillsRequired: z.array(z.string().trim().min(1).max(50)).max(25).optional().default([]),
  openings: z.coerce.number().int().min(1).max(500).optional().default(1),
  applicationDeadline: z.string().optional().nullable(),
  status: z.enum(["DRAFT", "PENDING", "CLOSED"]).optional(),
});

export const applicationUpdateSchema = z.object({
  status: z.enum(["APPLIED", "UNDER_REVIEW", "SHORTLISTED", "INTERVIEW", "REJECTED", "HIRED"]).optional(),
  recruiterNotes: z.string().trim().max(3000).optional().nullable(),
  interviewDate: z.string().optional().nullable(),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(80),
  description: z.string().trim().max(300).optional().nullable(),
  icon: z.string().trim().max(40).optional().default("Briefcase"),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(100),
  email: z.string().trim().email("Please enter a valid email address"),
  subject: z.string().trim().min(3, "Subject is required").max(160),
  message: z.string().trim().min(10, "Message must be at least 10 characters").max(4000),
});
