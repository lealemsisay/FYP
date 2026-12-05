import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import type { PoolClient } from "pg";
import { pool, query } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { scholarshipSchema, type ScholarshipInput } from "@/lib/validation";
import { firstIssue, jsonError, readJson } from "@/lib/api";
import { slugify } from "@/lib/utils";
import { validateCsrfRequest } from "@/lib/csrf";
import { enforceRateLimit, rateLimitConfig, RATE_LIMIT_DEFAULTS, authRateLimitKey } from "@/lib/rate-limit";
import { isUniqueViolation } from "@/lib/postgres";

async function uniqueSlug(title: string) {
  const base = slugify(title) || "scholarship";
  let candidate = base;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const existing = await query(`SELECT 1 FROM scholarships WHERE slug = $1`, [candidate]);
    if (!existing.rowCount) return candidate;
    candidate = `${base}-${randomBytes(2).toString("hex")}`;
  }
  return `${base}-${Date.now()}`;
}

async function replaceChildren(client: PoolClient, scholarshipId: string, data: ScholarshipInput) {
  await client.query(`DELETE FROM scholarship_benefits WHERE scholarship_id = $1`, [scholarshipId]);
  await client.query(`DELETE FROM scholarship_eligibility WHERE scholarship_id = $1`, [scholarshipId]);
  await client.query(`DELETE FROM scholarship_documents WHERE scholarship_id = $1`, [scholarshipId]);

  for (const [index, benefit] of (data.benefits ?? []).entries()) {
    await client.query(
      `INSERT INTO scholarship_benefits (scholarship_id, title, description, sort_order)
       VALUES ($1, $2, nullif($3,''), $4)`,
      [scholarshipId, benefit.title, benefit.description ?? "", index],
    );
  }
  for (const [index, requirement] of (data.requirements ?? []).entries()) {
    await client.query(
      `INSERT INTO scholarship_eligibility
        (scholarship_id, requirement_type, description, operator, expected_value, is_required, sort_order)
       VALUES ($1, $2, $3, $4, nullif($5,''), $6, $7)`,
      [
        scholarshipId,
        requirement.requirementType,
        requirement.description,
        requirement.operator || "equals",
        requirement.expectedValue ?? "",
        requirement.isRequired,
        index,
      ],
    );
  }
  for (const [index, document] of (data.documents ?? []).entries()) {
    await client.query(
      `INSERT INTO scholarship_documents (scholarship_id, title, url, document_type, sort_order)
       VALUES ($1, $2, $3, $4, $5)`,
      [scholarshipId, document.title, document.url, document.documentType || "Guideline", index],
    );
  }
}

export async function GET(request: Request) {
  const session = await getSession();
  const limited = await enforceRateLimit({ key: authRateLimitKey("scholarship", request, session?.userId), ...rateLimitConfig("SCHOLARSHIP", RATE_LIMIT_DEFAULTS.SCHOLARSHIP) });
  if (limited) return limited;
  const url = new URL(request.url);
  const q = url.searchParams.get("q")?.trim() ?? "";
  const includeInactive = session?.role === "admin";
  const conditions = ["($1 = '' OR s.title ILIKE '%' || $1 || '%' OR s.provider ILIKE '%' || $1 || '%')"];
  if (!includeInactive) conditions.push("s.status = 'active'");
  const result = await query(
    `SELECT s.id, s.title, s.provider, s.study_destination, s.study_levels, s.funding_type,
            to_char(s.application_deadline, 'YYYY-MM-DD') AS application_deadline, s.status
     FROM scholarships s WHERE ${conditions.join(" AND ")}
     ORDER BY s.created_at DESC LIMIT 100`,
    [q],
  );
  return NextResponse.json({ scholarships: result.rows });
}

export async function POST(request: Request) {
  if (!(await validateCsrfRequest(request))) return jsonError("Invalid CSRF token.", 403);
  const session = await getSession();
  const limited = await enforceRateLimit({ key: authRateLimitKey("scholarship", request, session?.userId), ...rateLimitConfig("SCHOLARSHIP", RATE_LIMIT_DEFAULTS.SCHOLARSHIP) });
  if (limited) return limited;
  if (!session) return jsonError("Please sign in to continue.", 401);
  if (session.role !== "admin") return jsonError("Administrator access required.", 403);

  const body = await readJson(request);
  const parsed = scholarshipSchema.safeParse(body);
  if (!parsed.success) return jsonError(firstIssue(parsed.error));
  const data = parsed.data;

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const slug = await uniqueSlug(data.title);
    const result = await client.query(
      `INSERT INTO scholarships (
         title, slug, summary, description, provider, provider_url, study_destination,
         study_levels, fields_of_study, funding_type, benefits_summary, application_deadline,
         official_url, source_url, last_verified_at, status, created_by
       ) VALUES (
         $1, $2, $3, $4, $5, nullif($6,''), $7, $8::text[], $9::text[], $10, nullif($11,''),
         nullif($12,'')::date, $13, nullif($14,''), nullif($15,'')::date, $16, $17
       ) RETURNING id`,
      [
        data.title,
        slug,
        data.summary,
        data.description,
        data.provider,
        data.providerUrl ?? "",
        data.studyDestination,
        data.studyLevels,
        data.fieldsOfStudy,
        data.fundingType,
        data.benefitsSummary ?? "",
        data.applicationDeadline ?? "",
        data.officialUrl,
        data.sourceUrl ?? "",
        data.lastVerifiedAt ?? "",
        data.status,
        session.userId,
      ],
    );
    await replaceChildren(client, String(result.rows[0].id), data);
    await client.query("COMMIT");
    return NextResponse.json({ id: result.rows[0].id, ok: true }, { status: 201 });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("scholarship create failed", error instanceof Error ? error.message : "unknown");
    if (isUniqueViolation(error)) return jsonError("A scholarship with this slug already exists.", 409);
    return jsonError("Could not create the scholarship. Please check the form and try again.", 500);
  } finally {
    client.release();
  }
}
