import { NextResponse } from "next/server";
import type { PoolClient } from "pg";
import { pool } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getScholarshipDetails } from "@/lib/scholarships";
import { scholarshipSchema, type ScholarshipInput } from "@/lib/validation";
import { firstIssue, jsonError, readJson } from "@/lib/api";
import { validateCsrfRequest } from "@/lib/csrf";
import { enforceRateLimit, rateLimitConfig, RATE_LIMIT_DEFAULTS, authRateLimitKey } from "@/lib/rate-limit";
import { isUuid } from "@/lib/uuid";
import { isUniqueViolation } from "@/lib/postgres";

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

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: RouteContext) {
  const { id } = await context.params;
  const session = await getSession();
  const limited = await enforceRateLimit({ key: authRateLimitKey("scholarship", request, session?.userId), ...rateLimitConfig("SCHOLARSHIP", RATE_LIMIT_DEFAULTS.SCHOLARSHIP) });
  if (limited) return limited;
  if (!isUuid(id)) return jsonError("Invalid scholarship ID.", 400);
  const details = await getScholarshipDetails(id, session?.role === "admin");
  if (!details) return jsonError("Scholarship not found.", 404);
  return NextResponse.json({ scholarship: details });
}

export async function PATCH(request: Request, context: RouteContext) {
  if (!(await validateCsrfRequest(request))) return jsonError("Invalid CSRF token.", 403);
  const session = await getSession();
  const limited = await enforceRateLimit({ key: authRateLimitKey("scholarship", request, session?.userId), ...rateLimitConfig("SCHOLARSHIP", RATE_LIMIT_DEFAULTS.SCHOLARSHIP) });
  if (limited) return limited;
  if (!session) return jsonError("Please sign in to continue.", 401);
  if (session.role !== "admin") return jsonError("Administrator access required.", 403);
  const { id } = await context.params;
  if (!isUuid(id)) return jsonError("Invalid scholarship ID.", 400);

  const body = await readJson(request);
  const parsed = scholarshipSchema.safeParse(body);
  if (!parsed.success) return jsonError(firstIssue(parsed.error));
  const data = parsed.data;

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query(
      `UPDATE scholarships SET
         title = $1, summary = $2, description = $3, provider = $4, provider_url = nullif($5,''),
         study_destination = $6, study_levels = $7::text[], fields_of_study = $8::text[],
         funding_type = $9, benefits_summary = nullif($10,''), application_deadline = nullif($11,'')::date,
         official_url = $12, source_url = nullif($13,''), last_verified_at = nullif($14,'')::date,
         status = $15, updated_at = now()
       WHERE id = $16 RETURNING id`,
      [
        data.title,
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
        id,
      ],
    );
    if (!result.rowCount) {
      await client.query("ROLLBACK");
      return jsonError("Scholarship not found.", 404);
    }
    await replaceChildren(client, id, data);
    await client.query("COMMIT");
    return NextResponse.json({ id, ok: true });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("scholarship update failed", error instanceof Error ? error.message : "unknown");
    if (isUniqueViolation(error)) return jsonError("A scholarship with this slug already exists.", 409);
    return jsonError("Could not update the scholarship. Please try again.", 500);
  } finally {
    client.release();
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  if (!(await validateCsrfRequest(request))) return jsonError("Invalid CSRF token.", 403);
  const session = await getSession();
  const limited = await enforceRateLimit({ key: authRateLimitKey("scholarship", request, session?.userId), ...rateLimitConfig("SCHOLARSHIP", RATE_LIMIT_DEFAULTS.SCHOLARSHIP) });
  if (limited) return limited;
  if (!session) return jsonError("Please sign in to continue.", 401);
  if (session.role !== "admin") return jsonError("Administrator access required.", 403);
  const { id } = await context.params;
  if (!isUuid(id)) return jsonError("Invalid scholarship ID.", 400);
  try {
    const result = await pool.query(
      `UPDATE scholarships SET status = 'inactive', updated_at = now() WHERE id = $1 RETURNING id`,
      [id],
    );
    if (!result.rowCount) return jsonError("Scholarship not found.", 404);
    return NextResponse.json({ ok: true, id, status: "inactive" });
  } catch (error) {
    console.error("scholarship deactivate failed", error);
    return jsonError("Could not deactivate the scholarship.", 500);
  }
}
