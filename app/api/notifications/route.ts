import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { jsonError, readJson } from "@/lib/api";
import { validateCsrfRequest } from "@/lib/csrf";
import { isUuid } from "@/lib/uuid";

export async function GET() {
  const session = await getSession();
  if (!session) return jsonError("Please sign in to continue.", 401);
  try {
    const result = await pool.query(
      `SELECT id, title, message, type, read_at, href, created_at
       FROM notifications
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 100`,
      [session.userId],
    );
    return NextResponse.json({ notifications: result.rows });
  } catch (error) {
    console.error("notification list failed", error);
    return jsonError("Could not load notifications.", 500);
  }
}

export async function PATCH(request: Request) {
  if (!(await validateCsrfRequest(request))) return jsonError("Invalid CSRF token.", 403);
  const session = await getSession();
  if (!session) return jsonError("Please sign in to continue.", 401);
  const body = await readJson(request);
  const id = typeof body.id === "string" ? body.id : "";
  const all = body.all === true;
  if (!all && (!id || !isUuid(id))) return jsonError("A notification ID is required.");
  try {
    if (all) {
      await pool.query(
        `UPDATE notifications SET read_at = now() WHERE user_id = $1 AND read_at IS NULL`,
        [session.userId],
      );
    } else {
      await pool.query(
        `UPDATE notifications SET read_at = now() WHERE id = $1 AND user_id = $2`,
        [id, session.userId],
      );
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("notification update failed", error);
    return jsonError("Could not update notifications.", 500);
  }
}
