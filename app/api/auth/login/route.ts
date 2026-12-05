import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import {
  createPendingTwoFactorToken,
  safeRedirectTarget,
  setPendingTwoFactorCookie,
  setSessionCookie,
  verifyPassword,
} from "@/lib/auth";
import { loginSchema } from "@/lib/validation";
import { firstIssue, jsonError, readJson } from "@/lib/api";
import { validateCsrfRequest } from "@/lib/csrf";
import { enforceRateLimit, rateLimitConfig, RATE_LIMIT_DEFAULTS, authRateLimitKey } from "@/lib/rate-limit";
import type { Role, SessionUser } from "@/lib/types";

export async function POST(request: Request) {
  if (!(await validateCsrfRequest(request))) return jsonError("Invalid CSRF token.", 403);

  const body = await readJson(request);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) return jsonError(firstIssue(parsed.error));

  const { email, password, next } = parsed.data;
  const limited = await enforceRateLimit({
    key: authRateLimitKey("login", request, email),
    ...rateLimitConfig("LOGIN", RATE_LIMIT_DEFAULTS.LOGIN),
  });
  if (limited) return limited;

  try {
    const result = await query(
      `SELECT id, full_name, email, password_hash, role, account_status, profile_picture_url, totp_enabled
       FROM users WHERE lower(email) = $1`,
      [email],
    );
    const user = result.rows[0];
    if (!user) return jsonError("Email or password is incorrect.", 401);
    if (user.account_status !== "active") {
      return jsonError("This account is disabled. Please contact an administrator.", 403);
    }
    // Google-only accounts have no password and must use Google OAuth.
    if (!user.password_hash) return jsonError("Email or password is incorrect.", 401);
    const valid = await verifyPassword(password, String(user.password_hash));
    if (!valid) return jsonError("Email or password is incorrect.", 401);

    const sessionUser: SessionUser = {
      userId: String(user.id),
      email: String(user.email),
      fullName: String(user.full_name),
      role: user.role as Role,
      profilePictureUrl: user.profile_picture_url ? String(user.profile_picture_url) : null,
    };
    const destination = safeRedirectTarget(next, sessionUser.role === "admin" ? "/admin" : "/dashboard");

    if (user.totp_enabled) {
      const pending = await createPendingTwoFactorToken(sessionUser);
      await setPendingTwoFactorCookie(pending);
      return NextResponse.json({
        requiresTwoFactor: true,
        redirect: `/login/2fa?next=${encodeURIComponent(destination)}`,
      }, { headers: { "Cache-Control": "no-store" } });
    }

    await setSessionCookie(sessionUser);
    return NextResponse.json({
      user: {
        id: sessionUser.userId,
        fullName: sessionUser.fullName,
        email: sessionUser.email,
        role: sessionUser.role,
        profilePictureUrl: sessionUser.profilePictureUrl,
      },
      redirect: destination,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("login failed", error);
    return jsonError("Could not sign you in right now. Please try again.", 500);
  }
}
