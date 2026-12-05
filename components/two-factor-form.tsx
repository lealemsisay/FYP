"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, ShieldCheck } from "lucide-react";
import { csrfFetch } from "@/lib/csrf-client";

export function TwoFactorForm({ next }: { next?: string }) {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await csrfFetch("/api/auth/2fa/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, next }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Invalid authenticator code.");
      // Full document navigation once; do not combine router.push + router.refresh
      // on /login/2fa, which can reload the 2FA page or duplicate navigation.
      window.location.replace(data.redirect || "/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid authenticator code.");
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
        <label htmlFor="totp-code" className="label">Authenticator code</label>
        <input
          id="totp-code"
          inputMode="numeric"
          autoComplete="one-time-code"
          required
          value={code}
          onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
          placeholder="123456"
          className="input text-center font-mono text-lg tracking-[0.25em]"
        />
        <p className="hint">Enter the 6-digit code from Google Authenticator. Codes refresh every 30 seconds.</p>
      </div>
      <button type="submit" disabled={loading || code.length !== 6} className="btn-primary w-full py-3.5">
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
        {loading ? "Verifying..." : "Verify and continue"}
      </button>
      <Link href="/login" className="btn-secondary w-full">
        <ArrowLeft className="h-4 w-4" /> Back to sign in
      </Link>
    </form>
  );
}
