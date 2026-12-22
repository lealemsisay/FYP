import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { appBaseUrl } from "@/lib/oauth";
import { forgotPasswordSchema } from "@/lib/validation";
import { firstIssue, jsonError, readJson } from "@/lib/api";
import { validateCsrfRequest } from "@/lib/csrf";
import { authRateLimitKey, enforceRateLimit, RATE_LIMIT_DEFAULTS, rateLimitConfig } from "@/lib/rate-limit";
import { sendPasswordResetEmail } from "@/lib/mailer";

function resetTokenHash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function POST(request: Request) {
  if (!(await validateCsrfRequest(request))) return jsonError("Invalid CSRF token.", 403);
  const parsed = forgotPasswordSchema.safeParse(await readJson(request));
  if (!parsed.success) return jsonError(firstIssue(parsed.error));

  const { email } = parsed.data;
  const limited = await enforceRateLimit({
    key: authRateLimitKey("password_reset_request", request, email),
    ...rateLimitConfig("PASSWORD_RESET", RATE_LIMIT_DEFAULTS.PASSWORD_RESET),
  });
  if (limited) return limited;

  try {
    const userResult = await pool.query<{ id: string; full_name: string; email: string; account_status: string }>(
      `SELECT id, full_name, email, account_status FROM users WHERE lower(email) = $1 LIMIT 1`,
      [email],
    );
    const user = userResult.rows[0];
    if (user && user.account_status === "active") {
      const token = randomBytes(32).toString("base64url");
      const tokenHash = resetTokenHash(token);
      await pool.query(
        `UPDATE password_reset_tokens SET used_at = COALESCE(used_at, now()) WHERE user_id = $1 AND used_at IS NULL`,
        [user.id],
      );
      await pool.query(
        `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
         VALUES ($1, $2, now() + interval '30 minutes')`,
        [user.id, tokenHash],
      );
      await sendPasswordResetEmail({
        to: user.email,
        fullName: user.full_name,
        resetUrl: `${appBaseUrl()}/reset-password?token=${encodeURIComponent(token)}`,
      });
    }
  } catch (error) {
    console.error("password reset request failed", error instanceof Error ? error.message : "unknown");
  }

  return NextResponse.json(
    { ok: true, message: "If an account exists for this email, password reset instructions will be sent." },
    { headers: { "Cache-Control": "no-store" } },
  );
}
