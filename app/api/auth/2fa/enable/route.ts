import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { jsonError, readJson } from "@/lib/api";
import { validateCsrfRequest } from "@/lib/csrf";
import { enforceRateLimit, rateLimitConfig, RATE_LIMIT_DEFAULTS } from "@/lib/rate-limit";
import { verifyEncryptedTotpSecret } from "@/lib/totp";

export async function POST(request: Request) {
  if (!(await validateCsrfRequest(request))) return jsonError("Invalid CSRF token.", 403);
  const session = await getSession();
  if (!session) return jsonError("Please sign in to continue.", 401);
  const limited = await enforceRateLimit({ key: `totp_enable:${session.userId}`, ...rateLimitConfig("TOTP_SETUP", RATE_LIMIT_DEFAULTS.TOTP_SETUP) });
  if (limited) return limited;
  const body = (await readJson(request).catch(() => ({}))) as { code?: string };
  const code = String(body.code ?? "").trim();
  if (!code) return jsonError("Enter the 6-digit code from your authenticator app.");

  const result = await query<{ totp_secret: string | null; totp_enabled: boolean }>(
    `SELECT totp_secret, totp_enabled FROM users WHERE id = $1`,
    [session.userId],
  );
  const user = result.rows[0];
  if (!user?.totp_secret) return jsonError("Start two-factor setup first.", 400);
  if (user.totp_enabled) return jsonError("Two-factor authentication is already enabled.", 409);
  if (!verifyEncryptedTotpSecret(user.totp_secret, code)) return jsonError("Invalid authenticator code.", 400);

  await query(`UPDATE users SET totp_enabled = true, updated_at = now() WHERE id = $1`, [session.userId]);
  return NextResponse.json({ ok: true, totpEnabled: true });
}
