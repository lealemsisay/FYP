"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, Loader2, Lock, Mail, ShieldCheck, UserRound } from "lucide-react";
import { GoogleSignInButton } from "@/components/google-sign-in-button";
import { csrfFetch } from "@/lib/csrf-client";

export function LoginForm({ next, initialError }: { next?: string; initialError?: string }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(initialError ?? "");
  const router = useRouter();

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await csrfFetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, next }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not sign in.");
      if (data.requiresTwoFactor) {
        router.push(data.redirect || `/login/2fa${next ? `?next=${encodeURIComponent(next)}` : ""}`);
        router.refresh();
        return;
      }
      const target =
        next && next.startsWith("/") && !next.startsWith("//")
          ? next
          : data.redirect || "/dashboard";
      router.push(target);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in.");
    } finally {
      setLoading(false);
    }
  }

  function fillDemo(role: "student" | "admin") {
    if (role === "student") {
      setEmail("demo@edlegna.com");
      setPassword("Student@12345");
    } else {
      setEmail("admin@edlegna.com");
      setPassword("Admin@12345");
    }
    setError("");
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {error && (
        <div className="rounded-xl border border-danger/20 bg-danger-soft px-4 py-3 text-[12px] font-medium text-danger">
          {error}
        </div>
      )}
      <div>
        <label htmlFor="email" className="label">Email address</label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@university.edu"
            className="input pl-10"
          />
        </div>
      </div>
      <div>
        <div className="flex items-center justify-between">
          <label htmlFor="password" className="label">Password</label>
          <span className="text-[11px] font-medium text-muted">Minimum 8 characters</span>
        </div>
        <div className="relative">
          <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Your password"
            className="input pl-10 pr-11"
          />
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted transition hover:bg-cream-dark hover:text-charcoal"
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <div className="space-y-3 pt-1">
        <GoogleSignInButton next={next} />
        <div className="relative py-1 text-center">
          <span className="relative z-10 bg-cream px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted/70">
            or use your email
          </span>
          <span className="absolute inset-x-0 top-1/2 h-px bg-line" />
        </div>
      </div>

      <button type="submit" disabled={loading} className="btn-primary w-full py-3.5">
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
        {loading ? "Signing in..." : "Sign in securely"}
        {!loading && <ArrowRight className="ml-auto h-4 w-4" />}
      </button>

      <div className="relative py-2 text-center">
        <span className="relative z-10 bg-cream px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted/70">
          Demo access
        </span>
        <span className="absolute inset-x-0 top-1/2 h-px bg-line" />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => fillDemo("student")} className="btn-secondary btn-sm py-2.5">
          <UserRound className="h-3.5 w-3.5" /> Student demo
        </button>
        <button type="button" onClick={() => fillDemo("admin")} className="btn-secondary btn-sm py-2.5">
          <ShieldCheck className="h-3.5 w-3.5" /> Admin demo
        </button>
      </div>

      <p className="pt-1 text-center text-[11px] text-muted">
        <span className="mr-3">
          <Link href="/forgot-password" className="font-bold text-forest hover:underline">
            Forgot password?
          </Link>
        </span>
        New to Edlegna?{" "}
        <Link href="/register" className="font-bold text-forest hover:underline">
          Create a free account
        </Link>
      </p>
    </form>
  );
}
