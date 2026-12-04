import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { jsonError } from "@/lib/api";

export async function GET() {
  const session = await getSession();
  if (!session) return jsonError("Please sign in to continue.", 401);
  const result = await query<{ totp_enabled: boolean }>(`SELECT totp_enabled FROM users WHERE id = $1`, [session.userId]);
  return NextResponse.json({ totpEnabled: Boolean(result.rows[0]?.totp_enabled) });
}
