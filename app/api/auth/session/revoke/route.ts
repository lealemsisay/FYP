import { NextResponse } from "next/server";
import { getSession, revokeSession } from "@/lib/auth";
import { validateCsrfRequest } from "@/lib/csrf";
import { jsonError, readJson } from "@/lib/api";

export async function POST(request: Request) {
  if (!(await validateCsrfRequest(request))) return jsonError("Invalid CSRF token.", 403);
  const session = await getSession();
  if (!session) return jsonError("Please sign in to continue.", 401);
  const body = await readJson(request);
  const sessionId = typeof body.sessionId === "string" ? body.sessionId : typeof body.id === "string" ? body.id : "";
  if (!sessionId) return jsonError("A sessionId is required.");
  // Scope strictly to current user; cannot revoke another user's sessions.
  const revoked = await revokeSession(session.userId, sessionId, "user_revoked");
  return NextResponse.json({ ok: true, revoked }, { headers: { "Cache-Control": "no-store" } });
}
