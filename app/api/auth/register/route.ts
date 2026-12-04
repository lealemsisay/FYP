import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import { registerSchema } from "@/lib/validation";
import { firstIssue, jsonError, readJson } from "@/lib/api";

export async function POST(request: Request) {
  const body = await readJson(request);
  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) return jsonError(firstIssue(parsed.error));

  const { fullName, email, password } = parsed.data;
  try {
    const existing = await query(`SELECT 1 FROM users WHERE lower(email) = $1`, [email]);
    if (existing.rowCount && existing.rowCount > 0) {
      return jsonError("An account with this email already exists.", 409);
    }
    const passwordHash = await hashPassword(password);
    const result = await query(
      `INSERT INTO users (full_name, email, password_hash, role)
       VALUES ($1, $2, $3, 'student')
       RETURNING id, full_name, email, role`,
      [fullName, email, passwordHash],
    );
    const user = result.rows[0];
    await query(`INSERT INTO student_profiles (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING`, [user.id]);
    await setSessionCookie({
      userId: String(user.id),
      email: String(user.email),
      fullName: String(user.full_name),
      role: "student",
      profilePictureUrl: null,
    });
    return NextResponse.json(
      {
        user: {
          id: user.id,
          fullName: user.full_name,
          email: user.email,
          role: user.role,
          profilePictureUrl: null,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("register failed", error);
    return jsonError("Could not create your account. Please try again.", 500);
  }
}
