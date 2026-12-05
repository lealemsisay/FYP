import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getSearchHistory } from "@/lib/scholarships";
import { jsonError } from "@/lib/api";
import { validateCsrfRequest } from "@/lib/csrf";
import { isUuid } from "@/lib/uuid";

export async function GET() {
  const session = await getSession();
  if (!session) return jsonError("Please sign in to continue.", 401);
  if (session.role !== "student") return jsonError("Student access only.", 403);
  const history = await getSearchHistory(session.userId);
  return NextResponse.json({ history });
}

export async function DELETE(request: Request) {
  if (!(await validateCsrfRequest(request))) return jsonError("Invalid CSRF token.", 403);
  const session = await getSession();
  if (!session) return jsonError("Please sign in to continue.", 401);
  if (session.role !== "student") return jsonError("Student access only.", 403);
  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  try {
    if (id) {
      if (!isUuid(id)) return jsonError("Invalid history ID.", 400);
      await query(`DELETE FROM search_history WHERE id = $1 AND user_id = $2`, [id, session.userId]);
    } else {
      await query(`DELETE FROM search_history WHERE user_id = $1`, [session.userId]);
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("history delete failed", error);
    return jsonError("Could not clear your search history.", 500);
  }
}
