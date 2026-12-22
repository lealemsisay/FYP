import test from "node:test";
import assert from "node:assert/strict";
import { profileSchema, scholarshipSchema } from "../lib/validation";
import { evaluateEligibility } from "../lib/eligibility";
import { isUuid } from "../lib/uuid";
import { isValidIsoDate, isValidOptionalIsoDate } from "../lib/date-validation";
import { isUniqueViolation } from "../lib/postgres";
import { createStudentAccount, type RegistrationClient } from "../lib/registration";
import type { EligibilityRequirement, StudentProfile } from "../lib/types";

function requirement(overrides: Partial<EligibilityRequirement> = {}): EligibilityRequirement {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    scholarshipId: "22222222-2222-4222-8222-222222222222",
    requirementType: "minimum_gpa",
    description: "Minimum GPA",
    operator: "min",
    expectedValue: "3.0",
    isRequired: true,
    sortOrder: 0,
    ...overrides,
  };
}

const profile: StudentProfile = {
  id: "p",
  userId: "u",
  university: "Dilla University",
  department: "Computer Science",
  fieldOfStudy: "Computer Science",
  academicLevel: "Masters",
  gpa: 3.5,
  gpaScale: 4,
  nationality: "Ethiopia",
  countryOfResidence: "Ethiopia",
  preferredDestinations: ["Germany"],
  scholarshipInterests: ["AI"],
  englishTest: "IELTS",
  englishScore: 7,
  dateOfBirth: "2001-01-01",
  gender: "Female",
  phone: null,
  bio: null,
  graduationYear: 2026,
  consentNotifications: true,
  updatedAt: new Date().toISOString(),
};

const scholarshipBase = {
  title: "Valid scholarship title",
  summary: "A sufficiently long valid summary.",
  description: "A sufficiently long scholarship description for validation.",
  provider: "Provider",
  studyDestination: "Germany",
  studyLevels: ["Masters"],
  fieldsOfStudy: ["Computer Science"],
  officialUrl: "https://example.com",
};

test("GPA: valid values, non-4 scales, and GPA <= scale", () => {
  assert.equal(profileSchema.safeParse({ gpa: 3.5, gpaScale: 4 }).success, true);
  assert.equal(profileSchema.safeParse({ gpa: 4.5, gpaScale: 5 }).success, true);
  assert.equal(profileSchema.safeParse({ gpa: 0, gpaScale: 1 }).success, true);
  assert.equal(profileSchema.safeParse({ gpa: null, gpaScale: 4 }).success, true);
});

test("GPA: rejects negative, >scale, non-finite, zero scale, invalid scale", () => {
  for (const input of [
    { gpa: -0.1, gpaScale: 4 },
    { gpa: 4.1, gpaScale: 4 },
    { gpa: 5, gpaScale: 4 },
    { gpa: NaN, gpaScale: 4 },
    { gpa: Infinity, gpaScale: 4 },
    { gpa: 3, gpaScale: 0 },
    { gpa: 3, gpaScale: -1 },
    { gpa: 3, gpaScale: NaN },
    { gpa: "3", gpaScale: 4 },
    { gpaScale: 0 },
  ]) {
    assert.equal(profileSchema.safeParse(input).success, false, JSON.stringify(input));
  }
});

test("dates: valid ISO dates, reject invalid calendar dates", () => {
  assert.equal(isValidIsoDate("2026-02-28"), true);
  assert.equal(isValidIsoDate("2024-02-29"), true);
  assert.equal(isValidIsoDate("2025-02-29"), false);
  assert.equal(isValidIsoDate("2026-13-01"), false);
  assert.equal(isValidIsoDate("2026-02-30"), false);
  assert.equal(isValidIsoDate("02/28/2026"), false);
  assert.equal(isValidOptionalIsoDate(""), true);
  assert.equal(profileSchema.safeParse({ dateOfBirth: "2026-02-29" }).success, false);
  assert.equal(scholarshipSchema.safeParse({ ...scholarshipBase, applicationDeadline: "2026-99-99" }).success, false);
  assert.equal(scholarshipSchema.safeParse({ ...scholarshipBase, lastVerifiedAt: "not-a-date" }).success, false);
  assert.equal(scholarshipSchema.safeParse({ ...scholarshipBase, applicationDeadline: "2027-01-01", lastVerifiedAt: "2026-01-01" }).success, true);
});

test("UUIDs: valid v4 + reject malformed UUIDs", () => {
  assert.equal(isUuid("11111111-1111-4111-8111-111111111111"), true);
  assert.equal(isUuid("11111111-1111-1111-8111-111111111111"), true); // PostgreSQL accepts UUID version field values
  assert.equal(isUuid("11111111-1111-4111-7111-111111111111"), true); // PostgreSQL accepts variant field values
  for (const value of ["", "not-a-uuid", "11111111-1111-1111-111111111111", "11111111-1111-4111-8111-11111111111", null, undefined, 123]) {
    assert.equal(isUuid(value), false);
  }
});

test("numeric scholarship fields reject NaN/Infinity/non-number", () => {
  assert.equal(scholarshipSchema.safeParse(scholarshipBase).success, true);
  // scholarship schema has no numeric GPA; profile does. ensure profile rejects nonfinite.
  assert.equal(profileSchema.safeParse({ gpa: NaN }).success, false);
  assert.equal(profileSchema.safeParse({ gpa: Infinity }).success, false);
  assert.equal(profileSchema.safeParse({ englishScore: NaN }).success, false);
  assert.equal(profileSchema.safeParse({ englishScore: Infinity }).success, false);
  assert.equal(profileSchema.safeParse({ englishScore: -1 }).success, false);
});

test("duplicate email / unique violations map PostgreSQL 23505", () => {
  assert.equal(isUniqueViolation({ code: "23505" }), true);
  assert.equal(isUniqueViolation({ code: "23503" }), false);
  assert.equal(isUniqueViolation({}), false);
  assert.equal(isUniqueViolation(null), false);
});

test("registration transaction rolls back user + profile + callback on failure", async () => {
  const statements: string[] = [];
  const client: RegistrationClient = {
    async query<T = unknown>(text: string) {
      statements.push(text);
      if (text.includes("INSERT INTO users")) {
        return { rows: [{ id: "u", full_name: "User", email: "u@gmail.com", role: "student" } as T], rowCount: 1 };
      }
      return { rows: [], rowCount: 0 };
    },
  };
  await assert.rejects(() =>
    createStudentAccount(client, { fullName: "User", email: "u@gmail.com", passwordHash: "hash" }, async () => { throw new Error("session failed"); }),
  );
  assert.ok(statements.includes("BEGIN"));
  assert.ok(statements.includes("ROLLBACK"));
  assert.ok(!statements.includes("COMMIT"));
});

test("duplicate registration rolls back", async () => {
  const statements: string[] = [];
  const client: RegistrationClient = {
    async query<T = unknown>(text: string) {
      statements.push(text);
      return { rows: [] as T[], rowCount: 1 }; // duplicate SELECT rowCount=1
    },
  };
  await assert.rejects(() => createStudentAccount(client, { fullName: "User", email: "u@gmail.com", passwordHash: "hash" }));
  assert.ok(statements.includes("ROLLBACK"));
  assert.ok(!statements.includes("COMMIT"));
});

test("eligibility requirement types supported", () => {
  const types = [
    "study_level",
    "field_of_study",
    "nationality",
    "country_of_residence",
    "minimum_gpa",
    "english_proficiency",
    "gender",
    "maximum_age",
    "graduation_year",
    "university",
    "other",
  ] as const;
  for (const type of types) {
    const result = evaluateEligibility(profile, [requirement({ requirementType: type, operator: "equals", expectedValue: "x" })]);
    assert.equal(result.checks.length, 1, type);
    assert.ok(["satisfied", "not_satisfied", "unknown"].includes(result.checks[0].status), type);
  }
  // invalid requirement type rejected by API validation
  assert.equal(scholarshipSchema.safeParse({ ...scholarshipBase, requirements: [{ requirementType: "nonsense", description: "x" }] }).success, false);
});

test("eligibility operators: = ==> min max in any contains", () => {
  // minimum_gpa: =
  assert.equal(evaluateEligibility(profile, [requirement({ operator: "=", expectedValue: "3.5" })]).checks[0].status, "satisfied");
  assert.equal(evaluateEligibility(profile, [requirement({ operator: "=", expectedValue: "3.6" })]).checks[0].status, "not_satisfied");
  assert.equal(evaluateEligibility(profile, [requirement({ operator: "equals", expectedValue: "3.5" })]).checks[0].status, "satisfied");
  // >=
  assert.equal(evaluateEligibility(profile, [requirement({ operator: ">=", expectedValue: "3.0" })]).checks[0].status, "satisfied");
  assert.equal(evaluateEligibility(profile, [requirement({ operator: ">=", expectedValue: "3.6" })]).checks[0].status, "not_satisfied");
  // min alias
  assert.equal(evaluateEligibility(profile, [requirement({ operator: "min", expectedValue: "3.0" })]).checks[0].status, "satisfied");
  // <=
  assert.equal(evaluateEligibility(profile, [requirement({ operator: "<=", expectedValue: "3.5" })]).checks[0].status, "satisfied");
  assert.equal(evaluateEligibility(profile, [requirement({ operator: "<=", expectedValue: "3.4" })]).checks[0].status, "not_satisfied");
  // max alias
  assert.equal(evaluateEligibility(profile, [requirement({ operator: "max", expectedValue: "3.5" })]).checks[0].status, "satisfied");
  // < >
  assert.equal(evaluateEligibility(profile, [requirement({ operator: "<", expectedValue: "3.6" })]).checks[0].status, "satisfied");
  assert.equal(evaluateEligibility(profile, [requirement({ operator: ">", expectedValue: "3.4" })]).checks[0].status, "satisfied");
});

test("operators on study_level/field/nationality/university/gender", () => {
  const cases: Array<[string, Partial<EligibilityRequirement>]> = [
    ["study_level", { requirementType: "study_level", operator: "=", expectedValue: "Masters" }],
    ["study_level", { requirementType: "study_level", operator: "in", expectedValue: "Undergraduate, Masters" }],
    ["field_of_study", { requirementType: "field_of_study", operator: "contains", expectedValue: "Computer" }],
    ["field_of_study", { requirementType: "field_of_study", operator: "=", expectedValue: "Computer Science" }],
    ["nationality", { requirementType: "nationality", operator: "=", expectedValue: "Ethiopia" }],
    ["nationality", { requirementType: "nationality", operator: "in", expectedValue: "Ethiopia, Kenya" }],
    ["country_of_residence", { requirementType: "country_of_residence", operator: "=", expectedValue: "Ethiopia" }],
    ["university", { requirementType: "university", operator: "=", expectedValue: "Dilla University" }],
    ["gender", { requirementType: "gender", operator: "=", expectedValue: "Female" }],
    ["field_of_study", { requirementType: "field_of_study", operator: "any", expectedValue: "" }],
  ];
  for (const [name, partial] of cases) {
    assert.equal(evaluateEligibility(profile, [requirement(partial)]).checks[0].status, "satisfied", name);
  }
  assert.equal(evaluateEligibility(profile, [requirement({ requirementType: "nationality", operator: "=", expectedValue: "Kenya" })]).checks[0].status, "not_satisfied");
  assert.equal(scholarshipSchema.safeParse({ ...scholarshipBase, requirements: [{ requirementType: "nationality", description: "x", operator: "bogus" }] }).success, false);
});

test("english_proficiency operator honored; maximum_age operator honored", () => {
  const english = requirement({ requirementType: "english_proficiency", operator: ">=", expectedValue: "IELTS 6.5" });
  assert.equal(evaluateEligibility(profile, [english]).checks[0].status, "satisfied");
  assert.equal(evaluateEligibility(profile, [requirement({ requirementType: "english_proficiency", operator: ">=", expectedValue: "IELTS 7.5" })]).checks[0].status, "not_satisfied");
  assert.equal(evaluateEligibility(profile, [requirement({ requirementType: "maximum_age", operator: "<=", expectedValue: "100" })]).checks[0].status, "satisfied");
  assert.equal(evaluateEligibility(profile, [requirement({ requirementType: "maximum_age", operator: "max", expectedValue: "10" })]).checks[0].status, "not_satisfied");
});
