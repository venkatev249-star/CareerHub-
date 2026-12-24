export interface DefaultJobCategory {
  name: string;
  slug: string;
  icon: string;
  description: string;
}

export const DEFAULT_JOB_CATEGORIES: DefaultJobCategory[] = [
  {
    name: "IT & Software",
    slug: "it-software",
    icon: "Code2",
    description: "Information technology, enterprise software, IT support, and systems roles.",
  },
  {
    name: "AI & Machine Learning",
    slug: "ai-machine-learning",
    icon: "BrainCircuit",
    description: "Artificial intelligence, deep learning, NLP, computer vision, and MLOps roles.",
  },
  {
    name: "Web Development",
    slug: "web-development",
    icon: "Globe",
    description: "Frontend, backend, full-stack web engineering, and web platform development.",
  },
  {
    name: "Data Science",
    slug: "data-science",
    icon: "BarChart3",
    description: "Data analysis, business intelligence, statistical modeling, and data engineering.",
  },
  {
    name: "Software Engineering",
    slug: "software-engineering",
    icon: "Terminal",
    description: "Full-stack, backend, frontend, distributed systems, and platform engineering roles.",
  },
  {
    name: "Mobile Development",
    slug: "mobile-development",
    icon: "Smartphone",
    description: "iOS, Android, React Native, and Flutter mobile application engineering.",
  },
  {
    name: "Cloud & DevOps",
    slug: "cloud-devops",
    icon: "Cloud",
    description: "Cloud architecture, SRE, Kubernetes, CI/CD, and infrastructure automation.",
  },
  {
    name: "Cybersecurity",
    slug: "cybersecurity",
    icon: "Shield",
    description: "Security engineering, penetration testing, SOC operations, and compliance.",
  },
  {
    name: "Product & Design",
    slug: "product-design",
    icon: "Palette",
    description: "Product management, product strategy, visual design, and creative direction.",
  },
  {
    name: "UI/UX Design",
    slug: "ui-ux-design",
    icon: "Palette",
    description: "User experience research, interface design, prototyping, and design systems.",
  },
  {
    name: "Quality Assurance & Testing",
    slug: "qa-testing",
    icon: "CheckSquare",
    description: "Manual QA, test automation, performance testing, and release quality.",
  },
  {
    name: "Database & Systems",
    slug: "database-systems",
    icon: "Database",
    description: "Database administration, data architecture, and enterprise systems engineering.",
  },
  {
    name: "Marketing & Growth",
    slug: "marketing-growth",
    icon: "TrendingUp",
    description: "Digital marketing, SEO, content strategy, performance ads, and growth roles.",
  },
  {
    name: "Finance & Accounting",
    slug: "finance-accounting",
    icon: "Landmark",
    description: "Financial analysis, accounting, audit, tax, and fintech operations.",
  },
  {
    name: "Sales & Business",
    slug: "sales-business",
    icon: "Handshake",
    description: "Account executives, business development, partnerships, and revenue operations.",
  },
  {
    name: "Human Resources",
    slug: "human-resources",
    icon: "Users",
    description: "Talent acquisition, people operations, compensation, and workplace culture.",
  },
  {
    name: "Customer Support",
    slug: "customer-support",
    icon: "Headphones",
    description: "Customer success, technical support, client onboarding, and account care.",
  },
  {
    name: "Operations & Management",
    slug: "operations-management",
    icon: "Settings",
    description: "Project management, operations strategy, logistics, and executive coordination.",
  },
];
