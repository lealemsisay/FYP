import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { hashPassword, revokeAllSessions } from "@/lib/auth";
import { resetPasswordSchema } from "@/lib/validation";
import { firstIssue, jsonError, readJson } from "@/lib/api";
import { validateCsrfRequest } from "@/lib/csrf";
import { authRateLimitKey, enforceRateLimit, RATE_LIMIT_DEFAULTS, rateLimitConfig } from "@/lib/rate-limit";

function resetTokenHash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function POST(request: Request) {
  if (!(await validateCsrfRequest(request))) return jsonError("Invalid CSRF token.", 403);
  const parsed = resetPasswordSchema.safeParse(await readJson(request));
  if (!parsed.success) return jsonError(firstIssue(parsed.error));

  const limited = await enforceRateLimit({
    key: authRateLimitKey("password_reset_complete", request),
    ...rateLimitConfig("PASSWORD_RESET", RATE_LIMIT_DEFAULTS.PASSWORD_RESET),
  });
  if (limited) return limited;

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const tokenHash = resetTokenHash(parsed.data.token);
    const tokenResult = await client.query<{ user_id: string }>(
      `SELECT user_id FROM password_reset_tokens
       WHERE token_hash = $1 AND used_at IS NULL AND expires_at > now()
       LIMIT 1`,
      [tokenHash],
    );
    const token = tokenResult.rows[0];
    if (!token) {
      await client.query("ROLLBACK");
      return jsonError("This reset link is invalid or has expired.", 400);
    }

    const passwordHash = await hashPassword(parsed.data.password);
    await client.query(
      `UPDATE users SET password_hash = $1, updated_at = now() WHERE id = $2 AND account_status = 'active'`,
      [passwordHash, token.user_id],
    );
    await client.query(
      `UPDATE password_reset_tokens SET used_at = now() WHERE token_hash = $1`,
      [tokenHash],
    );
    await client.query("COMMIT");
    await revokeAllSessions(token.user_id, "password_reset");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    console.error("password reset failed", error instanceof Error ? error.message : "unknown");
    return jsonError("Could not reset your password. Please try again.", 500);
  } finally {
    client.release();
  }

  return NextResponse.json(
    { ok: true, message: "Password updated successfully. Existing sessions have been signed out." },
    { headers: { "Cache-Control": "no-store" } },
  );
}
