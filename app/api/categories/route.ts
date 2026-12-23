import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { jsonError, readJson } from "@/lib/api";
import { validateCsrfRequest } from "@/lib/csrf";
import { slugify } from "@/lib/utils";

export async function GET() {
  const session = await getSession();
  if (!session) return jsonError("Please sign in to continue.", 401);
  if (session.role !== "admin") return jsonError("Administrator access required.", 403);
  try {
    const result = await pool.query(
      `SELECT id, name, slug, description, created_at, updated_at
       FROM scholarship_categories ORDER BY name`,
    );
    return NextResponse.json({ categories: result.rows });
  } catch (error) {
    console.error("category list failed", error);
    return jsonError("Could not load categories.", 500);
  }
}

export async function POST(request: Request) {
  if (!(await validateCsrfRequest(request))) return jsonError("Invalid CSRF token.", 403);
  const session = await getSession();
  if (!session) return jsonError("Please sign in to continue.", 401);
  if (session.role !== "admin") return jsonError("Administrator access required.", 403);
  const body = await readJson(request);
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const description = typeof body.description === "string" ? body.description.trim() : "";
  if (name.length < 2) return jsonError("Category name is required.");
  try {
    const slug = slugify(name);
    const result = await pool.query(
      `INSERT INTO scholarship_categories (name, slug, description)
       VALUES ($1, $2, nullif($3,''))
       ON CONFLICT (slug) DO NOTHING
       RETURNING id, name, slug, description, created_at, updated_at`,
      [name, slug, description],
    );
    if (!result.rows[0]) return jsonError("A category with this name already exists.", 409);
    return NextResponse.json({ category: result.rows[0] }, { status: 201 });
  } catch (error) {
    console.error("category create failed", error);
    return jsonError("Could not create the category.", 500);
  }
}
