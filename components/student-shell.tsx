"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Bell,
  Bookmark,
  ChevronRight,
  Compass,
  FileText,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";
import { Logo, LogoMark } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn, initials } from "@/lib/utils";
import { csrfFetch } from "@/lib/csrf-client";

const navGroups = [
  {
    label: "Discover",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/search", label: "Search", icon: Compass },
      { href: "/recommendations", label: "For you", icon: Sparkles },
    ],
  },
  {
    label: "Your library",
    items: [
      { href: "/bookmarks", label: "Saved", icon: Bookmark },
      { href: "/history", label: "Search history", icon: History },
      { href: "/documents", label: "Documents", icon: FileText },
    ],
  },
  {
    label: "Account",
    items: [
      { href: "/profile", label: "Profile", icon: UserRound },
      { href: "/security", label: "Security", icon: LogOut },
    ],
  },
];

interface NotificationItem {
  id: string;
  title: string;
  applicationDeadline: string;
  daysLeft: number;
}

export function StudentShell({
  session,
  completeness,
  savedCount,
  notifications,
  children,
}: {
  session: { fullName: string; email: string; profilePictureUrl?: string | null };
  completeness: number;
  savedCount: number;
  notifications: NotificationItem[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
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
    <div className="flex h-full flex-col">
      <div className="flex h-[78px] items-center border-b border-line px-6">
        <Logo compact />
      </div>
      <nav className="flex-1 overflow-y-auto px-3.5 py-5">
        {navGroups.map((group) => (
          <div key={group.label} className="mb-5">
            <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-muted/60">
              {group.label}
            </p>
            <div className="space-y-1">
              {group.items.map((item) => {
                const active =
                  pathname === item.href ||
                  (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-semibold transition",
                      active
                        ? "bg-forest text-white shadow-[0_8px_20px_-12px_rgba(11,109,79,0.7)]"
                        : "text-charcoal/70 hover:bg-forest-soft hover:text-forest",
                    )}
                  >
                    <item.icon className={cn("h-[18px] w-[18px]", active ? "text-cream" : "text-muted group-hover:text-forest")} />
                    {item.label}
                    {item.href === "/bookmarks" && savedCount > 0 && (
                      <span
                        className={cn(
                          "ml-auto rounded-full px-2 py-0.5 text-[10px] font-bold",
                          active ? "bg-cream/20 text-cream" : "bg-forest-soft text-forest",
                        )}
                      >
                        {savedCount}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}

        <div className="mt-2 rounded-2xl border border-line bg-cream/70 p-4">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold text-charcoal">Profile strength</p>
            <span className="font-display text-xs font-extrabold text-forest">{completeness}%</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-cream-deep">
            <div className="h-full rounded-full bg-forest transition-all" style={{ width: `${completeness}%` }} />
          </div>
          <p className="mt-2 text-[10px] leading-relaxed text-muted">
            {completeness >= 100
              ? "Your profile is complete. Eligibility checks are fully enabled."
              : "Complete your profile to unlock better matches and accurate eligibility checks."}
          </p>
          {completeness < 100 && (
            <Link
              href="/profile"
              className="mt-2 inline-flex items-center gap-1 text-[10px] font-bold text-forest hover:underline"
            >
              Improve profile <ChevronRight className="h-3 w-3" />
            </Link>
          )}
        </div>
      </nav>

      <div className="border-t border-line p-3.5">
        <div className="flex items-center gap-2.5 rounded-xl p-2">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-forest-soft font-display text-[11px] font-extrabold text-forest">
            {session.profilePictureUrl ? <img src={session.profilePictureUrl} alt="" className="h-full w-full rounded-full object-cover" /> : initials(session.fullName)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12px] font-bold text-charcoal">{session.fullName}</p>
            <p className="truncate text-[10px] text-muted">{session.email}</p>
          </div>
          <button
            type="button"
            onClick={logout}
            disabled={loggingOut}
            title="Sign out"
            className="flex h-8 w-8 items-center justify-center rounded-full text-muted transition hover:bg-danger-soft hover:text-danger"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-cream">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[268px] border-r border-line bg-white lg:block">
        {sidebar}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-charcoal/40 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-[284px] bg-white shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-5 flex h-8 w-8 items-center justify-center rounded-full bg-cream text-muted"
              aria-label="Close menu"
            >
              <X className="h-4 w-4" />
            </button>
            {sidebar}
          </aside>
        </div>
      )}

      <div className="lg:pl-[268px]">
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
            <LogoMark className="h-8 w-8 lg:hidden" />
            <div className="hidden items-center gap-2 text-[12px] text-muted lg:flex">
              <span className="font-semibold text-charcoal">Student workspace</span>
              <ChevronRight className="h-3.5 w-3.5" />
              <span>{new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link href="/search" className="btn-secondary btn-sm hidden sm:inline-flex">
              <Search className="h-3.5 w-3.5" /> Search
            </Link>
            <div className="relative">
              <button
                type="button"
                onClick={() => setBellOpen((value) => !value)}
                className="relative flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-muted transition hover:text-forest"
                aria-label="Deadline reminders"
              >
                <Bell className="h-4 w-4" />
                {notifications.length > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-gold" />
                )}
              </button>
              {bellOpen && (
                <div className="absolute right-0 top-12 z-50 w-[320px] rounded-2xl border border-line bg-white p-3 shadow-lift">
                  <p className="px-2 pb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
                    Saved deadlines
                  </p>
                  {notifications.length === 0 ? (
                    <p className="rounded-xl bg-cream/70 px-3 py-5 text-center text-[12px] text-muted">
                      No deadlines in the next 30 days.
                    </p>
                  ) : (
                    <div className="space-y-1">
                      {notifications.map((item) => (
                        <Link
                          key={item.id}
                          href={`/scholarships/${item.id}`}
                          onClick={() => setBellOpen(false)}
                          className="block rounded-xl px-3 py-2.5 transition hover:bg-cream"
                        >
                          <p className="line-clamp-2 text-[12px] font-semibold text-charcoal">{item.title}</p>
                          <p className="mt-1 text-[10px] font-semibold text-gold">
                            {item.daysLeft <= 0 ? "Closes today" : `${item.daysLeft} days left`} ·{" "}
                            {new Date(item.applicationDeadline).toLocaleDateString("en-GB", {
                              day: "numeric",
                              month: "short",
                            })}
                          </p>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
            <span className="hidden h-9 w-9 items-center justify-center rounded-full bg-forest-soft font-display text-[11px] font-extrabold text-forest sm:flex">
              {session.profilePictureUrl ? <img src={session.profilePictureUrl} alt="" className="h-full w-full rounded-full object-cover" /> : initials(session.fullName)}
            </span>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1400px] px-5 py-7 lg:px-8 lg:py-9">{children}</main>
        <footer className="mx-auto flex w-full max-w-[1400px] flex-col gap-1 px-5 pb-8 text-[10px] text-muted/70 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <p>© {new Date().getFullYear()} Edlegna · A chance to find. A place to belong.</p>
          <p>Eligibility results are guidance only. Confirm with the official provider.</p>
        </footer>
      </div>
    </div>
  );
}
