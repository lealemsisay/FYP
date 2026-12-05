import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { query } from "@/lib/db";
import { clearCsrfCookie, setCsrfCookie } from "@/lib/csrf";
import {
  PENDING_2FA_SECONDS,
  SESSION_SECONDS,
  secureRandomId,
  signPendingTwoFactorJwt,
  signSessionJwt,
  verifyPendingTwoFactorJwt,
  verifySessionJwt,
} from "@/lib/jwt";
import type { Role, SessionUser } from "@/lib/types";

const COOKIE_NAME = "edlegna_session";
const TWO_FACTOR_COOKIE_NAME = "edlegna_2fa_pending";

function cookieBase() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
  };
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export async function createSessionToken(user: SessionUser, session?: { sid: string; jti?: string }) {
  // Kept for compatibility with existing callers. New server-side sessions use setSessionCookie.
  const { token } = await signSessionJwt(user, { sid: session?.sid ?? `legacy_${secureRandomId()}`, jti: session?.jti });
  return token;
}

interface SessionDbRow {
  id: string;
  user_id: string;
  user_role: string;
  email: string;
  full_name: string;
  profile_picture_url: string | null;
  account_status: string;
  expires_at: Date | string;
  revoked_at: Date | string | null;
  current_jwt_id: string;
}

export type SessionQuery = (
  text: string,
  params?: unknown[],
) => Promise<{ rows: SessionDbRow[]; rowCount?: number | null }>;

export async function getSessionFromToken(
  token: string,
  queryFn: SessionQuery = query as unknown as SessionQuery,
  options: { updateActivity?: boolean } = {},
): Promise<SessionUser | null> {
  try {
    const claims = await verifySessionJwt(token);
    const result = await queryFn(
      `SELECT s.id, s.user_id, s.expires_at, s.revoked_at, s.current_jwt_id,
              u.role AS user_role, u.email, u.full_name, u.profile_picture_url, u.account_status
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.id = $1 AND s.user_id = $2 AND s.current_jwt_id = $3
         AND s.revoked_at IS NULL AND s.expires_at > now() AND u.account_status = 'active'`,
      [claims.sid, claims.userId, claims.jti],
    );
    const row = result.rows[0];
    if (!row) return null;
    // Re-read account status + current role from PostgreSQL; never trust JWT alone.
    if (row.id !== claims.sid || row.user_id !== claims.userId) return null;
    if (row.current_jwt_id !== claims.jti) return null;
    if (row.account_status !== "active") return null;
    const role = row.user_role as Role;
    if (role !== "student" && role !== "admin") return null;
    if (new Date(row.expires_at).getTime() <= Date.now()) return null;
    if (row.revoked_at) return null;

    if (options.updateActivity !== false) {
      await queryFn(`UPDATE sessions SET last_activity_at = now() WHERE id = $1`, [row.id]);
    }

    return {
      userId: row.user_id,
      email: row.email,
      fullName: row.full_name,
      role,
      profilePictureUrl: row.profile_picture_url,
      sessionId: row.id,
      jti: row.current_jwt_id,
    };
  } catch {
    return null;
  }
}

export async function setSessionCookie(
  user: SessionUser,
  meta: { ipAddress?: string | null; userAgent?: string | null } = {},
  queryFn: (text: string, params?: unknown[]) => Promise<unknown> = query as unknown as (text: string, params?: unknown[]) => Promise<unknown>,
) {
  const sid = secureRandomId();
  const jti = secureRandomId();
  const issuedAt = new Date();
  const expiresAt = new Date(issuedAt.getTime() + SESSION_SECONDS * 1000);
  const h = await headers();
  const ipAddress = meta.ipAddress ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip") ?? null;
  const userAgent = meta.userAgent ?? h.get("user-agent") ?? null;

  await queryFn(
    `INSERT INTO sessions (id, user_id, created_at, expires_at, last_activity_at, revoked_at, ip_address, user_agent, metadata, current_jwt_id)
     VALUES ($1, $2, $3, $4, $3, NULL, $5, $6, $7::jsonb, $8)`,
    [
      sid,
      user.userId,
      issuedAt.toISOString(),
      expiresAt.toISOString(),
      ipAddress,
      userAgent,
      JSON.stringify({}),
      jti,
    ],
  );

  const { token } = await signSessionJwt(user, { sid, jti, issuedAt, expiresAt });
  const store = await cookies();
  store.set(COOKIE_NAME, token, { ...cookieBase(), maxAge: SESSION_SECONDS });
  await setCsrfCookie(sid);
  return { sessionId: sid, jti, expiresAt };
}

export async function clearPendingTwoFactorCookie() {
  const store = await cookies();
  store.set(TWO_FACTOR_COOKIE_NAME, "", { ...cookieBase(), maxAge: 0 });
}

export async function clearSessionCookie() {
  // Logout must clear browser state even if server-side revocation has a transient DB error.
  const session = await getSession().catch(() => null);
  if (session?.sessionId) {
    try {
      await query(`UPDATE sessions SET revoked_at = now(), revoked_reason = 'logout' WHERE id = $1 AND user_id = $2`, [
        session.sessionId,
        session.userId,
      ]);
    } catch (error) {
      console.error("server-side session revocation failed", error instanceof Error ? error.message : "unknown");
    }
  }
  const store = await cookies();
  store.set(COOKIE_NAME, "", { ...cookieBase(), maxAge: 0 });
  store.set(TWO_FACTOR_COOKIE_NAME, "", { ...cookieBase(), maxAge: 0 });
  await clearCsrfCookie();
}

export async function createPendingTwoFactorToken(user: SessionUser) {
  const { token } = await signPendingTwoFactorJwt(user.userId);
  return token;
}

export async function setPendingTwoFactorCookie(token: string) {
  const store = await cookies();
  store.set(TWO_FACTOR_COOKIE_NAME, token, { ...cookieBase(), maxAge: PENDING_2FA_SECONDS });
  await setCsrfCookie("pending_2fa");
}

export async function getPendingTwoFactorUserId(): Promise<string | null> {
  try {
    const store = await cookies();
    const token = store.get(TWO_FACTOR_COOKIE_NAME)?.value;
    if (!token) return null;
    const pending = await verifyPendingTwoFactorJwt(token);
    return pending.userId;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionUser | null> {
  try {
    const store = await cookies();
    const token = store.get(COOKIE_NAME)?.value;
    if (!token) return null;
    return await getSessionFromToken(token);
  } catch {
    return null;
  }
}

export async function refreshSession(session: SessionUser) {
  if (!session.sessionId) throw new Error("Missing server-side session");
  const sid = session.sessionId;
  const jti = secureRandomId();
  const issuedAt = new Date();
  const expiresAt = new Date(issuedAt.getTime() + SESSION_SECONDS * 1000);
  const result = await query<{ id: string }>(
    `UPDATE sessions
     SET current_jwt_id = $1, expires_at = $2, last_activity_at = now(), revoked_at = NULL, revoked_reason = NULL
     WHERE id = $3 AND user_id = $4 AND revoked_at IS NULL AND expires_at > now()
     RETURNING id`,
    [jti, expiresAt.toISOString(), sid, session.userId],
  );
  if (!result.rows[0]) throw new Error("Session expired or revoked");
  const { token } = await signSessionJwt(session, { sid, jti, issuedAt, expiresAt });
  const store = await cookies();
  store.set(COOKIE_NAME, token, { ...cookieBase(), maxAge: SESSION_SECONDS });
  await setCsrfCookie(sid);
  return { token, sessionId: sid, jti, expiresAt };
}

export async function revokeSession(
  userId: string,
  sessionId: string,
  reason = "revoked",
  queryFn: (text: string, params?: unknown[]) => Promise<{ rowCount?: number | null }> = query as unknown as (text: string, params?: unknown[]) => Promise<{ rowCount?: number | null }>,
) {
  const result = await queryFn(
    `UPDATE sessions SET revoked_at = now(), revoked_reason = $3 WHERE id = $1 AND user_id = $2 AND revoked_at IS NULL`,
    [sessionId, userId, reason],
  );
  return (result.rowCount ?? 0) > 0;
}

export async function revokeAllSessions(userId: string, reason = "revoked_all") {
  await query(`UPDATE sessions SET revoked_at = now(), revoked_reason = $2 WHERE user_id = $1 AND revoked_at IS NULL`, [userId, reason]);
}

export const requireStudent = async (nextPath = "/dashboard"): Promise<SessionUser> => {
  const session = await getSession();
  if (!session) redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  if (session.role !== "student") redirect("/admin");
  return session;
};

export async function requireAdmin() {
  const session = await getSession();
  if (!session) redirect("/login?next=/admin");
  if (session.role !== "admin") redirect("/dashboard");
  return session;
}

export function safeRedirectTarget(value: string | null | undefined, fallback = "/dashboard") {
  if (!value) return fallback;
  if (!value.startsWith("/") || value.startsWith("//")) return fallback;
  return value;
}
