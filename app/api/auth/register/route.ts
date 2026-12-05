import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import { registerSchema } from "@/lib/validation";
import { firstIssue, jsonError, readJson } from "@/lib/api";
import { validateCsrfRequest } from "@/lib/csrf";
import { enforceRateLimit, rateLimitConfig, RATE_LIMIT_DEFAULTS, authRateLimitKey } from "@/lib/rate-limit";
import { isUniqueViolation } from "@/lib/postgres";
import { createStudentAccount } from "@/lib/registration";

export async function POST(request: Request) {
  if (!(await validateCsrfRequest(request))) return jsonError("Invalid CSRF token.", 403);

  const body = await readJson(request);
  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) return jsonError(firstIssue(parsed.error));

  const { fullName, email, password } = parsed.data;
  const limited = await enforceRateLimit({
    key: authRateLimitKey("register", request, email),
    ...rateLimitConfig("REGISTER", RATE_LIMIT_DEFAULTS.REGISTER),
  });
  if (limited) return limited;

  const passwordHash = await hashPassword(password);
  const client = await pool.connect();
  try {
    const user = await createStudentAccount(
      client,
      { fullName, email, passwordHash },
      async (dbClient, createdUser) => {
        await setSessionCookie(
          { userId: String(createdUser.id), email: String(createdUser.email), fullName: String(createdUser.full_name), role: "student", profilePictureUrl: null },
          {},
          dbClient.query.bind(dbClient),
        );
      },
    );

    return NextResponse.json(
      { user: { id: user.id, fullName: user.full_name, email: user.email, role: user.role, profilePictureUrl: null } },
      { status: 201, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("register failed", error instanceof Error ? error.message : "unknown");
    if (isUniqueViolation(error) || (error instanceof Error && error.message === "Duplicate email")) {
      return jsonError("An account with this email already exists.", 409);
    }
    return jsonError("Could not create your account. Please try again.", 500);
  } finally {
    client.release();
  }
}
