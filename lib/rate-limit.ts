import { NextResponse } from "next/server";
import { pool } from "@/lib/db";

export interface RateLimitOptions {
  key: string;
  limit: number;
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  count: number;
  limit: number;
  retryAfterSeconds: number;
  resetAt: Date;
}

function envInt(name: string, fallback: number) {
  const value = Number.parseInt(process.env[name] ?? "", 10);
  return Number.isInteger(value) && value > 0 ? value : fallback;
}

export function rateLimitConfig(name: string, defaults: { limit: number; windowMs: number }) {
  return {
    limit: envInt(`${name}_RATE_LIMIT_MAX`, defaults.limit),
    windowMs: envInt(`${name}_RATE_LIMIT_WINDOW_MS`, defaults.windowMs),
  };
}

export async function checkRateLimit(
  { key, limit, windowMs }: RateLimitOptions,
  queryFn: (text: string, params?: unknown[]) => Promise<{ rows: Array<{ count: number; window_expires_at: Date | string }> }> = pool.query.bind(pool) as unknown as (text: string, params?: unknown[]) => Promise<{ rows: Array<{ count: number; window_expires_at: Date | string }> }>,
): Promise<RateLimitResult> {
  const safeKey = key.slice(0, 500);
  const safeLimit = Math.max(1, Math.trunc(limit));
  const safeWindowMs = Math.max(1, Math.trunc(windowMs));
  const result = await queryFn(
    `INSERT INTO rate_limits (key, count, window_started_at, window_expires_at, updated_at)
     VALUES ($1, 1, now(), now() + ($2::text || ' milliseconds')::interval, now())
     ON CONFLICT (key) DO UPDATE SET
       count = CASE WHEN rate_limits.window_expires_at <= now() THEN 1 ELSE rate_limits.count + 1 END,
       window_started_at = CASE WHEN rate_limits.window_expires_at <= now() THEN now() ELSE rate_limits.window_started_at END,
       window_expires_at = CASE WHEN rate_limits.window_expires_at <= now() THEN now() + ($2::text || ' milliseconds')::interval ELSE rate_limits.window_expires_at END,
       updated_at = now()
     RETURNING count, window_expires_at`,
    [safeKey, safeWindowMs],
  );
  const row = result.rows[0];
  const resetAt = new Date(row.window_expires_at);
  const retryAfterSeconds = Math.max(1, Math.ceil((resetAt.getTime() - Date.now()) / 1000));
  return { allowed: row.count <= safeLimit, count: row.count, limit: safeLimit, retryAfterSeconds, resetAt };
}

export async function enforceRateLimit(
  options: RateLimitOptions,
  queryFn?: (text: string, params?: unknown[]) => Promise<{ rows: Array<{ count: number; window_expires_at: Date | string }> }>,
) {
  const result = await checkRateLimit(options, queryFn);
  if (result.allowed) return null;
  return NextResponse.json(
    { error: "Too many requests. Please try again later." },
    {
      status: 429,
      headers: {
        "Retry-After": String(result.retryAfterSeconds),
        "Cache-Control": "no-store",
        "X-RateLimit-Limit": String(result.limit),
        "X-RateLimit-Remaining": "0",
        "X-RateLimit-Reset": result.resetAt.toISOString(),
      },
    },
  );
}

export function getClientIp(request: Request) {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    request.headers.get("cf-connecting-ip")?.trim() ||
    "unknown"
  );
}

export function authRateLimitKey(scope: string, request: Request, identity?: string | null) {
  return `${scope}:${getClientIp(request)}${identity ? `:${identity.toLowerCase()}` : ""}`;
}

export const RATE_LIMIT_DEFAULTS = {
  LOGIN: { limit: 10, windowMs: 15 * 60_000 },
  REGISTER: { limit: 5, windowMs: 60 * 60_000 },
  GOOGLE_OAUTH_INIT: { limit: 20, windowMs: 15 * 60_000 },
  GOOGLE_OAUTH_CALLBACK: { limit: 20, windowMs: 15 * 60_000 },
  TOTP_VERIFY: { limit: 5, windowMs: 5 * 60_000 },
  TOTP_SETUP: { limit: 5, windowMs: 60 * 60_000 },
  PASSWORD_RESET: { limit: 5, windowMs: 60 * 60_000 },
  SCHOLARSHIP: { limit: 60, windowMs: 60_000 },
  SEARCH: { limit: 60, windowMs: 60_000 },
  DOCUMENT_UPLOAD: { limit: 20, windowMs: 60_000 },
};
