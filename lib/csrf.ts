import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { jwtSigningKey } from "@/lib/env";

export const CSRF_COOKIE_NAME = "edlegna_csrf";
export const CSRF_HEADER_NAME = "x-csrf-token";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
const SESSION_COOKIE_NAME = "edlegna_session";
const PENDING_2FA_COOKIE_NAME = "edlegna_2fa_pending";

function secret() {
  return jwtSigningKey();
}

function hmac(value: string) {
  return createHmac("sha256", secret()).update(value).digest("base64url");
}

function safeEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export function createCsrfToken(scope: string) {
  const nonce = randomBytes(24).toString("base64url");
  return `${nonce}.${hmac(`${scope}:${nonce}`)}`;
}

export function verifyCsrfToken(token: string, scope: string) {
  const [nonce, signature] = token.split(".");
  if (!nonce || !signature) return false;
  return safeEqual(signature, hmac(`${scope}:${nonce}`));
}

export async function setCsrfCookie(scope: string) {
  const store = await cookies();
  store.set(CSRF_COOKIE_NAME, createCsrfToken(scope), {
    httpOnly: false, // frontend must read token and send x-csrf-token
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });
}

export async function clearCsrfCookie() {
  const store = await cookies();
  store.set(CSRF_COOKIE_NAME, "", {
    httpOnly: false,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export function allowedOrigins() {
  const extra = (process.env.ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  const app = process.env.NEXT_PUBLIC_APP_URL ?? process.env.APP_URL ?? "http://localhost:3000";
  const origins = new Set<string>();
  try { origins.add(new URL(app).origin); } catch { origins.add("http://localhost:3000"); }
  origins.add("http://localhost:3000");
  origins.add("http://127.0.0.1:3000");
  for (const origin of extra) {
    try { origins.add(new URL(origin).origin); } catch { /* ignore invalid configured origins */ }
  }
  return origins;
}

export function isSameOriginRequest(request: Request) {
  const method = request.method.toUpperCase();
  if (SAFE_METHODS.has(method)) return true;
  const allowed = allowedOrigins();
  const origin = request.headers.get("origin");
  if (origin) {
    if (origin === "null") return false;
    try { return allowed.has(new URL(origin).origin); } catch { return false; }
  }
  const referer = request.headers.get("referer");
  if (referer) {
    try { return allowed.has(new URL(referer).origin); } catch { return false; }
  }
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite) return fetchSite === "same-origin" || fetchSite === "same-site" || fetchSite === "none";
  // If origin cannot be validated, rely on strict CSRF token for authenticated requests.
  return true;
}

export interface CsrfCookieStore {
  get(name: string): { value: string } | undefined;
}

export async function validateCsrfRequest(request: Request, providedStore?: CsrfCookieStore) {
  const method = request.method.toUpperCase();
  if (SAFE_METHODS.has(method)) return true;
  if (!isSameOriginRequest(request)) return false;

  const store = providedStore ?? (await cookies());
  const hasSession = Boolean(store.get(SESSION_COOKIE_NAME)?.value || store.get(PENDING_2FA_COOKIE_NAME)?.value);
  if (!hasSession) return true; // login/register + Google OAuth have no authenticated session; OAuth still uses state+PKCE

  const cookieToken = store.get(CSRF_COOKIE_NAME)?.value ?? "";
  const headerToken = request.headers.get(CSRF_HEADER_NAME) ?? request.headers.get("x-xsrf-token") ?? "";
  if (!cookieToken || !headerToken || !safeEqual(cookieToken, headerToken)) return false;

  // CSRF cookie is bound to the active session scope. For full sessions we accept
  // the token issued at login; refresh reissues it. For pending 2FA, scope=pending_2fa.
  const pendingTwoFactor = Boolean(store.get(PENDING_2FA_COOKIE_NAME)?.value);
  const fullSessionSid = extractSessionSid(store.get(SESSION_COOKIE_NAME)?.value ?? "");
  const expectedScope = pendingTwoFactor ? "pending_2fa" : fullSessionSid ?? "pending_2fa";
  return verifyCsrfToken(cookieToken, expectedScope);
}

function extractSessionSid(token: string): string | null {
  // Token signature is verified independently by lib/auth. This only extracts sid for CSRF scope.
  const payload = token.split(".")[1];
  if (!payload) return null;
  try {
    const decoded = Buffer.from(payload, "base64url").toString("utf8");
    const parsed = JSON.parse(decoded) as { sid?: string };
    return parsed.sid ?? null;
  } catch {
    return null;
  }
}
