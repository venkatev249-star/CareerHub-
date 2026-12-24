# CareerHub – Smart Job Portal

A complete, production-ready, full-stack Job Portal built with **Next.js (App Router)**, **React 19**, **TypeScript**, **PostgreSQL**, **Prisma ORM**, **Tailwind CSS**, **Zod**, and pluggable **Cloud File Storage** (AWS S3 / Cloudflare R2 / Cloudinary / Local fallback).

---

## Key Features

### Public Platform
- Modern responsive landing page with **Hero job search**, **Popular Categories**, **Featured Jobs**, **Top Hiring Companies**, **How It Works**, **Testimonials**, and live **PostgreSQL statistics**.
- Full **Job Search & Filtering** by keyword, location, category, job type (Full-time, Part-time, Internship, Contract, Remote), experience level, salary range, remote flag, sorting, and pagination.
- **Job Details & Application** page with company profile, duplicate-application prevention, resume picker/upload, cover letter, and expected salary.
- **Companies Directory** and dedicated company profile pages showing open jobs.
- **About** and **Contact** pages (contact inquiries are stored in PostgreSQL and reviewed in the Admin inbox).

### Authentication & Security
- Role-based authentication for **Candidates**, **Recruiters**, and **Administrators**.
- Password hashing with `bcryptjs` (cost 12).
- Signed HTTP-only JWT session cookies (`jose`, `HS256`, `SameSite=Lax`, `Secure` in production).
- **Forgot Password / Reset Password** flow using SHA-256 hashed, time-limited tokens (SMTP via Nodemailer or dev preview link when SMTP is unset).
- Route protection via Next.js `middleware.ts` and database-verified API authorization guards (`requireAuth`, `requireRole`).
- Duplicate email prevention, Zod schema validation on all endpoints, and SQL-injection protection via Prisma.

### Candidate Dashboard (`/candidate`)
- Profile overview with completeness score and real application stats.
- Personal information, **profile photo upload**, social links, and job preferences.
- **Resume Manager**: upload/download/delete PDF, DOC, or DOCX resumes (magic-byte validated, max 5 MB) and set a primary resume.
- **Skills**, **Work Experience**, and **Education** CRUD management.
- **Applied Jobs** tracker with visual status pipeline (`Applied → Under Review → Shortlisted → Interview → Hired / Rejected`), interview date/time, and withdrawal option.
- **Saved Jobs** list and **Notifications** center.

### Recruiter Dashboard (`/recruiter`)
- Overview with hiring pipeline breakdown and live job stats.
- **Company Profile** management with logo upload.
- **Post, Edit, Close, and Delete Jobs** (recruiters can only manage their own jobs and applicants).
- **Applications & Candidates Manager**: search/filter applicants, view full candidate profiles, securely download resumes, shortlist, reject, schedule interviews, add private notes, and trigger candidate notifications automatically.

### Admin Dashboard (`/admin`)
- Dedicated secure admin login at `/admin/login`.
- Platform overview with real-time counts, status breakdowns, recent users, and audit activity.
- **Job Moderation**: approve, reject (with feedback reason sent to recruiter), feature, or remove listings.
- **User Management**: search, filter by role, suspend/activate, or delete accounts.
- **Company Management**: verify/unverify, feature, or remove companies.
- **Category CRUD**, **All Applications**, **Contact Messages Inbox**, and **Platform Activity Log**.

---

## Tech Stack

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide React, Sonner
- **Backend:** Next.js Route Handlers (Node.js runtime)
- **Database & ORM:** PostgreSQL + Prisma 6
- **Validation:** Zod
- **Storage:** AWS S3 / Cloudflare R2 / MinIO (`@aws-sdk/client-s3`), Cloudinary, or local disk (`storage/uploads/`) served through auth-protected `/api/files/[...key]`

---

## Database Models (PostgreSQL)

`users`, `candidate_profiles`, `recruiter_profiles`, `companies`, `job_categories`, `jobs`, `applications`, `saved_jobs`, `resumes`, `education`, `experience`, `skills`, `notifications`, `contact_messages`, `activity_logs`.

See [`prisma/schema.prisma`](prisma/schema.prisma) for full relations, foreign keys, unique constraints, and indexes.

---

## Local Setup

### 1. Prerequisites
- **Node.js** 18+ (tested on Node 20/24)
- **PostgreSQL** 14+ (local install, Docker, Neon, Supabase, or Render Postgres)

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your PostgreSQL connection string and a strong `SESSION_SECRET`:
```bash
cp .env.example .env
```

Generate a secure session secret:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 4. Push Schema / Migrate & Seed Database
```bash
npm run db:generate
npm run db:push
npm run db:seed
```
*(For production migrations, run `npx prisma migrate dev --name init` locally to commit migration SQL files, then `npm run db:migrate:deploy` in production.)*

### 5. Run Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

---

## Demo Accounts (created by `npm run db:seed`)

| Role | Email | Password | Portal |
| --- | --- | --- | --- |
| **Admin** | `admin@careerhub.com` | `AdminPassword123!` | `/admin/login` |
| **Recruiter** | `recruiter@novatech.io` | `DemoPass123!` | `/login` |
| **Candidate** | `candidate@careerhub.com` | `DemoPass123!` | `/login` |

> Override admin credentials via `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` in `.env`.

---

## Cloud File Storage Configuration

Set `STORAGE_PROVIDER` in `.env`:

- **`local`** (default for local development): stores files in `storage/uploads/` and serves resumes exclusively to authorized owners, relevant recruiters, and admins via `/api/files/[...key]`.
- **`s3`** (recommended for production — AWS S3, Cloudflare R2, DigitalOcean Spaces, MinIO):
  ```env
  STORAGE_PROVIDER="s3"
  S3_BUCKET="your-bucket-name"
  S3_REGION="us-east-1"
  S3_ENDPOINT="" # Optional for R2/MinIO
  S3_ACCESS_KEY_ID="..."
  S3_SECRET_ACCESS_KEY="..."
  S3_PUBLIC_URL="" # Optional CDN base URL for avatars/logos
  ```
- **`cloudinary`**:
  ```env
  STORAGE_PROVIDER="cloudinary"
  CLOUDINARY_CLOUD_NAME="..."
  CLOUDINARY_API_KEY="..."
  CLOUDINARY_API_SECRET="..."
  ```

---

## Deployment

### Deploy on Render (Blueprint Included)
This repo includes [`render.yaml`](render.yaml) which provisions both the **Next.js web service** and a **PostgreSQL database**:
1. Push this repository to GitHub/GitLab.
2. In Render, choose **New → Blueprint** and select this repository.
3. Configure `NEXT_PUBLIC_APP_URL` and your cloud storage env vars (`S3_*` or `CLOUDINARY_*`).
4. Deploy — Render builds the app, runs `prisma migrate deploy`, and starts the production server with `/api/health` health checks.

### Deploy on Vercel
1. Connect your repository in Vercel.
2. Attach a managed PostgreSQL database (Neon, Supabase, or Vercel Postgres) and set `DATABASE_URL`.
3. Set `SESSION_SECRET`, `NEXT_PUBLIC_APP_URL`, and `STORAGE_PROVIDER=s3` (or `cloudinary`).
4. Build command: `npm run build` (automatically runs `prisma generate && next build`).
5. Push your schema and seed once against the production `DATABASE_URL`:
   ```bash
   npx prisma db push && npm run db:seed
   ```

---

## Useful Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start Next.js development server |
| `npm run build` | Generate Prisma Client and build for production |
| `npm run start` | Start production server |
| `npm run typecheck` | Run TypeScript type checking |
| `npm run db:push` | Sync Prisma schema to PostgreSQL |
| `npm run db:seed` | Seed categories, companies, jobs, and demo users |
| `npm run db:studio` | Open Prisma Studio database viewer |
