import { NextResponse } from "next/server";
import { getSession, refreshSession } from "@/lib/auth";
import { validateCsrfRequest } from "@/lib/csrf";
import { jsonError } from "@/lib/api";

export async function POST(request: Request) {
  if (!(await validateCsrfRequest(request))) return jsonError("Invalid CSRF token.", 403);
  const session = await getSession();
  if (!session || !session.sessionId) return jsonError("Please sign in to continue.", 401);
  try {
    const refreshed = await refreshSession(session);
    return NextResponse.json(
      { ok: true, sessionId: refreshed.sessionId, expiresAt: refreshed.expiresAt },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return jsonError("Session expired or revoked.", 401);
  }
}
