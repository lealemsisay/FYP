"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Eye, EyeOff, Lock } from "lucide-react";
import { AuthShell } from "@/components/auth-shell";
import { csrfFetch } from "@/lib/csrf-client";

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [token, setToken] = useState("");

  useEffect(() => {
    setToken(new URL(window.location.href).searchParams.get("token") ?? "");
  }, []);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    if (!token) {
      setError("The reset link is missing or invalid.");
      return;
    }
    setError("");
    try {
      const response = await csrfFetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not reset your password.");
      setDone(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not reset your password.");
    }
  }

  return (
    <AuthShell
      title="Choose a new password"
      subtitle="Use the secure recovery link sent to your email to choose a new password."
      footer={<Link href="/login" className="font-bold text-forest hover:underline">Return to sign in</Link>}
    >
      {done ? (
        <div className="rounded-2xl border border-forest/15 bg-forest-soft p-5 text-[13px] leading-relaxed text-forest">
          Your password was updated and existing sessions were revoked.
          <Link href="/login" className="mt-4 flex items-center gap-2 font-bold">Continue to sign in <ArrowRight className="h-4 w-4" /></Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          {error ? <div className="rounded-xl border border-danger/20 bg-danger-soft px-4 py-3 text-[12px] text-danger">{error}</div> : null}
          <div>
            <label htmlFor="new-password" className="label">New password</label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input id="new-password" type={show ? "text" : "password"} required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" className="input pl-10 pr-11" />
              <button type="button" onClick={() => setShow((value) => !value)} className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted" aria-label={show ? "Hide password" : "Show password"}>
                {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <div>
            <label htmlFor="confirm-password" className="label">Confirm password</label>
            <input id="confirm-password" type={show ? "text" : "password"} required value={confirm} onChange={(event) => setConfirm(event.target.value)} placeholder="Repeat password" className="input" />
          </div>
          <button type="submit" className="btn-primary w-full py-3.5">Update password <ArrowRight className="h-4 w-4" /></button>
        </form>
      )}
    </AuthShell>
  );
}
