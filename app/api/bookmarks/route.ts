import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getBookmarkedScholarships, getSavedCount } from "@/lib/scholarships";
import { jsonError, readJson } from "@/lib/api";
import { validateCsrfRequest } from "@/lib/csrf";
import { isUuid } from "@/lib/uuid";

export async function GET() {
  const session = await getSession();
  if (!session) return jsonError("Please sign in to continue.", 401);
  if (session.role !== "student") return jsonError("Student access only.", 403);
  const items = await getBookmarkedScholarships(session.userId);
  return NextResponse.json({ bookmarks: items, count: items.length });
}

export async function POST(request: Request) {
  if (!(await validateCsrfRequest(request))) return jsonError("Invalid CSRF token.", 403);
  const session = await getSession();
  if (!session) return jsonError("Please sign in to save scholarships.", 401);
  if (session.role !== "student") return jsonError("Student access only.", 403);
  const body = await readJson(request);
  const scholarshipId = typeof body.scholarshipId === "string" ? body.scholarshipId : "";
  if (!scholarshipId) return jsonError("A scholarship is required.");
  if (!isUuid(scholarshipId)) return jsonError("Invalid scholarship ID.", 400);

  try {
    const scholarship = await query(
      `SELECT id FROM scholarships WHERE id = $1 AND status = 'active'`,
      [scholarshipId],
    );
    if (!scholarship.rowCount) return jsonError("Scholarship not found.", 404);
    await query(
      `INSERT INTO bookmarks (user_id, scholarship_id) VALUES ($1, $2)
       ON CONFLICT (user_id, scholarship_id) DO NOTHING`,
      [session.userId, scholarshipId],
    );
    return NextResponse.json({ ok: true, bookmarked: true, count: await getSavedCount(session.userId) });
  } catch (error) {
    console.error("bookmark failed", error);
    return jsonError("Could not save this scholarship.", 500);
  }
}

export async function DELETE(request: Request) {
  if (!(await validateCsrfRequest(request))) return jsonError("Invalid CSRF token.", 403);
  const session = await getSession();
  if (!session) return jsonError("Please sign in to continue.", 401);
  if (session.role !== "student") return jsonError("Student access only.", 403);
  const url = new URL(request.url);
  const body = await readJson(request);
  const scholarshipId =
    (typeof body.scholarshipId === "string" && body.scholarshipId) || url.searchParams.get("id") || "";
  if (!scholarshipId) return jsonError("A scholarship is required.");
  if (!isUuid(scholarshipId)) return jsonError("Invalid scholarship ID.", 400);
  try {
    await query(`DELETE FROM bookmarks WHERE user_id = $1 AND scholarship_id = $2`, [
      session.userId,
      scholarshipId,
    ]);
    return NextResponse.json({ ok: true, bookmarked: false, count: await getSavedCount(session.userId) });
  } catch (error) {
    console.error("bookmark removal failed", error);
    return jsonError("Could not remove this bookmark.", 500);
  }
}
