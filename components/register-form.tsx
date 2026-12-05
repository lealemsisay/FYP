"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, Loader2, Lock, Mail, UserRound } from "lucide-react";
import { GoogleSignInButton } from "@/components/google-sign-in-button";
import { csrfFetch } from "@/lib/csrf-client";

export function RegisterForm() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [accepted, setAccepted] = useState(false);
  const router = useRouter();

  const strength = (() => {
    let score = 0;
    if (password.length >= 8) score += 1;
    if (/[A-Z]/.test(password)) score += 1;
    if (/[0-9]/.test(password)) score += 1;
    if (/[^A-Za-z0-9]/.test(password)) score += 1;
    return score;
  })();

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    if (!accepted) {
      setError("Please confirm that you understand how Edlegna uses your profile.");
      return;
    }
    setLoading(true);
    try {
      const response = await csrfFetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not create your account.");
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create your account.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {error && (
        <div className="rounded-xl border border-danger/20 bg-danger-soft px-4 py-3 text-[12px] font-medium text-danger">
          {error}
        </div>
      )}
      <div>
        <label htmlFor="fullName" className="label">Full name</label>
        <div className="relative">
          <UserRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            id="fullName"
            required
            minLength={2}
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            placeholder="Hanna Bekele"
            className="input pl-10"
            autoComplete="name"
          />
        </div>
      </div>
      <div>
        <label htmlFor="email" className="label">Email address</label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@gmail.com"
            className="input pl-10"
            autoComplete="email"
          />
        </div>
        <p className="hint">Gmail, Dilla University, other university emails, and any other valid email are accepted.</p>
      </div>
      <div>
        <label htmlFor="password" className="label">Password</label>
        <div className="relative">
          <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            required
            minLength={8}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="At least 8 characters with a number"
            className="input pl-10 pr-11"
            autoComplete="new-password"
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
        <div className="mt-2 flex gap-1.5">
          {[1, 2, 3, 4].map((bar) => (
            <span
              key={bar}
              className={`h-1 flex-1 rounded-full transition ${
                password.length === 0
                  ? "bg-cream-deep"
                  : strength >= bar
                    ? strength >= 3
                      ? "bg-forest"
                      : "bg-gold"
                    : "bg-cream-deep"
              }`}
            />
          ))}
        </div>
        <p className="hint">Use letters, numbers and a symbol for a stronger password.</p>
      </div>
      <div>
        <label htmlFor="confirm" className="label">Confirm password</label>
        <input
          id="confirm"
          type={showPassword ? "text" : "password"}
          required
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
          placeholder="Repeat your password"
          className="input"
          autoComplete="new-password"
        />
      </div>

      <label className="flex cursor-pointer items-start gap-2.5 rounded-xl bg-forest-tint/60 p-3.5 text-[11px] leading-relaxed text-charcoal/75">
        <input
          type="checkbox"
          checked={accepted}
          onChange={(event) => setAccepted(event.target.checked)}
          className="mt-0.5 h-4 w-4 rounded border-line accent-forest"
        />
        <span>
          I understand that Edlegna uses my profile to recommend scholarships and evaluate eligibility,
          and that final decisions always rest with the scholarship provider.
        </span>
      </label>

      <div className="space-y-3 pt-1">
        <GoogleSignInButton next="/dashboard" />
        <div className="relative py-1 text-center">
          <span className="relative z-10 bg-cream px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted/70">
            or create with email
          </span>
          <span className="absolute inset-x-0 top-1/2 h-px bg-line" />
        </div>
      </div>

      <button type="submit" disabled={loading} className="btn-primary w-full py-3.5">
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        {loading ? "Creating account..." : "Create free account"}
        {!loading && <ArrowRight className="ml-auto h-4 w-4" />}
      </button>

      <p className="pt-1 text-center text-[11px] text-muted">
        Already have an account?{" "}
        <Link href="/login" className="font-bold text-forest hover:underline">
          Sign In
        </Link>
      </p>
    </form>
  );
}
