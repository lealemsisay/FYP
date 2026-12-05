import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import {
  createPendingTwoFactorToken,
  getSession,
  safeRedirectTarget,
  setPendingTwoFactorCookie,
  setSessionCookie,
} from "@/lib/auth";
import {
  GOOGLE_OAUTH_LINK_COOKIE,
  GOOGLE_OAUTH_NEXT_COOKIE,
  GOOGLE_OAUTH_STATE_COOKIE,
  GOOGLE_OAUTH_VERIFIER_COOKIE,
  appBaseUrl,
  exchangeGoogleCode,
  verifyGoogleIdToken,
} from "@/lib/oauth";
import { enforceRateLimit, rateLimitConfig, RATE_LIMIT_DEFAULTS, authRateLimitKey } from "@/lib/rate-limit";
import type { Role, SessionUser } from "@/lib/types";

function clearOAuthCookies(store: Awaited<ReturnType<typeof cookies>>) {
  const base = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: 0,
  };
  for (const name of [
    GOOGLE_OAUTH_STATE_COOKIE,
    GOOGLE_OAUTH_VERIFIER_COOKIE,
    GOOGLE_OAUTH_NEXT_COOKIE,
    GOOGLE_OAUTH_LINK_COOKIE,
  ]) {
    store.set(name, "", base);
  }
}

function oauthError(message: string, next = "/login") {
  const safeMessage = process.env.NODE_ENV === "production" ? "Google sign-in failed. Please try again." : message;
  return NextResponse.redirect(
    `${appBaseUrl()}${next}?error=${encodeURIComponent(safeMessage)}`,
  );
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const store = await cookies();
  const limited = await enforceRateLimit({
    key: authRateLimitKey("google_oauth_callback", request, url.searchParams.get("state")),
    ...rateLimitConfig("GOOGLE_OAUTH_CALLBACK", RATE_LIMIT_DEFAULTS.GOOGLE_OAUTH_CALLBACK),
  });
  if (limited) return limited;
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const oauthErrorParam = url.searchParams.get("error");
  const expectedState = store.get(GOOGLE_OAUTH_STATE_COOKIE)?.value;
  const codeVerifier = store.get(GOOGLE_OAUTH_VERIFIER_COOKIE)?.value;
  const next = safeRedirectTarget(store.get(GOOGLE_OAUTH_NEXT_COOKIE)?.value, "/dashboard");
  const linkMode = store.get(GOOGLE_OAUTH_LINK_COOKIE)?.value === "1";

  try {
    if (oauthErrorParam) throw new Error(`Google sign-in was cancelled or failed: ${oauthErrorParam}`);
    if (!code || !state || !expectedState || state !== expectedState || !codeVerifier) {
      throw new Error("Google OAuth state could not be verified. Please try again.");
    }

    const currentSession = linkMode ? await getSession() : null;
    if (linkMode && !currentSession) throw new Error("Please sign in before connecting a Google account.");

    const idToken = await exchangeGoogleCode(code, codeVerifier);
    const google = await verifyGoogleIdToken(idToken);
    if (!google.emailVerified) throw new Error("Your Google email address is not verified.");

    const client = await pool.connect();
    let userId: string;
    try {
      await client.query("BEGIN");

      const existingOAuth = await client.query<{ user_id: string }>(
        `SELECT user_id FROM oauth_accounts WHERE provider = 'google' AND provider_account_id = $1`,
        [google.sub],
      );
      const alreadyLinkedUserId = existingOAuth.rows[0]?.user_id;

      if (alreadyLinkedUserId && linkMode && alreadyLinkedUserId !== currentSession?.userId) {
        throw new Error("This Google account is already connected to another Edlegna account.");
      }

      if (alreadyLinkedUserId) {
        userId = alreadyLinkedUserId;
      } else if (linkMode && currentSession) {
        const emailOwner = await client.query<{ id: string }>(`SELECT id FROM users WHERE lower(email) = $1`, [google.email]);
        if (emailOwner.rows[0] && emailOwner.rows[0].id !== currentSession.userId) {
          throw new Error("That Google email already belongs to another Edlegna account.");
        }
        userId = currentSession.userId;
      } else {
        const existingUser = await client.query<{ id: string }>(
          `SELECT id FROM users WHERE lower(email) = $1`,
          [google.email],
        );
        if (existingUser.rows[0]) {
          // Auto-link only after Google verifies the same email; never create a duplicate.
          userId = existingUser.rows[0].id;
        } else {
          const inserted = await client.query<{ id: string }>(
            `INSERT INTO users (full_name, email, password_hash, role, profile_picture_url, email_verified, email_verified_at)
             VALUES ($1, $2, NULL, 'student', $3, true, now())
             ON CONFLICT DO NOTHING
             RETURNING id`,
            [google.name, google.email, google.picture],
          );
          if (inserted.rows[0]) {
            userId = inserted.rows[0].id;
            await client.query(`INSERT INTO student_profiles (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING`, [userId]);
          } else {
            const raced = await client.query<{ id: string }>(`SELECT id FROM users WHERE lower(email) = $1`, [google.email]);
            if (!raced.rows[0]) throw new Error("Could not create your Google account.");
            userId = raced.rows[0].id;
          }
        }
      }

      await client.query(
        `INSERT INTO oauth_accounts (user_id, provider, provider_account_id, email, name, picture_url)
         VALUES ($1, 'google', $2, $3, $4, $5)
         ON CONFLICT (provider, provider_account_id) DO UPDATE SET
           email = EXCLUDED.email,
           name = EXCLUDED.name,
           picture_url = EXCLUDED.picture_url,
           updated_at = now()`,
        [userId, google.sub, google.email, google.name, google.picture],
      );
      await client.query(
        `UPDATE users SET profile_picture_url = COALESCE($1, profile_picture_url), email_verified = true, email_verified_at = COALESCE(email_verified_at, now()), updated_at = now() WHERE id = $2`,
        [google.picture, userId],
      );
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }

    const userResult = await pool.query<{
      id: string;
      full_name: string;
      email: string;
      role: string;
      account_status: string;
      profile_picture_url: string | null;
      totp_enabled: boolean;
    }>(
      `SELECT id, full_name, email, role, account_status, profile_picture_url, totp_enabled FROM users WHERE id = $1`,
      [userId],
    );
    const user = userResult.rows[0];
    if (!user) throw new Error("Google account could not be loaded.");
    if (user.account_status !== "active") throw new Error("This account is disabled. Please contact an administrator.");

    const sessionUser: SessionUser = {
      userId: String(user.id),
      email: String(user.email),
      fullName: String(user.full_name),
      role: user.role as Role,
      profilePictureUrl: user.profile_picture_url,
    };

    clearOAuthCookies(store);
    const destination = linkMode ? "/security" : safeRedirectTarget(next, sessionUser.role === "admin" ? "/admin" : "/dashboard");

    if (user.totp_enabled && !linkMode) {
      const pending = await createPendingTwoFactorToken(sessionUser);
      await setPendingTwoFactorCookie(pending);
      return NextResponse.redirect(`${appBaseUrl()}/login/2fa?next=${encodeURIComponent(destination)}`);
    }

    await setSessionCookie(sessionUser);
    return NextResponse.redirect(`${appBaseUrl()}${destination}`);
  } catch (error) {
    clearOAuthCookies(store);
    const message = error instanceof Error ? error.message : "Google sign-in failed.";
    console.error("Google OAuth callback failed", message);
    return oauthError(message, linkMode ? "/security" : "/login");
  }
}
