"use client";

import { useState } from "react";
import { CheckCircle2, Copy, KeyRound, Loader2, ShieldCheck, Smartphone } from "lucide-react";
import { csrfFetch } from "@/lib/csrf-client";

export function SecuritySettings({
  totpEnabled,
  googleConnected,
  googleConfigured,
}: {
  totpEnabled: boolean;
  googleConnected: boolean;
  googleConfigured: boolean;
}) {
  const [enabled, setEnabled] = useState(totpEnabled);
  const [setup, setSetup] = useState<{ secret: string; otpauthUri: string; qrCodeDataUrl: string } | null>(null);
  const [code, setCode] = useState("");
  const [disableCode, setDisableCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function startSetup() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await csrfFetch("/api/auth/2fa/setup", { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not start two-factor setup.");
      setSetup(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start two-factor setup.");
    } finally {
      setBusy(false);
    }
  }

  async function enable() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await csrfFetch("/api/auth/2fa/enable", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Invalid authenticator code.");
      setEnabled(true);
      setSetup(null);
      setCode("");
      setMessage("Google Authenticator is now enabled.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid authenticator code.");
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await csrfFetch("/api/auth/2fa/disable", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: disableCode }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Invalid authenticator code.");
      setEnabled(false);
      setDisableCode("");
      setMessage("Two-factor authentication has been disabled.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid authenticator code.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {error && <div className="rounded-xl border border-danger/20 bg-danger-soft px-4 py-3 text-[12px] font-medium text-danger">{error}</div>}
      {message && <div className="rounded-xl border border-forest/20 bg-forest-soft px-4 py-3 text-[12px] font-medium text-forest">{message}</div>}

      <section className="card p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-charcoal">Google account</h2>
            <p className="mt-1 text-[12px] leading-relaxed text-muted">
              Connect Google to sign in without a separate password. Existing accounts are linked by verified email; duplicates are not created.
            </p>
          </div>
          <span className={googleConnected ? "chip-green" : "chip"}>
            {googleConnected ? "Connected" : "Not connected"}
          </span>
        </div>
        {googleConnected ? (
          <p className="mt-4 flex items-center gap-2 text-[12px] font-semibold text-forest">
            <CheckCircle2 className="h-4 w-4" /> Google sign-in is connected to this account.
          </p>
        ) : (
          <div className="mt-4">
            <a href={googleConfigured ? "/api/auth/google?link=1&next=/security" : "#"} className="btn-secondary btn-sm">
              <ShieldCheck className="h-3.5 w-3.5" /> Connect Google account
            </a>
            {!googleConfigured && <p className="mt-2 text-[11px] text-muted">Google OAuth needs `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.</p>}
          </div>
        )}
      </section>

      <section className="card p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-charcoal">Google Authenticator (2FA)</h2>
            <p className="mt-1 text-[12px] leading-relaxed text-muted">
              Optional additional two-factor authentication. This does not replace Google account login; it adds a 6-digit code after Google or password sign-in.
            </p>
          </div>
          <span className={enabled ? "chip-green" : "chip"}>{enabled ? "Enabled" : "Disabled"}</span>
        </div>

        {!enabled && !setup && (
          <button type="button" onClick={startSetup} disabled={busy} className="btn-primary btn-sm mt-4">
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Smartphone className="h-3.5 w-3.5" />}
            Enable Google Authenticator
          </button>
        )}

        {!enabled && setup && (
          <div className="mt-5 grid gap-5 sm:grid-cols-[auto_1fr]">
            <img src={setup.qrCodeDataUrl} alt="QR code for Google Authenticator" className="h-40 w-40 rounded-xl border border-line bg-white p-2" />
            <div className="space-y-3">
              <p className="text-[12px] leading-relaxed text-muted">
                Scan with Google Authenticator, then enter the 6-digit code. You can also add the key manually.
              </p>
              <div className="rounded-xl border border-line bg-cream/60 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wide text-muted">Manual key</p>
                <p className="mt-1 break-all font-mono text-[12px] text-charcoal">{setup.secret}</p>
                <button type="button" className="btn-ghost btn-sm mt-2" onClick={() => navigator.clipboard.writeText(setup.secret)}>
                  <Copy className="h-3.5 w-3.5" /> Copy key
                </button>
              </div>
              <input
                value={code}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="123456"
                className="input font-mono"
              />
              <button type="button" onClick={enable} disabled={busy || code.length !== 6} className="btn-primary btn-sm">
                {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <KeyRound className="h-3.5 w-3.5" />}
                Verify and enable
              </button>
            </div>
          </div>
        )}

        {enabled && (
          <div className="mt-5 space-y-3">
            <p className="text-[12px] text-muted">Enter a current code to disable two-factor authentication.</p>
            <input
              value={disableCode}
              onChange={(event) => setDisableCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="123456"
              className="input font-mono"
            />
            <button type="button" onClick={disable} disabled={busy || disableCode.length !== 6} className="btn-secondary btn-sm">
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              Disable Google Authenticator
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
