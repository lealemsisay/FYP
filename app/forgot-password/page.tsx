"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Loader2, Mail } from "lucide-react";
import { AuthShell } from "@/components/auth-shell";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    await new Promise((resolve) => window.setTimeout(resolve, 500));
    setSent(true);
    setLoading(false);
  }

  return (
    <AuthShell
      title="Reset your password"
      subtitle="Enter your account email. This demonstration does not send or create a real recovery token."
      footer={<Link href="/login" className="font-bold text-forest hover:underline">Return to sign in</Link>}
    >
      {sent ? (
        <div className="rounded-2xl border border-forest/15 bg-forest-soft p-5 text-[13px] leading-relaxed text-forest">
          If an account exists for <strong>{email}</strong>, recovery instructions would be sent. No email was sent in this demonstration.
          <Link href="/login" className="mt-4 flex items-center gap-2 font-bold">Return to sign in <ArrowRight className="h-4 w-4" /></Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label htmlFor="recovery-email" className="label">Email address</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input id="recovery-email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@university.edu" className="input pl-10" />
            </div>
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full py-3.5">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
            {loading ? "Preparing..." : "Continue"}
          </button>
        </form>
      )}
    </AuthShell>
  );
}
