import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { jsonError, readJson } from "@/lib/api";
import { encryptSecret, generateTotpSecret, otpauthQrCodeDataUrl, otpauthUri } from "@/lib/totp";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return jsonError("Please sign in to continue.", 401);
  await readJson(request).catch(() => ({}));

  const userResult = await query<{ totp_enabled: boolean; email: string }>(
    `SELECT totp_enabled, email FROM users WHERE id = $1`,
    [session.userId],
  );
  const user = userResult.rows[0];
  if (!user) return jsonError("Account not found.", 404);
  if (user.totp_enabled) return jsonError("Two-factor authentication is already enabled.", 409);

  const secret = generateTotpSecret();
  await query(`UPDATE users SET totp_secret = $1, totp_enabled = false, updated_at = now() WHERE id = $2`, [
    encryptSecret(secret),
    session.userId,
  ]);
  const uri = otpauthUri(user.email, secret);
  const qrCodeDataUrl = await otpauthQrCodeDataUrl(uri);
  return NextResponse.json({ secret, otpauthUri: uri, qrCodeDataUrl });
}
