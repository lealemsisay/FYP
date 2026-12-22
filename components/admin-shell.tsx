"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowUpRight,
  BrainCircuit,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn, initials } from "@/lib/utils";
import { csrfFetch } from "@/lib/csrf-client";

const nav = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/scholarships", label: "Scholarships", icon: GraduationCap, exact: false },
  { href: "/admin/scholarships/new", label: "Add scholarship", icon: PlusCircle, exact: true },
  { href: "/admin/eligibility-criteria", label: "Eligibility criteria", icon: ShieldCheck, exact: true },
  { href: "/admin/categories", label: "Categories & filters", icon: BrainCircuit, exact: true },
  { href: "/admin/students", label: "Students", icon: Users, exact: true },
  { href: "/admin/search-analytics", label: "Search analytics", icon: BrainCircuit, exact: true },
  { href: "/admin/recommendation-analytics", label: "Recommendation analytics", icon: ArrowUpRight, exact: true },
  { href: "/admin/reports", label: "Reports", icon: ShieldCheck, exact: true },
  { href: "/admin/notifications", label: "Notifications", icon: Users, exact: true },
  { href: "/admin/settings", label: "System settings", icon: ShieldCheck, exact: true },
];

export function AdminShell({
  session,
  counts,
  aiOnline,
  children,
}: {
  session: { fullName: string; email: string };
  counts: { active: number; total: number; students: number };
  aiOnline: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function logout() {
    setLoggingOut(true);
    try {
      const response = await csrfFetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("Logout failed");
      window.location.replace("/");
    } catch {
      setLoggingOut(false);
    }
  }

  const sidebar = (
    <div className="flex h-full flex-col bg-forest-deep text-cream">
      <div className="flex h-[78px] items-center justify-between border-b border-cream/10 px-5">
        <Logo compact light />
        <span className="rounded-full border border-cream/15 bg-cream/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.14em] text-cream/70">
          Admin
        </span>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-5">
        <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-cream/35">
          Manage
        </p>
        <div className="space-y-1">
          {nav.map((item) => {
            const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-semibold transition",
                  active
                    ? "bg-cream text-forest-deep shadow-[0_8px_20px_-12px_rgba(0,0,0,0.5)]"
                    : "text-cream/70 hover:bg-cream/10 hover:text-cream",
                )}
              >
                <item.icon
                  className={cn(
                    "h-[18px] w-[18px]",
                    active ? "text-forest" : "text-cream/45 group-hover:text-cream",
                  )}
                />
                {item.label}
                {item.href === "/admin/scholarships" && (
                  <span
                    className={cn(
                      "ml-auto rounded-full px-2 py-0.5 text-[10px] font-bold",
                      active ? "bg-forest-soft text-forest" : "bg-cream/10 text-cream/60",
                    )}
                  >
                    {counts.active}
                  </span>
                )}
              </Link>
            );
          })}
        </div>

        <div className="mt-6 space-y-2 rounded-2xl border border-cream/10 bg-cream/5 p-4">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-cream/40">AI service</p>
            <span
              className={cn(
                "h-2 w-2 rounded-full",
                aiOnline ? "bg-teal animate-pulse-ring" : "bg-gold",
              )}
            />
          </div>
          <p className="flex items-center gap-1.5 text-[11px] font-semibold text-cream/75">
            <BrainCircuit className="h-3.5 w-3.5 text-teal" />
            {aiOnline ? "Semantic search online" : "Keyword fallback active"}
          </p>
          <p className="text-[10px] leading-relaxed text-cream/45">
            {aiOnline
              ? "The local Sentence Transformer is available for embeddings."
              : "Start the Python service for full semantic ranking."}
          </p>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-cream/10 bg-cream/5 px-3 py-2.5">
            <p className="font-display text-lg font-extrabold">{counts.total}</p>
            <p className="text-[9px] uppercase tracking-wider text-cream/45">Records</p>
          </div>
          <div className="rounded-xl border border-cream/10 bg-cream/5 px-3 py-2.5">
            <p className="font-display text-lg font-extrabold">{counts.students}</p>
            <p className="text-[9px] uppercase tracking-wider text-cream/45">Students</p>
          </div>
        </div>

        <Link
          href="/"
          className="mt-4 flex items-center justify-between rounded-xl border border-cream/10 px-3 py-2.5 text-[11px] font-semibold text-cream/60 transition hover:bg-cream/10 hover:text-cream"
        >
          View public site <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </nav>

      <div className="border-t border-cream/10 p-3.5">
        <div className="flex items-center gap-2.5 rounded-xl p-2">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-cream/15 font-display text-[11px] font-extrabold text-cream">
            {initials(session.fullName)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12px] font-bold text-cream">{session.fullName}</p>
            <p className="truncate text-[10px] text-cream/45">{session.email}</p>
          </div>
          <button
            type="button"
            onClick={logout}
            disabled={loggingOut}
            title="Sign out"
            className="flex h-8 w-8 items-center justify-center rounded-full text-cream/50 transition hover:bg-gold/20 hover:text-cream"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-cream">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[264px] lg:block">{sidebar}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-charcoal/50 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 w-[280px] shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-5 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-cream/15 text-cream"
              aria-label="Close menu"
            >
              <X className="h-4 w-4" />
            </button>
            {sidebar}
          </aside>
        </div>
      )}

      <div className="lg:pl-[264px]">
        <header className="sticky top-0 z-30 flex h-[70px] items-center justify-between border-b border-line bg-cream/85 px-5 backdrop-blur-xl lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-charcoal lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 text-[12px] text-muted">
              <ShieldCheck className="h-4 w-4 text-forest" />
              <span className="font-semibold text-charcoal">Administrator workspace</span>
              <span className="hidden sm:inline">
                · {new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link href="/admin/scholarships/new" className="btn-primary btn-sm">
              <PlusCircle className="h-3.5 w-3.5" /> New scholarship
            </Link>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1400px] px-5 py-7 lg:px-8 lg:py-9">{children}</main>
        <footer className="mx-auto flex w-full max-w-[1400px] flex-col gap-1 px-5 pb-8 text-[10px] text-muted/70 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <p>© {new Date().getFullYear()} Edlegna · Administrator console</p>
          <p>All scholarship changes are logged with an updated timestamp.</p>
        </footer>
      </div>
    </div>
  );
}
