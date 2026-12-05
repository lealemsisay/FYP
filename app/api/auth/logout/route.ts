import { NextResponse } from "next/server";
import { clearSessionCookie } from "@/lib/auth";
import { validateCsrfRequest } from "@/lib/csrf";
import { jsonError } from "@/lib/api";

export async function POST(request: Request) {
  if (!(await validateCsrfRequest(request))) return jsonError("Invalid CSRF token.", 403);
  try {
    await clearSessionCookie();
  } catch (error) {
    console.error("logout cleanup failed", error instanceof Error ? error.message : "unknown");
    // clearSessionCookie also attempts browser cookie cleanup before any DB revocation can fail.
  }
  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
