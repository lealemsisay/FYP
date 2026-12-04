import Link from "next/link";
import { ArrowUpRight, Mail, MapPin } from "lucide-react";
import { Logo } from "@/components/logo";

export function SiteFooter() {
  return (
    <footer className="relative overflow-hidden bg-forest-deep text-cream">
      <div className="pattern-dots absolute inset-0 opacity-40" />
      <div className="absolute -right-28 -top-28 h-80 w-80 rounded-full bg-forest/50 blur-3xl" />
      <div className="relative mx-auto max-w-7xl px-5 py-14 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[1.3fr_1fr_1fr_1fr]">
          <div>
            <Logo light />
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-cream/65">
              A chance to find. A place to belong. Edlegna connects Ethiopian university students with
              scholarships that fit their profile, goals and future.
            </p>
            <div className="mt-6 flex flex-col gap-2 text-xs text-cream/55">
              <span className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5" /> Addis Ababa, Ethiopia
              </span>
              <span className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5" /> hello@edlegna.com
              </span>
            </div>
          </div>
          <div>
            <h4 className="text-xs font-bold uppercase tracking-[0.18em] text-cream/45">Explore</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-cream/70">
              <li><Link href="/#scholarships" className="transition hover:text-cream">Scholarships</Link></li>
              <li><Link href="/#how-it-works" className="transition hover:text-cream">How it works</Link></li>
              <li><Link href="/#about" className="transition hover:text-cream">Why Edlegna</Link></li>
              <li><Link href="/#resources" className="transition hover:text-cream">Resources</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-xs font-bold uppercase tracking-[0.18em] text-cream/45">For students</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-cream/70">
              <li><Link href="/register" className="transition hover:text-cream">Create account</Link></li>
              <li><Link href="/login" className="transition hover:text-cream">Sign in</Link></li>
              <li><Link href="/dashboard" className="transition hover:text-cream">Dashboard</Link></li>
              <li><Link href="/bookmarks" className="transition hover:text-cream">Saved scholarships</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-xs font-bold uppercase tracking-[0.18em] text-cream/45">Project</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-cream/70">
              <li><Link href="/#about" className="transition hover:text-cream">About the project</Link></li>
              <li><Link href="/#resources" className="transition hover:text-cream">Eligibility guide</Link></li>
              <li>
                <a
                  href="https://github.com"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 transition hover:text-cream"
                >
                  Source code <ArrowUpRight className="h-3 w-3" />
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className="mt-12 flex flex-col gap-3 border-t border-cream/10 pt-6 text-[11px] text-cream/45 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Edlegna. Final Year Project — AI-Assisted Scholarship Discovery.</p>
          <p>Scholarship information is indicative. Always confirm with the official provider.</p>
        </div>
      </div>
    </footer>
  );
}
