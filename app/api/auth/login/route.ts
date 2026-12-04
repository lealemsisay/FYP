import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { setSessionCookie, verifyPassword } from "@/lib/auth";
import { loginSchema } from "@/lib/validation";
import { firstIssue, jsonError, readJson } from "@/lib/api";
import type { Role } from "@/lib/types";

export async function POST(request: Request) {
  const body = await readJson(request);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) return jsonError(firstIssue(parsed.error));

  const { email, password } = parsed.data;
  try {
    const result = await query(
      `SELECT id, full_name, email, password_hash, role, account_status FROM users WHERE email = $1`,
      [email],
    );
    const user = result.rows[0];
    if (!user) return jsonError("Email or password is incorrect.", 401);
    if (user.account_status !== "active") {
      return jsonError("This account is disabled. Please contact an administrator.", 403);
    }
    const valid = await verifyPassword(password, String(user.password_hash));
    if (!valid) return jsonError("Email or password is incorrect.", 401);

    const role = user.role as Role;
    await setSessionCookie({
      userId: String(user.id),
      email: String(user.email),
      fullName: String(user.full_name),
      role,
    });
    return NextResponse.json({
      user: { id: user.id, fullName: user.full_name, email: user.email, role },
      redirect: role === "admin" ? "/admin" : "/dashboard",
    });
  } catch (error) {
    console.error("login failed", error);
    return jsonError("Could not sign you in right now. Please try again.", 500);
  }
}
