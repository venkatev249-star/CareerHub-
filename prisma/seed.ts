import { PrismaClient, UserRole, JobType, ExperienceLevel, JobStatus, ApplicationStatus, SkillLevel, NotificationType } from "@prisma/client";
import bcrypt from "bcryptjs";
import { DEFAULT_JOB_CATEGORIES } from "../src/lib/default-categories";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding CareerHub database...");

  const adminEmail = process.env.SEED_ADMIN_EMAIL || "admin@careerhub.com";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "AdminPassword123!";
  const adminHash = await bcrypt.hash(adminPassword, 12);
  const demoHash = await bcrypt.hash("DemoPass123!", 12);

  // 1. Admin user
  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      name: "CareerHub Admin",
      email: adminEmail,
      passwordHash: adminHash,
      role: UserRole.ADMIN,
      isActive: true,
      emailVerified: true,
    },
  });

  // 2. Job Categories
  const categories: Record<string, string> = {};
  for (const cat of DEFAULT_JOB_CATEGORIES) {
    const saved = await prisma.jobCategory.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, description: cat.description, icon: cat.icon },
      create: cat,
    });
    categories[cat.slug] = saved.id;
  }

  // 3. Recruiters & Companies
  const recruiterSeeds = [
    {
      name: "Sarah Jenkins",
      email: "recruiter@novatech.io",
      jobTitle: "Head of Talent Acquisition",
      department: "People & Talent",
      company: {
        name: "NovaTech Systems",
        slug: "novatech-systems",
        industry: "Cloud & Enterprise Software",
        companySize: "501-1000",
        location: "San Francisco, CA",
        website: "https://novatech.example.com",
        foundedYear: 2017,
        email: "careers@novatech.example.com",
        description: "NovaTech Systems builds developer-first cloud infrastructure and real-time analytics platforms trusted by engineering teams across 40+ countries.",
        isVerified: true,
        isFeatured: true,
      },
    },
    {
      name: "Marcus Chen",
      email: "recruiter@finbridge.io",
      jobTitle: "Senior Technical Recruiter",
      department: "Talent",
      company: {
        name: "FinBridge Global",
        slug: "finbridge-global",
        industry: "Financial Technology",
        companySize: "201-500",
        location: "New York, NY",
        website: "https://finbridge.example.com",
        foundedYear: 2019,
        email: "hiring@finbridge.example.com",
        description: "FinBridge Global modernizes cross-border B2B payments, treasury automation, and compliance workflows for ambitious global enterprises.",
        isVerified: true,
        isFeatured: true,
      },
    },
    {
      name: "Priya Nair",
      email: "recruiter@medisphere.io",
      jobTitle: "People Operations Lead",
      department: "HR",
      company: {
        name: "MediSphere Health",
        slug: "medisphere-health",
        industry: "Healthcare & Biotech",
        companySize: "1001-5000",
        location: "Boston, MA",
        website: "https://medisphere.example.com",
        foundedYear: 2015,
        email: "talent@medisphere.example.com",
        description: "MediSphere Health combines clinical intelligence with compassionate digital care platforms serving millions of patients worldwide.",
        isVerified: true,
        isFeatured: true,
      },
    },
    {
      name: "David Morales",
      email: "recruiter@orbitdesign.io",
      jobTitle: "Studio Director",
      department: "Operations",
      company: {
        name: "Orbit Digital Studio",
        slug: "orbit-digital-studio",
        industry: "Design & Product Agency",
        companySize: "51-200",
        location: "Austin, TX",
        website: "https://orbitdesign.example.com",
        foundedYear: 2020,
        email: "jobs@orbitdesign.example.com",
        description: "Orbit Digital Studio partners with high-growth startups and Fortune 500 brands to craft memorable digital products, brands, and design systems.",
        isVerified: true,
        isFeatured: true,
      },
    },
  ];

  const companyRecords: Record<string, { id: string; recruiterId: string }> = {};

  for (const r of recruiterSeeds) {
    const user = await prisma.user.upsert({
      where: { email: r.email },
      update: {},
      create: {
        name: r.name,
        email: r.email,
        passwordHash: demoHash,
        role: UserRole.RECRUITER,
        isActive: true,
        emailVerified: true,
      },
    });

    const company = await prisma.company.upsert({
      where: { slug: r.company.slug },
      update: { isVerified: r.company.isVerified, isFeatured: r.company.isFeatured },
      create: {
        ...r.company,
        ownerId: user.id,
      },
    });

    await prisma.recruiterProfile.upsert({
      where: { userId: user.id },
      update: { companyId: company.id, isVerified: true },
      create: {
        userId: user.id,
        companyId: company.id,
        jobTitle: r.jobTitle,
        department: r.department,
        isVerified: true,
      },
    });

    companyRecords[r.company.slug] = { id: company.id, recruiterId: user.id };
  }

  // 4. Demo Candidates
  const candidate1 = await prisma.user.upsert({
    where: { email: "candidate@careerhub.com" },
    update: {},
    create: {
      name: "Alex Rivera",
      email: "candidate@careerhub.com",
      passwordHash: demoHash,
      role: UserRole.CANDIDATE,
      isActive: true,
      emailVerified: true,
    },
  });

  const candProfile1 = await prisma.candidateProfile.upsert({
    where: { userId: candidate1.id },
    update: {},
    create: {
      userId: candidate1.id,
      headline: "Senior Full-Stack Engineer · TypeScript, Next.js & PostgreSQL",
      bio: "Product-minded software engineer with 5+ years building scalable web applications, resilient APIs, and polished user experiences.",
      phone: "+1 (415) 555-0148",
      location: "San Francisco, CA",
      linkedinUrl: "https://linkedin.com/in/alexrivera-dev",
      githubUrl: "https://github.com/alexrivera-dev",
      currentTitle: "Full-Stack Software Engineer",
      yearsExperience: 5,
      expectedSalaryMin: 130000,
      expectedSalaryMax: 165000,
      preferredJobTypes: ["FULL_TIME", "REMOTE"],
      preferredLocations: ["San Francisco, CA", "Remote"],
      preferredCategories: ["Software Engineering", "Cloud & DevOps"],
      isOpenToWork: true,
    },
  });

  // Seed skills, education, experience idempotently
  const skillSeeds = [
    { name: "TypeScript", level: SkillLevel.EXPERT },
    { name: "React", level: SkillLevel.EXPERT },
    { name: "Next.js", level: SkillLevel.ADVANCED },
    { name: "Node.js", level: SkillLevel.ADVANCED },
    { name: "PostgreSQL", level: SkillLevel.ADVANCED },
    { name: "Prisma", level: SkillLevel.ADVANCED },
    { name: "Docker", level: SkillLevel.INTERMEDIATE },
    { name: "AWS", level: SkillLevel.INTERMEDIATE },
  ];
  for (const s of skillSeeds) {
    await prisma.skill.upsert({
      where: { candidateId_name: { candidateId: candProfile1.id, name: s.name } },
      update: {},
      create: { candidateId: candProfile1.id, ...s },
    });
  }

  const existingEdu = await prisma.education.count({ where: { candidateId: candProfile1.id } });
  if (existingEdu === 0) {
    await prisma.education.create({
      data: {
        candidateId: candProfile1.id,
        institution: "University of California, Berkeley",
        degree: "Bachelor of Science",
        fieldOfStudy: "Computer Science",
        startDate: new Date("2016-08-20"),
        endDate: new Date("2020-05-15"),
        grade: "3.8 GPA",
        description: "Focused on distributed systems, database engineering, and human-computer interaction.",
      },
    });
  }

  const existingExp = await prisma.experience.count({ where: { candidateId: candProfile1.id } });
  if (existingExp === 0) {
    await prisma.experience.createMany({
      data: [
        {
          candidateId: candProfile1.id,
          company: "CloudScale Labs",
          title: "Full-Stack Software Engineer",
          location: "San Francisco, CA",
          startDate: new Date("2022-06-01"),
          isCurrent: true,
          description: "Led architecture and rollout of customer analytics dashboard serving 80,000+ monthly active users using Next.js, TypeScript, and PostgreSQL.",
        },
        {
          candidateId: candProfile1.id,
          company: "BrightPath Software",
          title: "Software Engineer",
          location: "Remote",
          startDate: new Date("2020-06-15"),
          endDate: new Date("2022-05-20"),
          description: "Built RESTful APIs, automated CI/CD pipelines, and cut page load latency by 42% through server-side rendering and query tuning.",
        },
      ],
    });
  }

  const candidate2 = await prisma.user.upsert({
    where: { email: "maya.patel@example.com" },
    update: {},
    create: {
      name: "Maya Patel",
      email: "maya.patel@example.com",
      passwordHash: demoHash,
      role: UserRole.CANDIDATE,
      isActive: true,
      emailVerified: true,
    },
  });

  const candProfile2 = await prisma.candidateProfile.upsert({
    where: { userId: candidate2.id },
    update: {},
    create: {
      userId: candidate2.id,
      headline: "Lead Product Designer · Design Systems & SaaS UX",
      bio: "Designing intuitive enterprise experiences that balance clarity, accessibility, and measurable business outcomes.",
      location: "Austin, TX",
      currentTitle: "Senior Product Designer",
      yearsExperience: 6,
      expectedSalaryMin: 120000,
      expectedSalaryMax: 150000,
      preferredJobTypes: ["FULL_TIME", "REMOTE"],
      preferredLocations: ["Austin, TX", "Remote"],
      isOpenToWork: true,
    },
  });

  await prisma.skill.upsert({
    where: { candidateId_name: { candidateId: candProfile2.id, name: "Figma" } },
    update: {},
    create: { candidateId: candProfile2.id, name: "Figma", level: SkillLevel.EXPERT },
  });
  await prisma.skill.upsert({
    where: { candidateId_name: { candidateId: candProfile2.id, name: "Design Systems" } },
    update: {},
    create: { candidateId: candProfile2.id, name: "Design Systems", level: SkillLevel.EXPERT },
  });

  // 5. Jobs
  const jobSeeds = [
    {
      slug: "senior-full-stack-engineer-novatech",
      title: "Senior Full-Stack Engineer",
      companySlug: "novatech-systems",
      categorySlug: "software-engineering",
      location: "San Francisco, CA",
      isRemote: true,
      jobType: JobType.FULL_TIME,
      experienceLevel: ExperienceLevel.SENIOR,
      salaryMin: 150000,
      salaryMax: 195000,
      skillsRequired: ["TypeScript", "Next.js", "React", "Node.js", "PostgreSQL"],
      openings: 2,
      isFeatured: true,
      status: JobStatus.APPROVED,
      description: "Join NovaTech's core platform engineering group to design and ship high-throughput developer dashboards, real-time telemetry views, and API workflows used by thousands of engineering organizations.",
      responsibilities: "• Architect end-to-end features across Next.js, Node.js, and PostgreSQL\n• Partner with product designers to deliver fast, accessible interfaces\n• Mentor engineers through thoughtful design docs and code reviews\n• Improve observability, query performance, and automated test coverage",
      requirements: "• 5+ years of production full-stack engineering experience\n• Deep proficiency in TypeScript, React, Next.js, and relational databases\n• Experience designing secure REST APIs and background job systems\n• Strong communication and ownership mindset",
      benefits: "• Competitive equity package and annual bonuses\n• Comprehensive health, dental, and vision coverage\n• Remote-first flexibility with $1,500 home office stipend\n• $2,500 annual learning and conference budget",
      applicationDeadline: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
    },
    {
      slug: "staff-cloud-devops-engineer-novatech",
      title: "Staff Cloud & DevOps Engineer",
      companySlug: "novatech-systems",
      categorySlug: "cloud-devops",
      location: "Remote",
      isRemote: true,
      jobType: JobType.REMOTE,
      experienceLevel: ExperienceLevel.LEAD,
      salaryMin: 170000,
      salaryMax: 215000,
      skillsRequired: ["AWS", "Kubernetes", "Terraform", "Docker", "CI/CD"],
      openings: 1,
      isFeatured: true,
      status: JobStatus.APPROVED,
      description: "Lead multi-region infrastructure reliability, zero-downtime deployment pipelines, and cloud security posture across NovaTech's global platform.",
      responsibilities: "• Own Kubernetes cluster architecture and Terraform IaC modules\n• Define SLOs, incident response practices, and chaos testing\n• Optimize cloud spend and automated autoscaling policies",
      requirements: "• 6+ years managing production AWS/GCP environments\n• Hands-on experience with Kubernetes, Terraform, and GitOps\n• Track record scaling high-availability SaaS workloads",
      benefits: "• Equity and 401(k) matching\n• Unlimited PTO with mandatory minimums\n• Full health benefits for you and dependents",
      applicationDeadline: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
    },
    {
      slug: "machine-learning-engineer-medisphere",
      title: "Machine Learning Engineer",
      companySlug: "medisphere-health",
      categorySlug: "ai-machine-learning",
      location: "Boston, MA",
      isRemote: false,
      jobType: JobType.FULL_TIME,
      experienceLevel: ExperienceLevel.MID,
      salaryMin: 135000,
      salaryMax: 172000,
      skillsRequired: ["Python", "PyTorch", "SQL", "MLOps", "LLMs"],
      openings: 2,
      isFeatured: true,
      status: JobStatus.APPROVED,
      description: "Build clinically validated predictive models and NLP pipelines that help physicians surface timely insights and improve patient outcomes.",
      responsibilities: "• Train, evaluate, and monitor production ML models\n• Collaborate with clinical researchers and data engineers\n• Ensure HIPAA-compliant model serving and auditing",
      requirements: "• 3+ years building production ML systems in Python\n• Strong foundation in statistics, NLP, or healthcare data\n• Familiarity with Docker and cloud ML orchestration",
      benefits: "• Generous tuition reimbursement\n• Comprehensive medical & wellness benefits\n• Hybrid schedule (2 days on-site)",
      applicationDeadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
    {
      slug: "senior-product-designer-orbit",
      title: "Senior Product Designer",
      companySlug: "orbit-digital-studio",
      categorySlug: "product-design",
      location: "Austin, TX",
      isRemote: true,
      jobType: JobType.FULL_TIME,
      experienceLevel: ExperienceLevel.SENIOR,
      salaryMin: 120000,
      salaryMax: 152000,
      skillsRequired: ["Figma", "Design Systems", "Prototyping", "UX Research"],
      openings: 1,
      isFeatured: true,
      status: JobStatus.APPROVED,
      description: "Shape next-generation web and mobile products for ambitious technology companies alongside a multidisciplinary studio of designers and engineers.",
      responsibilities: "• Lead end-to-end UX discovery, wireframing, and visual design\n• Maintain scalable component libraries in Figma\n• Present design rationale directly to executive stakeholders",
      requirements: "• 4+ years of SaaS or product agency experience\n• Strong portfolio showcasing shipped web/mobile products\n• Mastery of Figma variables and accessible typography",
      benefits: "• 4-day summer Fridays\n• Creative hardware & software budget\n• Annual studio retreat",
      applicationDeadline: new Date(Date.now() + 40 * 24 * 60 * 60 * 1000),
    },
    {
      slug: "fintech-backend-engineer-finbridge",
      title: "Backend Software Engineer (Payments)",
      companySlug: "finbridge-global",
      categorySlug: "software-engineering",
      location: "New York, NY",
      isRemote: false,
      jobType: JobType.FULL_TIME,
      experienceLevel: ExperienceLevel.MID,
      salaryMin: 138000,
      salaryMax: 168000,
      skillsRequired: ["Node.js", "PostgreSQL", "TypeScript", "REST APIs", "Redis"],
      openings: 3,
      isFeatured: true,
      status: JobStatus.APPROVED,
      description: "Engineer high-integrity ledger services, reconciliation pipelines, and real-time payment rails powering billions in annual B2B volume.",
      responsibilities: "• Build idempotent APIs and transactional PostgreSQL workflows\n• Integrate with global banking partners and webhook providers\n• Uphold rigorous auditability and security standards",
      requirements: "• 3+ years of backend engineering with relational databases\n• Strong grasp of concurrency, transactions, and testing\n• Interest in fintech and distributed systems",
      benefits: "• Annual performance bonus\n• Commuter & lunch stipend\n• 401(k) match up to 5%",
      applicationDeadline: new Date(Date.now() + 35 * 24 * 60 * 60 * 1000),
    },
    {
      slug: "financial-analyst-finbridge",
      title: "Senior Financial Analyst",
      companySlug: "finbridge-global",
      categorySlug: "finance-accounting",
      location: "New York, NY",
      isRemote: true,
      jobType: JobType.FULL_TIME,
      experienceLevel: ExperienceLevel.SENIOR,
      salaryMin: 105000,
      salaryMax: 132000,
      skillsRequired: ["Financial Modeling", "SQL", "Excel", "FP&A", "Forecasting"],
      openings: 1,
      isFeatured: false,
      status: JobStatus.APPROVED,
      description: "Drive SaaS cohort forecasting, unit economics analysis, and executive board reporting for a fast-scaling global fintech.",
      responsibilities: "• Build dynamic revenue and cash-flow models\n• Partner with department leads on annual budgeting\n• Automate KPI dashboards with BI and SQL tooling",
      requirements: "• 4+ years in FP&A, investment banking, or SaaS finance\n• Advanced modeling skills and strong SQL literacy",
      benefits: "• Hybrid work policy\n• Health & dental coverage\n• Equity participation",
      applicationDeadline: new Date(Date.now() + 50 * 24 * 60 * 60 * 1000),
    },
    {
      slug: "growth-marketing-manager-orbit",
      title: "Growth Marketing Manager",
      companySlug: "orbit-digital-studio",
      categorySlug: "marketing-growth",
      location: "Remote",
      isRemote: true,
      jobType: JobType.REMOTE,
      experienceLevel: ExperienceLevel.MID,
      salaryMin: 88000,
      salaryMax: 112000,
      skillsRequired: ["SEO", "Content Strategy", "Analytics", "Paid Acquisition", "CRM"],
      openings: 1,
      isFeatured: true,
      status: JobStatus.APPROVED,
      description: "Own full-funnel demand generation, thought leadership campaigns, and conversion optimization across digital channels.",
      responsibilities: "• Launch and optimize multi-channel acquisition experiments\n• Collaborate on case studies, web copy, and SEO growth\n• Report pipeline attribution and ROI weekly",
      requirements: "• 3+ years in B2B SaaS or agency growth marketing\n• Data-driven mindset with hands-on analytics experience",
      benefits: "• Fully remote team\n• Professional growth stipend\n• Flexible hours",
      applicationDeadline: new Date(Date.now() + 25 * 24 * 60 * 60 * 1000),
    },
    {
      slug: "enterprise-account-executive-finbridge",
      title: "Enterprise Account Executive",
      companySlug: "finbridge-global",
      categorySlug: "sales-business",
      location: "Chicago, IL",
      isRemote: true,
      jobType: JobType.FULL_TIME,
      experienceLevel: ExperienceLevel.SENIOR,
      salaryMin: 110000,
      salaryMax: 150000,
      skillsRequired: ["B2B Sales", "Negotiation", "Salesforce", "Enterprise SaaS"],
      openings: 2,
      isFeatured: false,
      status: JobStatus.APPROVED,
      description: "Partner with CFOs and treasury leaders to bring modern global payments infrastructure to mid-market and enterprise organizations.",
      responsibilities: "• Manage full-cycle enterprise sales from discovery to close\n• Build multi-threaded executive relationships\n• Exceed quarterly ARR targets",
      requirements: "• 5+ years closing complex B2B SaaS deals\n• Experience in fintech or payments strongly preferred",
      benefits: "• Uncapped commission structure\n• President's Club incentive trip\n• Full health benefits",
      applicationDeadline: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
    },
    {
      slug: "software-engineering-intern-novatech",
      title: "Software Engineering Intern",
      companySlug: "novatech-systems",
      categorySlug: "software-engineering",
      location: "San Francisco, CA",
      isRemote: true,
      jobType: JobType.INTERNSHIP,
      experienceLevel: ExperienceLevel.ENTRY,
      salaryMin: 55000,
      salaryMax: 68000,
      skillsRequired: ["JavaScript", "TypeScript", "React", "Git", "SQL"],
      openings: 4,
      isFeatured: false,
      status: JobStatus.APPROVED,
      description: "Spend 12 weeks shipping real production features alongside senior engineers on NovaTech's web platform and developer CLI.",
      responsibilities: "• Deliver a scoped product feature from RFC to production\n• Participate in daily standups, code reviews, and tech talks\n• Write unit and integration tests",
      requirements: "• Currently pursuing a CS or related degree (or bootcamp grad)\n• Solid fundamentals in JavaScript/TypeScript and web development",
      benefits: "• Competitive monthly stipend\n• Dedicated engineering mentor\n• Return-offer pathway for full-time roles",
      applicationDeadline: new Date(Date.now() + 70 * 24 * 60 * 60 * 1000),
    },
    {
      slug: "people-operations-specialist-medisphere",
      title: "People Operations Specialist",
      companySlug: "medisphere-health",
      categorySlug: "human-resources",
      location: "Boston, MA",
      isRemote: false,
      jobType: JobType.PART_TIME,
      experienceLevel: ExperienceLevel.ENTRY,
      salaryMin: 52000,
      salaryMax: 65000,
      skillsRequired: ["Onboarding", "HRIS", "Communication", "Recruiting Coordination"],
      openings: 1,
      isFeatured: false,
      status: JobStatus.APPROVED,
      description: "Support candidate experience, employee onboarding, and HRIS operations for our growing clinical and engineering teams.",
      responsibilities: "• Coordinate interview panels and candidate feedback\n• Run seamless new-hire onboarding sessions\n• Maintain accurate employee documentation",
      requirements: "• 1-2 years of HR or recruiting coordination experience\n• Strong attention to detail and empathy",
      benefits: "• Flexible part-time schedule (24 hrs/week)\n• Health & wellness allowance",
      applicationDeadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
    {
      slug: "data-analytics-lead-medisphere",
      title: "Clinical Data Analytics Lead",
      companySlug: "medisphere-health",
      categorySlug: "data-science",
      location: "Remote",
      isRemote: true,
      jobType: JobType.CONTRACT,
      experienceLevel: ExperienceLevel.LEAD,
      salaryMin: 145000,
      salaryMax: 180000,
      skillsRequired: ["SQL", "Python", "dbt", "Snowflake", "Data Governance"],
      openings: 1,
      isFeatured: false,
      status: JobStatus.PENDING,
      description: "Lead our analytics engineering modernization project, building trusted semantic layers and executive care-quality dashboards.",
      responsibilities: "• Design scalable dbt models and data quality tests\n• Align KPI definitions across clinical and business teams",
      requirements: "• 5+ years in analytics engineering or BI leadership\n• Deep SQL and Snowflake experience",
      benefits: "• 12-month extendable contract\n• 100% remote",
      applicationDeadline: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
    },
  ];

  const createdJobs: Record<string, { id: string; recruiterId: string; title: string }> = {};
  for (const j of jobSeeds) {
    const comp = companyRecords[j.companySlug];
    const catId = categories[j.categorySlug];
    const job = await prisma.job.upsert({
      where: { slug: j.slug },
      update: {},
      create: {
        slug: j.slug,
        title: j.title,
        companyId: comp.id,
        recruiterId: comp.recruiterId,
        categoryId: catId,
        description: j.description,
        responsibilities: j.responsibilities,
        requirements: j.requirements,
        benefits: j.benefits,
        location: j.location,
        isRemote: j.isRemote,
        jobType: j.jobType,
        experienceLevel: j.experienceLevel,
        salaryMin: j.salaryMin,
        salaryMax: j.salaryMax,
        skillsRequired: j.skillsRequired,
        openings: j.openings,
        isFeatured: j.isFeatured,
        status: j.status,
        applicationDeadline: j.applicationDeadline,
        viewsCount: Math.floor(Math.random() * 240) + 40,
      },
    });
    createdJobs[j.slug] = { id: job.id, recruiterId: comp.recruiterId, title: job.title };
  }

  // 6. Applications & Saved Jobs
  const app1Job = createdJobs["senior-full-stack-engineer-novatech"];
  await prisma.application.upsert({
    where: { jobId_candidateId: { jobId: app1Job.id, candidateId: candidate1.id } },
    update: {},
    create: {
      jobId: app1Job.id,
      candidateId: candidate1.id,
      coverLetter: "I am excited to apply for the Senior Full-Stack Engineer role at NovaTech Systems. Over the last 5 years I have shipped high-scale TypeScript, Next.js, and PostgreSQL applications serving tens of thousands of users.",
      expectedSalary: 165000,
      status: ApplicationStatus.INTERVIEW,
      recruiterNotes: "Strong Next.js & PostgreSQL background. Moving to technical panel.",
      interviewDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
    },
  });

  const app2Job = createdJobs["fintech-backend-engineer-finbridge"];
  await prisma.application.upsert({
    where: { jobId_candidateId: { jobId: app2Job.id, candidateId: candidate1.id } },
    update: {},
    create: {
      jobId: app2Job.id,
      candidateId: candidate1.id,
      coverLetter: "I would love to contribute to FinBridge's resilient payment APIs and transactional PostgreSQL architecture.",
      expectedSalary: 155000,
      status: ApplicationStatus.UNDER_REVIEW,
    },
  });

  const app3Job = createdJobs["senior-product-designer-orbit"];
  await prisma.application.upsert({
    where: { jobId_candidateId: { jobId: app3Job.id, candidateId: candidate2.id } },
    update: {},
    create: {
      jobId: app3Job.id,
      candidateId: candidate2.id,
      coverLetter: "As a systems-minded product designer with 6 years in SaaS UX, I admire Orbit's craft and would love to join the studio.",
      expectedSalary: 138000,
      status: ApplicationStatus.SHORTLISTED,
      recruiterNotes: "Impressive portfolio and Figma systems expertise.",
    },
  });

  await prisma.savedJob.upsert({
    where: { jobId_userId: { jobId: createdJobs["staff-cloud-devops-engineer-novatech"].id, userId: candidate1.id } },
    update: {},
    create: { jobId: createdJobs["staff-cloud-devops-engineer-novatech"].id, userId: candidate1.id },
  });
  await prisma.savedJob.upsert({
    where: { jobId_userId: { jobId: createdJobs["machine-learning-engineer-medisphere"].id, userId: candidate1.id } },
    update: {},
    create: { jobId: createdJobs["machine-learning-engineer-medisphere"].id, userId: candidate1.id },
  });

  // 7. Notifications
  const notifCount = await prisma.notification.count({ where: { userId: candidate1.id } });
  if (notifCount === 0) {
    await prisma.notification.createMany({
      data: [
        {
          userId: candidate1.id,
          title: "Interview Scheduled",
          message: "NovaTech Systems moved your application for Senior Full-Stack Engineer to Interview stage.",
          type: NotificationType.INTERVIEW,
          link: "/candidate/applications",
        },
        {
          userId: candidate1.id,
          title: "Application Under Review",
          message: "FinBridge Global is reviewing your application for Backend Software Engineer (Payments).",
          type: NotificationType.STATUS_UPDATE,
          link: "/candidate/applications",
        },
        {
          userId: app1Job.recruiterId,
          title: "New Application Received",
          message: "Alex Rivera applied for Senior Full-Stack Engineer.",
          type: NotificationType.APPLICATION,
          link: "/recruiter/applications",
        },
        {
          userId: admin.id,
          title: "Job Pending Approval",
          message: "Clinical Data Analytics Lead at MediSphere Health is awaiting admin review.",
          type: NotificationType.SYSTEM,
          link: "/admin/jobs",
        },
      ],
    });
  }

  // 8. Activity Logs
  const actCount = await prisma.activityLog.count();
  if (actCount === 0) {
    await prisma.activityLog.createMany({
      data: [
        {
          actorId: admin.id,
          action: "PLATFORM_INITIALIZED",
          entityType: "System",
          details: "CareerHub database initialized with categories, companies, jobs, and demo accounts.",
        },
        {
          actorId: app1Job.recruiterId,
          action: "JOB_POSTED",
          entityType: "Job",
          entityId: app1Job.id,
          details: "Published Senior Full-Stack Engineer at NovaTech Systems.",
        },
        {
          actorId: candidate1.id,
          action: "APPLICATION_SUBMITTED",
          entityType: "Application",
          details: "Applied to Senior Full-Stack Engineer at NovaTech Systems.",
        },
      ],
    });
  }

  console.log("Seed completed successfully!");
  console.log("Admin Login:     ", adminEmail, "/", adminPassword);
  console.log("Recruiter Login:  recruiter@novatech.io / DemoPass123!");
  console.log("Candidate Login:  candidate@careerhub.com / DemoPass123!");
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
