import Link from "next/link";
import { Logo } from "@/components/ui/Logo";
import { Github, Globe, Linkedin, Mail, MapPin, Phone, Twitter } from "lucide-react";

export function Footer() {
  return (
    <footer className="bg-[#0B1F3A] text-slate-300 border-t border-white/10">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <Logo variant="light" />
            <p className="text-sm text-blue-100/75 leading-relaxed">
              Connecting ambitious professionals with forward-thinking companies through a smart, transparent recruitment platform.
            </p>
            <div className="flex items-center gap-2.5 pt-1">
              {[
                { icon: Linkedin, label: "LinkedIn", href: "https://linkedin.com" },
                { icon: Twitter, label: "Twitter", href: "https://x.com" },
                { icon: Github, label: "GitHub", href: "https://github.com" },
                { icon: Globe, label: "Website", href: "/" },
              ].map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target={s.href.startsWith("http") ? "_blank" : undefined}
                  rel="noreferrer"
                  aria-label={s.label}
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-blue-100 hover:bg-blue-600 hover:text-white transition-colors"
                >
                  <s.icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white mb-4">For Candidates</h3>
            <ul className="space-y-2.5 text-sm">
              <li><Link href="/jobs" className="hover:text-white transition-colors">Browse All Jobs</Link></li>
              <li><Link href="/companies" className="hover:text-white transition-colors">Explore Companies</Link></li>
              <li><Link href="/register?role=CANDIDATE" className="hover:text-white transition-colors">Create Candidate Account</Link></li>
              <li><Link href="/candidate" className="hover:text-white transition-colors">Candidate Dashboard</Link></li>
              <li><Link href="/candidate/applications" className="hover:text-white transition-colors">Track Applications</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white mb-4">For Employers</h3>
            <ul className="space-y-2.5 text-sm">
              <li><Link href="/register?role=RECRUITER" className="hover:text-white transition-colors">Register as Recruiter</Link></li>
              <li><Link href="/recruiter/jobs/new" className="hover:text-white transition-colors">Post a Job</Link></li>
              <li><Link href="/recruiter" className="hover:text-white transition-colors">Recruiter Dashboard</Link></li>
              <li><Link href="/admin/login" className="hover:text-white transition-colors">Admin Portal</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white mb-4">Contact</h3>
            <ul className="space-y-3 text-sm text-blue-100/80">
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 text-sky-400 shrink-0 mt-0.5" />
                <span>540 Market Street, Suite 400, San Francisco, CA</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-sky-400 shrink-0" />
                <a href="mailto:hello@careerhub.com" className="hover:text-white">hello@careerhub.com</a>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-sky-400 shrink-0" />
                <span>+1 (415) 555-0192</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-blue-200/70">
          <p>© {new Date().getFullYear()} CareerHub – Smart Job Portal. All rights reserved.</p>
          <div className="flex items-center gap-5">
            <Link href="/about" className="hover:text-white">About</Link>
            <Link href="/contact" className="hover:text-white">Contact</Link>
            <Link href="/jobs" className="hover:text-white">Jobs</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
