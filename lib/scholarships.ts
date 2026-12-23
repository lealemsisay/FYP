import { query } from "@/lib/db";
import type {
  Scholarship,
  ScholarshipBenefit,
  ScholarshipDetails,
  ScholarshipDocument,
  EligibilityRequirement,
  StudentProfile,
} from "@/lib/types";

export function mapScholarship(row: Record<string, unknown>): Scholarship {
  return {
    id: String(row.id),
    title: String(row.title),
    slug: String(row.slug),
    summary: String(row.summary),
    description: String(row.description),
    provider: String(row.provider),
    providerUrl: (row.provider_url as string) ?? null,
    studyDestination: String(row.study_destination),
    studyLevels: (row.study_levels as string[]) ?? [],
    fieldsOfStudy: (row.fields_of_study as string[]) ?? [],
    fundingType: String(row.funding_type),
    benefitsSummary: (row.benefits_summary as string) ?? null,
    applicationDeadline: (row.application_deadline as string) ?? null,
    officialUrl: String(row.official_url),
    sourceUrl: (row.source_url as string) ?? null,
    lastVerifiedAt: (row.last_verified_at as string) ?? null,
    status: row.status as Scholarship["status"],
    createdAt: (row.created_at as Date)?.toISOString?.() ?? String(row.created_at),
    updatedAt: (row.updated_at as Date)?.toISOString?.() ?? String(row.updated_at),
  };
}

export function mapProfile(row: Record<string, unknown> | null): StudentProfile | null {
  if (!row) return null;
  return {
    id: String(row.id),
    userId: String(row.user_id),
    university: (row.university as string) ?? null,
    department: (row.department as string) ?? null,
    fieldOfStudy: (row.field_of_study as string) ?? null,
    academicLevel: (row.academic_level as string) ?? null,
    gpa: row.gpa === null || row.gpa === undefined ? null : Number(row.gpa),
    gpaScale: row.gpa_scale === null || row.gpa_scale === undefined ? 4 : Number(row.gpa_scale),
    nationality: (row.nationality as string) ?? null,
    countryOfResidence: (row.country_of_residence as string) ?? null,
    preferredDestinations: (row.preferred_destinations as string[]) ?? [],
    scholarshipInterests: (row.scholarship_interests as string[]) ?? [],
    englishTest: (row.english_test as string) ?? null,
    englishScore:
      row.english_score === null || row.english_score === undefined ? null : Number(row.english_score),
    dateOfBirth: (row.date_of_birth as string) ?? null,
    gender: (row.gender as string) ?? null,
    phone: (row.phone as string) ?? null,
    bio: (row.bio as string) ?? null,
    graduationYear: row.graduation_year === null || row.graduation_year === undefined ? null : Number(row.graduation_year),
    consentNotifications: row.consent_notifications === undefined ? true : Boolean(row.consent_notifications),
    updatedAt: (row.updated_at as Date)?.toISOString?.() ?? String(row.updated_at),
  };
}

export function mapRequirement(row: Record<string, unknown>): EligibilityRequirement {
  return {
    id: String(row.id),
    scholarshipId: String(row.scholarship_id),
    requirementType: String(row.requirement_type),
    description: String(row.description),
    operator: String(row.operator),
    expectedValue: (row.expected_value as string) ?? null,
    isRequired: Boolean(row.is_required),
    sortOrder: Number(row.sort_order ?? 0),
  };
}

export async function getProfile(userId: string) {
  const result = await query(
    `SELECT *, to_char(date_of_birth, 'YYYY-MM-DD') AS date_of_birth
     FROM student_profiles WHERE user_id = $1`,
    [userId],
  );
  return mapProfile(result.rows[0] ?? null);
}

export function scholarshipSelect(alias?: string) {
  const p = alias ? `${alias}.` : "";
  return `
    ${p}id, ${p}title, ${p}slug, ${p}summary, ${p}description, ${p}provider,
    ${p}provider_url, ${p}study_destination, ${p}study_levels, ${p}fields_of_study,
    ${p}funding_type, ${p}benefits_summary,
    to_char(${p}application_deadline, 'YYYY-MM-DD') AS application_deadline,
    ${p}official_url, ${p}source_url,
    to_char(${p}last_verified_at, 'YYYY-MM-DD') AS last_verified_at,
    ${p}status, ${p}created_at, ${p}updated_at
  `;
}

const SCHOLARSHIP_SELECT = scholarshipSelect();

export async function getScholarshipById(id: string, includeInactive = false) {
  try {
    const result = await query(
      `SELECT ${SCHOLARSHIP_SELECT} FROM scholarships
       WHERE id = $1 ${includeInactive ? "" : "AND status = 'active'"}`,
      [id],
    );
    return result.rows[0] ? mapScholarship(result.rows[0]) : null;
  } catch {
    return null;
  }
}

export async function getScholarshipDetails(
  id: string,
  includeInactive = false,
): Promise<ScholarshipDetails | null> {
  try {
    const scholarship = await getScholarshipById(id, includeInactive);
    if (!scholarship) return null;
    const [benefits, requirements, documents, bookmarks] = await Promise.all([
      query(
        `SELECT id, title, description, sort_order FROM scholarship_benefits
         WHERE scholarship_id = $1 ORDER BY sort_order, title`,
        [id],
      ),
      query(
        `SELECT id, scholarship_id, requirement_type, description, operator, expected_value, is_required, sort_order
         FROM scholarship_eligibility WHERE scholarship_id = $1 ORDER BY sort_order, description`,
        [id],
      ),
      query(
        `SELECT id, title, url, document_type, sort_order FROM scholarship_documents
         WHERE scholarship_id = $1 ORDER BY sort_order, title`,
        [id],
      ),
      query(`SELECT COUNT(*)::int AS count FROM bookmarks WHERE scholarship_id = $1`, [id]),
    ]);
    return {
      ...scholarship,
      benefits: benefits.rows.map((row) => ({
        id: String(row.id),
        title: String(row.title),
        description: (row.description as string) ?? null,
        sortOrder: Number(row.sort_order ?? 0),
      })) satisfies ScholarshipBenefit[],
      requirements: requirements.rows.map(mapRequirement),
      documents: documents.rows.map(
        (row) =>
          ({
            id: String(row.id),
            title: String(row.title),
            url: String(row.url),
            documentType: String(row.document_type),
            sortOrder: Number(row.sort_order ?? 0),
          }) satisfies ScholarshipDocument,
      ),
      bookmarkCount: Number(bookmarks.rows[0]?.count ?? 0),
    };
  } catch {
    return null;
  }
}

export async function getRequirementsForScholarships(ids: string[]) {
  if (ids.length === 0) return new Map<string, EligibilityRequirement[]>();
  const result = await query(
    `SELECT id, scholarship_id, requirement_type, description, operator, expected_value, is_required, sort_order
     FROM scholarship_eligibility WHERE scholarship_id = ANY($1::uuid[])
     ORDER BY scholarship_id, sort_order`,
    [ids],
  );
  const map = new Map<string, EligibilityRequirement[]>();
  for (const row of result.rows) {
    const requirement = mapRequirement(row);
    const list = map.get(requirement.scholarshipId) ?? [];
    list.push(requirement);
    map.set(requirement.scholarshipId, list);
  }
  return map;
}

export async function isBookmarked(userId: string, scholarshipId: string) {
  const result = await query(
    `SELECT 1 FROM bookmarks WHERE user_id = $1 AND scholarship_id = $2`,
    [userId, scholarshipId],
  );
  return result.rowCount !== null && result.rowCount > 0;
}

export async function getBookmarkedScholarships(userId: string) {
  const result = await query(
    `SELECT ${scholarshipSelect("s")}, b.created_at AS saved_at
     FROM bookmarks b
     JOIN scholarships s ON s.id = b.scholarship_id
     WHERE b.user_id = $1
     ORDER BY b.created_at DESC`,
    [userId],
  );
  return result.rows.map((row) => ({
    scholarship: mapScholarship(row),
    savedAt: (row.saved_at as Date)?.toISOString?.() ?? String(row.saved_at),
  }));
}

export async function getRelatedScholarships(
  scholarship: Scholarship,
  limit = 3,
): Promise<Scholarship[]> {
  const result = await query(
    `SELECT ${SCHOLARSHIP_SELECT} FROM scholarships
     WHERE status = 'active' AND id <> $1
       AND (application_deadline IS NULL OR application_deadline >= CURRENT_DATE)
       AND (
         study_destination = $2
         OR study_levels && $3::text[]
         OR fields_of_study && $4::text[]
       )
     ORDER BY (study_destination = $2) DESC,
              application_deadline ASC NULLS LAST
     LIMIT $5`,
    [scholarship.id, scholarship.studyDestination, scholarship.studyLevels, scholarship.fieldsOfStudy, limit],
  );
  return result.rows.map(mapScholarship);
}

export async function getPublicScholarships() {
  try {
    const result = await query(
      `SELECT ${SCHOLARSHIP_SELECT} FROM scholarships
       WHERE status = 'active' AND (application_deadline IS NULL OR application_deadline >= CURRENT_DATE)
       ORDER BY application_deadline ASC NULLS LAST, created_at DESC`,
    );
    return result.rows.map(mapScholarship);
  } catch {
    return [];
  }
}

export async function getFeaturedScholarships(limit = 6) {
  try {
    const result = await query(
      `SELECT ${SCHOLARSHIP_SELECT} FROM scholarships
       WHERE status = 'active' AND (application_deadline IS NULL OR application_deadline >= CURRENT_DATE)
       ORDER BY application_deadline ASC NULLS LAST, created_at DESC
       LIMIT $1`,
      [limit],
    );
    return result.rows.map(mapScholarship);
  } catch {
    return [];
  }
}

export async function getDeadlineSoon(limit = 4) {
  const result = await query(
    `SELECT ${SCHOLARSHIP_SELECT} FROM scholarships
     WHERE status = 'active' AND application_deadline >= CURRENT_DATE
       AND application_deadline <= CURRENT_DATE + INTERVAL '75 days'
     ORDER BY application_deadline ASC LIMIT $1`,
    [limit],
  );
  return result.rows.map(mapScholarship);
}

export async function getSearchHistory(userId: string, limit = 30) {
  const result = await query(
    `SELECT id, query, filters, result_count, created_at FROM search_history
     WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2`,
    [userId, limit],
  );
  return result.rows.map((row) => ({
    id: String(row.id),
    query: String(row.query),
    filters: row.filters as Record<string, string>,
    resultCount: Number(row.result_count ?? 0),
    createdAt: (row.created_at as Date)?.toISOString?.() ?? String(row.created_at),
  }));
}

export async function getSavedCount(userId: string) {
  const result = await query(`SELECT COUNT(*)::int AS count FROM bookmarks WHERE user_id = $1`, [userId]);
  return Number(result.rows[0]?.count ?? 0);
}

export async function getHistoryCount(userId: string) {
  const result = await query(`SELECT COUNT(*)::int AS count FROM search_history WHERE user_id = $1`, [
    userId,
  ]);
  return Number(result.rows[0]?.count ?? 0);
}

export async function getScholarshipOptions() {
  const [destinations, fields] = await Promise.all([
    query(
      `SELECT DISTINCT study_destination AS value FROM scholarships
       WHERE status = 'active' ORDER BY study_destination`,
    ),
    query(
      `SELECT DISTINCT unnest(fields_of_study) AS value FROM scholarships
       WHERE status = 'active' ORDER BY value`,
    ),
  ]);
  return {
    destinations: destinations.rows.map((row) => String(row.value)),
    fields: fields.rows.map((row) => String(row.value)),
  };
}

export async function getPublicStats() {
  try {
    const result = await query(
      `SELECT
         COUNT(*)::int AS scholarships,
         COUNT(DISTINCT study_destination)::int AS destinations,
         COUNT(DISTINCT provider)::int AS providers
       FROM scholarships
       WHERE status = 'active' AND (application_deadline IS NULL OR application_deadline >= CURRENT_DATE)`,
    );
    return {
      scholarships: Number(result.rows[0]?.scholarships ?? 0),
      destinations: Number(result.rows[0]?.destinations ?? 0),
      providers: Number(result.rows[0]?.providers ?? 0),
    };
  } catch {
    return { scholarships: 0, destinations: 0, providers: 0 };
  }
}

export async function getAdminStats() {
  const [totals, students, bookmarks, searches, recent] = await Promise.all([
    query(
      `SELECT
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE status = 'active')::int AS active,
        COUNT(*) FILTER (WHERE status = 'inactive')::int AS inactive,
        COUNT(*) FILTER (WHERE status = 'expired' OR application_deadline < CURRENT_DATE)::int AS expired
       FROM scholarships`,
    ),
    query(`SELECT COUNT(*)::int AS count FROM users WHERE role = 'student'`),
    query(`SELECT COUNT(*)::int AS count FROM bookmarks`),
    query(`SELECT COUNT(*)::int AS count FROM search_history`),
    query(
      `SELECT ${SCHOLARSHIP_SELECT} FROM scholarships
       WHERE status = 'active' AND application_deadline >= CURRENT_DATE
       ORDER BY application_deadline ASC LIMIT 5`,
    ),
  ]);
  return {
    total: Number(totals.rows[0]?.total ?? 0),
    active: Number(totals.rows[0]?.active ?? 0),
    inactive: Number(totals.rows[0]?.inactive ?? 0),
    expired: Number(totals.rows[0]?.expired ?? 0),
    students: Number(students.rows[0]?.count ?? 0),
    bookmarks: Number(bookmarks.rows[0]?.count ?? 0),
    searches: Number(searches.rows[0]?.count ?? 0),
    upcoming: recent.rows.map(mapScholarship),
  };
}

export async function getAdminScholarships(search = "") {
  const result = await query(
    `SELECT ${scholarshipSelect("s")},
            (SELECT COUNT(*)::int FROM bookmarks b WHERE b.scholarship_id = s.id) AS bookmark_count,
            (SELECT COUNT(*)::int FROM scholarship_eligibility e WHERE e.scholarship_id = s.id) AS requirement_count
     FROM scholarships s
     WHERE ($1 = '' OR s.title ILIKE '%' || $1 || '%' OR s.provider ILIKE '%' || $1 || '%'
            OR s.study_destination ILIKE '%' || $1 || '%')
     ORDER BY s.updated_at DESC`,
    [search],
  );
  return result.rows.map((row) => ({
    ...mapScholarship(row),
    bookmarkCount: Number(row.bookmark_count ?? 0),
    requirementCount: Number(row.requirement_count ?? 0),
  }));
}

export async function getAdminStudents(search = "") {
  const result = await query(
    `SELECT u.id, u.full_name, u.email, u.created_at,
            p.university, p.field_of_study, p.academic_level, p.nationality,
            p.country_of_residence, p.updated_at,
            (SELECT COUNT(*)::int FROM bookmarks b WHERE b.user_id = u.id) AS bookmark_count,
            (SELECT COUNT(*)::int FROM search_history h WHERE h.user_id = u.id) AS search_count
     FROM users u
     LEFT JOIN student_profiles p ON p.user_id = u.id
     WHERE u.role = 'student'
       AND ($1 = '' OR u.full_name ILIKE '%' || $1 || '%' OR u.email ILIKE '%' || $1 || '%')
     ORDER BY u.created_at DESC
     LIMIT 200`,
    [search],
  );
  return result.rows.map((row) => ({
    id: String(row.id),
    fullName: String(row.full_name),
    email: String(row.email),
    createdAt: (row.created_at as Date)?.toISOString?.() ?? String(row.created_at),
    university: (row.university as string) ?? null,
    fieldOfStudy: (row.field_of_study as string) ?? null,
    academicLevel: (row.academic_level as string) ?? null,
    nationality: (row.nationality as string) ?? null,
    countryOfResidence: (row.country_of_residence as string) ?? null,
    profileUpdatedAt: (row.updated_at as Date)?.toISOString?.() ?? null,
    bookmarkCount: Number(row.bookmark_count ?? 0),
    searchCount: Number(row.search_count ?? 0),
  }));
}

export async function getStudentNotifications(userId: string) {
  const result = await query(
    `SELECT s.id, s.title, to_char(s.application_deadline, 'YYYY-MM-DD') AS application_deadline,
            (s.application_deadline - CURRENT_DATE) AS days_left
     FROM bookmarks b JOIN scholarships s ON s.id = b.scholarship_id
     WHERE b.user_id = $1 AND s.status = 'active'
       AND s.application_deadline BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '30 days'
     ORDER BY s.application_deadline ASC LIMIT 3`,
    [userId],
  );
  return result.rows.map((row) => ({
    id: String(row.id),
    title: String(row.title),
    applicationDeadline: String(row.application_deadline),
    daysLeft: Number(row.days_left),
  }));
}
