import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { query } from "@/lib/db";
import { jsonError } from "@/lib/api";

interface SessionListRow {
  id: string;
  created_at: Date | string;
  expires_at: Date | string;
  last_activity_at: Date | string;
  revoked_at: Date | string | null;
  revoked_reason: string | null;
  ip_address: string | null;
  user_agent: string | null;
  metadata: Record<string, unknown>;
}

export async function GET() {
  const session = await getSession();
  if (!session) return jsonError("Please sign in to continue.", 401);
  const result = await query<SessionListRow>(
    `SELECT id, created_at, expires_at, last_activity_at, revoked_at, revoked_reason, ip_address, user_agent, metadata
     FROM sessions
     WHERE user_id = $1 AND revoked_at IS NULL AND expires_at > now()
     ORDER BY last_activity_at DESC`,
    [session.userId],
  );
  const sessions = result.rows.map((row) => ({
    id: row.id,
    createdAt: new Date(row.created_at).toISOString(),
    expiresAt: new Date(row.expires_at).toISOString(),
    lastActivityAt: new Date(row.last_activity_at).toISOString(),
    revokedAt: row.revoked_at ? new Date(row.revoked_at).toISOString() : null,
    revokedReason: row.revoked_reason,
    ipAddress: row.ip_address,
    userAgent: row.user_agent,
    metadata: row.metadata ?? {},
    current: row.id === session.sessionId,
  }));
  return NextResponse.json({ sessions }, { headers: { "Cache-Control": "no-store" } });
}
