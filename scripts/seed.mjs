import bcrypt from "bcryptjs";
import pg from "pg";
import { scholarships, demoProfiles } from "../db/seed-data.mjs";
import { slugify } from "../scripts/slug.mjs";

const connectionString =
  process.env.DATABASE_URL ?? "postgresql://postgres@localhost:5432/edlegna";
const client = new pg.Client({ connectionString });

const DEFAULT_BENEFITS = {
  "Fully funded": ["Full tuition", "Monthly living stipend", "Travel allowance", "Health insurance"],
  "Tuition + stipend": ["Tuition waiver", "Monthly stipend", "Research allowance"],
  "Tuition waiver": ["Full tuition waiver", "Academic support"],
  "Partial funding": ["Partial tuition award", "Scholar network"],
};

async function insertUser(user, role) {
  const passwordHash = await bcrypt.hash(user.password, 10);
  const inserted = await client.query(
    `INSERT INTO users (full_name, email, password_hash, role)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (email) DO NOTHING
     RETURNING id`,
    [user.fullName, user.email, passwordHash, role],
  );
  if (inserted.rows[0]) return String(inserted.rows[0].id);
  const existing = await client.query(`SELECT id FROM users WHERE lower(email) = $1`, [user.email]);
  return String(existing.rows[0].id);
}

function buildDescription(item) {
  const levelText = item.levels.join(" / ");
  const fieldText =
    item.fields.length && item.fields[0] !== "Any field"
      ? ` in ${item.fields.join(", ")}`
      : " across all fields of study";
  const nationalityText =
    item.nationalities && !item.nationalities.includes("International")
      ? ` It is open to applicants from ${item.nationalities.join(", ")}.`
      : " It is open to international applicants.";
  return `${item.summary} ${item.focus} Offered by ${item.provider}, this opportunity supports ${levelText} study${fieldText} in ${item.destination}.${nationalityText} Funding type: ${item.funding}.`;
}

function buildRequirements(item) {
  const requirements = [
    {
      type: "study_level",
      description: `Applicants must be applying for ${item.levels.join(" or ")} study.`,
      expected: item.levels.join(", "),
      operator: "in",
    },
  ];
  if (item.fields.length && item.fields[0] !== "Any field") {
    requirements.push({
      type: "field_of_study",
      description: `The programme is intended for ${item.fields.join(", ")}.`,
      expected: item.fields.join(", "),
      operator: "in",
    });
  } else {
    requirements.push({
      type: "field_of_study",
      description: "Open to applicants from all fields of study.",
      expected: "Any field",
      operator: "any",
    });
  }
  const nationalities = item.nationalities?.length ? item.nationalities : ["International"];
  requirements.push({
    type: "nationality",
    description: nationalities.includes("International")
      ? "Open to international applicants."
      : `Applicants must be nationals of ${nationalities.join(", ")}.`,
    expected: nationalities.join(", "),
    operator: "in",
  });
  if (item.gpa) {
    requirements.push({
      type: "minimum_gpa",
      description: `A minimum GPA of ${item.gpa.toFixed(2)} on a 4.00 scale is expected.`,
      expected: String(item.gpa),
      operator: "min",
    });
  }
  if (item.english) {
    requirements.push({
      type: "english_proficiency",
      description: `English proficiency of at least ${item.english} is required.`,
      expected: item.english,
      operator: "min",
    });
  }
  if (item.gender) {
    requirements.push({
      type: "gender",
      description: `This opportunity is open to ${item.gender.toLowerCase()} applicants.`,
      expected: item.gender,
      operator: "equals",
    });
  }
  return requirements;
}

try {
  await client.connect();
  await client.query("BEGIN");

  const adminId = await insertUser(demoProfiles.admin, "admin");
  const studentId = await insertUser(demoProfiles.student, "student");
  const student = demoProfiles.student;
  await client.query(
    `INSERT INTO student_profiles (
       user_id, university, department, field_of_study, academic_level, gpa, gpa_scale,
       nationality, country_of_residence, preferred_destinations, scholarship_interests,
       english_test, english_score, date_of_birth, gender, phone, bio
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::text[],$11::text[],$12,$13,$14,$15,$16,$17)
     ON CONFLICT (user_id) DO NOTHING`,
    [
      studentId,
      student.university,
      student.department,
      student.fieldOfStudy,
      student.academicLevel,
      student.gpa,
      student.gpaScale,
      student.nationality,
      student.countryOfResidence,
      student.preferredDestinations,
      student.scholarshipInterests,
      student.englishTest,
      student.englishScore,
      student.dateOfBirth,
      student.gender,
      student.phone,
      student.bio,
    ],
  );

  const usedSlugs = new Set();
  let index = 0;
  for (const item of scholarships) {
    index += 1;
    let slug = slugify(item.title) || `scholarship-${index}`;
    if (usedSlugs.has(slug)) slug = `${slug}-${index}`;
    usedSlugs.add(slug);

    const description = buildDescription(item);
    const inserted = await client.query(
      `INSERT INTO scholarships (
         title, slug, summary, description, provider, provider_url, study_destination,
         study_levels, fields_of_study, funding_type, benefits_summary, application_deadline,
         official_url, source_url, last_verified_at, status, created_by
       ) VALUES (
         $1,$2,$3,$4,$5,$6,$7,$8::text[],$9::text[],$10,$11,nullif($12,'')::date,
         $13,$14,nullif($15,'')::date,'active',$16
         ) ON CONFLICT (slug) DO NOTHING
         RETURNING id`,
      [
        item.title,
        slug,
        item.summary,
        description,
        item.provider,
        item.providerUrl ?? "",
        item.destination,
        item.levels,
        item.fields,
        item.funding,
        item.benefits?.join(" • ") ??
          (DEFAULT_BENEFITS[item.funding] ?? DEFAULT_BENEFITS["Partial funding"]).join(" • "),
        item.deadline ?? "",
        item.url,
        item.source ?? item.url,
        item.lastVerified ?? "2026-11-20",
        adminId,
      ],
    );
    if (!inserted.rows[0]) continue;
    const scholarshipId = inserted.rows[0].id;

    const benefits =
      item.benefits ??
      DEFAULT_BENEFITS[item.funding] ??
      DEFAULT_BENEFITS["Partial funding"];
    for (const [benefitIndex, benefit] of benefits.entries()) {
      await client.query(
        `INSERT INTO scholarship_benefits (scholarship_id, title, sort_order) VALUES ($1,$2,$3)`,
        [scholarshipId, benefit, benefitIndex],
      );
    }

    const requirements = buildRequirements(item);
    for (const [reqIndex, requirement] of requirements.entries()) {
      await client.query(
        `INSERT INTO scholarship_eligibility
          (scholarship_id, requirement_type, description, operator, expected_value, is_required, sort_order)
         VALUES ($1,$2,$3,$4,$5,true,$6)`,
        [
          scholarshipId,
          requirement.type,
          requirement.description,
          requirement.operator,
          requirement.expected,
          reqIndex,
        ],
      );
    }

    await client.query(
      `INSERT INTO scholarship_documents (scholarship_id, title, url, document_type, sort_order)
       VALUES ($1, $2, $3, 'Official page', 0)`,
      [scholarshipId, `${item.provider} — official application page`, item.url],
    );
  }

  await client.query("COMMIT");
  console.log(`Seeded ${scholarships.length} scholarships.`);
  console.log("Admin:   admin@edlegna.com / Admin@12345");
  console.log("Student: demo@edlegna.com / Student@12345");
} catch (error) {
  await client.query("ROLLBACK");
  console.error("Seeding failed:", error);
  process.exitCode = 1;
} finally {
  await client.end();
}
