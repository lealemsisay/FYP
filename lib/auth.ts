import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import type { Role, SessionUser } from "@/lib/types";

const COOKIE_NAME = "edlegna_session";
const TWO_FACTOR_COOKIE_NAME = "edlegna_2fa_pending";
const SESSION_SECONDS = 60 * 60 * 24 * 7;
const TWO_FACTOR_SECONDS = 60 * 5;

function secretKey() {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET is not configured");
  return new TextEncoder().encode(secret);
}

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

export async function createSessionToken(user: SessionUser) {
  return new SignJWT({
    userId: user.userId,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    profilePictureUrl: user.profilePictureUrl ?? null,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_SECONDS}s`)
    .sign(secretKey());
}

export async function setSessionCookie(user: SessionUser) {
  const token = await createSessionToken(user);
  const store = await cookies();
  store.set(COOKIE_NAME, token, { ...cookieBase(), maxAge: SESSION_SECONDS });
}

export async function clearPendingTwoFactorCookie() {
  const store = await cookies();
  store.set(TWO_FACTOR_COOKIE_NAME, "", { ...cookieBase(), maxAge: 0 });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.set(COOKIE_NAME, "", { ...cookieBase(), maxAge: 0 });
  store.set(TWO_FACTOR_COOKIE_NAME, "", { ...cookieBase(), maxAge: 0 });
}

export async function createPendingTwoFactorToken(user: SessionUser) {
  return new SignJWT({ userId: user.userId, type: "two_factor_pending" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${TWO_FACTOR_SECONDS}s`)
    .sign(secretKey());
}

export async function setPendingTwoFactorCookie(token: string) {
  const store = await cookies();
  store.set(TWO_FACTOR_COOKIE_NAME, token, { ...cookieBase(), maxAge: TWO_FACTOR_SECONDS });
}

export async function getPendingTwoFactorUserId(): Promise<string | null> {
  try {
    const store = await cookies();
    const token = store.get(TWO_FACTOR_COOKIE_NAME)?.value;
    if (!token) return null;
    const { payload } = await jwtVerify(token, secretKey());
    if (payload.type !== "two_factor_pending" || !payload.userId) return null;
    return String(payload.userId);
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionUser | null> {
  try {
    const store = await cookies();
    const token = store.get(COOKIE_NAME)?.value;
    if (!token) return null;
    const { payload } = await jwtVerify(token, secretKey());
    if (!payload.userId || !payload.role) return null;
    return {
      userId: String(payload.userId),
      email: String(payload.email),
      fullName: String(payload.fullName),
      role: payload.role as Role,
      profilePictureUrl: payload.profilePictureUrl ? String(payload.profilePictureUrl) : null,
    };
  } catch {
    return null;
  }
}

export async function requireStudent(nextPath = "/dashboard") {
  const session = await getSession();
  if (!session) redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  if (session.role === "admin") redirect("/admin");
  return session;
}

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
