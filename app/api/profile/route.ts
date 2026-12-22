import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { profileSchema } from "@/lib/validation";
import { firstIssue, jsonError, readJson } from "@/lib/api";
import { getProfile } from "@/lib/scholarships";
import { validateCsrfRequest } from "@/lib/csrf";

export async function GET() {
  const session = await getSession();
  if (!session) return jsonError("Please sign in to continue.", 401);
  if (session.role !== "student") return jsonError("Student access only.", 403);
  const profile = await getProfile(session.userId);
  return NextResponse.json({ profile });
}

export async function PUT(request: Request) {
  if (!(await validateCsrfRequest(request))) return jsonError("Invalid CSRF token.", 403);
  const session = await getSession();
  if (!session) return jsonError("Please sign in to continue.", 401);
  if (session.role !== "student") return jsonError("Student access only.", 403);

  const body = await readJson(request);
  const parsed = profileSchema.safeParse(body);
  if (!parsed.success) return jsonError(firstIssue(parsed.error));
  const data = parsed.data;

  const gpaScale = data.gpaScale ?? 4;
  if (data.gpa !== null && data.gpa !== undefined && data.gpa > gpaScale) {
    return jsonError("Your GPA cannot be higher than the GPA scale.");
  }

  try {
    const result = await query(
      `INSERT INTO student_profiles (
         user_id, university, department, field_of_study, academic_level, gpa, gpa_scale,
         nationality, country_of_residence, preferred_destinations, scholarship_interests,
         english_test, english_score, date_of_birth, gender, phone, bio,
         graduation_year, consent_notifications
       ) VALUES (
         $1, nullif($2,''), nullif($3,''), nullif($4,''), nullif($5,''), $6, $7,
         nullif($8,''), nullif($9,''), $10::text[], $11::text[],
         nullif($12,''), $13, nullif($14,'')::date, nullif($15,''), nullif($16,''), nullif($17,''),
         $18, $19
       )
       ON CONFLICT (user_id) DO UPDATE SET
         university = EXCLUDED.university,
         department = EXCLUDED.department,
         field_of_study = EXCLUDED.field_of_study,
         academic_level = EXCLUDED.academic_level,
         gpa = EXCLUDED.gpa,
         gpa_scale = EXCLUDED.gpa_scale,
         nationality = EXCLUDED.nationality,
         country_of_residence = EXCLUDED.country_of_residence,
         preferred_destinations = EXCLUDED.preferred_destinations,
         scholarship_interests = EXCLUDED.scholarship_interests,
         english_test = EXCLUDED.english_test,
         english_score = EXCLUDED.english_score,
         date_of_birth = EXCLUDED.date_of_birth,
         gender = EXCLUDED.gender,
         phone = EXCLUDED.phone,
         bio = EXCLUDED.bio,
         graduation_year = EXCLUDED.graduation_year,
         consent_notifications = EXCLUDED.consent_notifications,
         updated_at = now()
       RETURNING user_id`,
      [
        session.userId,
        data.university ?? "",
        data.department ?? "",
        data.fieldOfStudy ?? "",
        data.academicLevel ?? "",
        data.gpa ?? null,
        gpaScale,
        data.nationality ?? "",
        data.countryOfResidence ?? "",
        data.preferredDestinations ?? [],
        data.scholarshipInterests ?? [],
        data.englishTest ?? "",
        data.englishScore ?? null,
        data.dateOfBirth ?? "",
        data.gender ?? "",
        data.phone ?? "",
        data.bio ?? "",
        data.graduationYear ?? null,
        data.consentNotifications ?? true,
      ],
    );

    if (data.fullName) {
      await query(`UPDATE users SET full_name = $1, updated_at = now() WHERE id = $2`, [
        data.fullName,
        session.userId,
      ]);
    }
    const profile = await getProfile(session.userId);
    return NextResponse.json({ profile, ok: true });
  } catch (error) {
    console.error("profile update failed", error);
    return jsonError("Could not save your profile. Please try again.", 500);
  }
}
