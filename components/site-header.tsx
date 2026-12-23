"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, LayoutDashboard, Menu, X } from "lucide-react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";

const links = [
  { href: "/#top", label: "Home" },
  { href: "/scholarships", label: "Scholarships" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/about", label: "About" },
  { href: "/resources", label: "Resources" },
];

export function SiteHeader({
  session,
}: {
  session?: { fullName: string; role: "student" | "admin" } | null;
}) {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-50 border-b border-line/70 bg-cream/85 backdrop-blur-xl">
      <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 lg:px-8">
        <Logo compact />
        <nav className="hidden items-center gap-1 md:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-full px-4 py-2 text-[13px] font-semibold text-charcoal/75 transition hover:bg-forest-soft hover:text-forest"
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-2 md:flex">
          <ThemeToggle />
          {session ? (
            <Link href={session.role === "admin" ? "/admin" : "/dashboard"} className="btn-primary btn-sm">
              <LayoutDashboard className="h-4 w-4" />
              {session.role === "admin" ? "Admin panel" : "Dashboard"}
            </Link>
          ) : (
            <>
              <Link href="/login" className="btn-ghost">
                Sign In
              </Link>
              <Link href="/register" className="btn-primary btn-sm">
                Get started <ArrowRight className="h-4 w-4" />
              </Link>
            </>
          )}
        </div>
        <button
          type="button"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white text-charcoal md:hidden"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-label="Toggle navigation"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      <div className={cn("md:hidden", open ? "block" : "hidden")}>
        <div className="mx-auto max-w-7xl space-y-1 border-t border-line bg-cream px-5 py-4">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className="block rounded-xl px-4 py-3 text-sm font-semibold text-charcoal hover:bg-forest-soft hover:text-forest"
            >
              {link.label}
            </Link>
          ))}
          <div className="flex items-center gap-2 pt-2">
            <ThemeToggle />
            {session ? (
              <Link
                href={session.role === "admin" ? "/admin" : "/dashboard"}
                className="btn-primary flex-1"
                onClick={() => setOpen(false)}
              >
                Open dashboard
              </Link>
            ) : (
              <>
                <Link href="/login" className="btn-secondary flex-1" onClick={() => setOpen(false)}>
                  Sign In
                </Link>
                <Link href="/register" className="btn-primary flex-1" onClick={() => setOpen(false)}>
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
