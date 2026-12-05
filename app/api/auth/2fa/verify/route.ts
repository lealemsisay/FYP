import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import {
  clearPendingTwoFactorCookie,
  getPendingTwoFactorUserId,
  safeRedirectTarget,
  setSessionCookie,
} from "@/lib/auth";
import { jsonError, readJson } from "@/lib/api";
import { validateCsrfRequest } from "@/lib/csrf";
import { enforceRateLimit, rateLimitConfig, RATE_LIMIT_DEFAULTS } from "@/lib/rate-limit";
import { verifyEncryptedTotpSecret } from "@/lib/totp";
import type { Role, SessionUser } from "@/lib/types";

export async function POST(request: Request) {
  if (!(await validateCsrfRequest(request))) return jsonError("Invalid CSRF token.", 403);
  const pendingUserId = await getPendingTwoFactorUserId();
  if (!pendingUserId) return jsonError("Two-factor session expired. Please sign in again.", 401);
  const limited = await enforceRateLimit({ key: `totp_verify:${pendingUserId}`, ...rateLimitConfig("TOTP_VERIFY", RATE_LIMIT_DEFAULTS.TOTP_VERIFY) });
  if (limited) return limited;

  const body = (await readJson(request).catch(() => ({}))) as { code?: string; next?: string };
  const code = String(body.code ?? "").trim();
  if (!code) return jsonError("Enter the 6-digit code from your authenticator app.");

  const result = await pool.query<{
    id: string;
    full_name: string;
    email: string;
    role: string;
    account_status: string;
    profile_picture_url: string | null;
    totp_secret: string | null;
    totp_enabled: boolean;
  }>(
    `SELECT id, full_name, email, role, account_status, profile_picture_url, totp_secret, totp_enabled FROM users WHERE id = $1`,
    [pendingUserId],
  );
  const user = result.rows[0];
  if (!user || !user.totp_enabled || !user.totp_secret) return jsonError("Two-factor authentication is not enabled.", 400);
  if (user.account_status !== "active") return jsonError("This account is disabled. Please contact an administrator.", 403);
  if (!verifyEncryptedTotpSecret(user.totp_secret, code)) return jsonError("Invalid authenticator code.", 400);

  const sessionUser: SessionUser = {
    userId: String(user.id),
    email: String(user.email),
    fullName: String(user.full_name),
    role: user.role as Role,
    profilePictureUrl: user.profile_picture_url,
  };
  await setSessionCookie(sessionUser);
  await clearPendingTwoFactorCookie();
  const destination = safeRedirectTarget(body.next, sessionUser.role === "admin" ? "/admin" : "/dashboard");
  return NextResponse.json({ ok: true, redirect: destination, user: sessionUser });
}
