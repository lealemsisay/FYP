import type {
  EligibilityCheck,
  EligibilityRequirement,
  EligibilityStatus,
  EligibilitySummary,
  StudentProfile,
} from "@/lib/types";
import { clamp } from "@/lib/utils";

const LEVEL_ALIASES: Record<string, string> = {
  bachelor: "undergraduate",
  bachelors: "undergraduate",
  "bachelor's": "undergraduate",
  undergraduate: "undergraduate",
  master: "masters",
  masters: "masters",
  "master's": "masters",
  postgraduate: "masters",
  phd: "phd",
  doctorate: "phd",
  doctoral: "phd",
  diploma: "diploma",
  postdoctoral: "postdoctoral",
};

function normalize(value: string | null | undefined) {
  return (value ?? "").trim().toLowerCase();
}

function splitValues(value: string | null | undefined) {
  if (!value) return [];
  return value
    .split(/[,;|]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function levelMatches(profileLevel: string, expected: string[], operator = "in") {
  const normalisedProfile = LEVEL_ALIASES[normalize(profileLevel)] ?? normalize(profileLevel);
  const op = normalizeOperator(operator, "in");
  if (op === "any") return true;
  return expected.some((item) => {
    const candidate = LEVEL_ALIASES[normalize(item)] ?? normalize(item);
    return op === "in" ? candidate === normalisedProfile : textMatchesAny(normalisedProfile, [candidate], op);
  });
}

function normalizeOperator(operator: string | null | undefined, fallback = "equals") {
  return (operator ?? fallback).trim().toLowerCase();
}

function textMatchesAny(actual: string, expected: string[], operator = "in") {
  const value = normalize(actual);
  const op = normalizeOperator(operator, "in");
  if (op === "any") return true;
  if (expected.length === 0) return op === "any" || op === "in";
  return expected.some((item) => {
    const candidate = normalize(item);
    if (op === "contains") return value.includes(candidate) || candidate.includes(value);
    if (op === "equals" || op === "=") return value === candidate;
    // in is intentionally broad, preserving existing Edlegna eligibility data.
    return value === candidate || value.includes(candidate) || candidate.includes(value);
  });
}

function checkBase(requirement: EligibilityRequirement): Omit<EligibilityCheck, "status" | "actual" | "explanation"> {
  return {
    requirementId: requirement.id,
    requirementType: requirement.requirementType,
    description: requirement.description,
    required: requirement.isRequired,
    expected: requirement.expectedValue,
  };
}

function unknown(
  requirement: EligibilityRequirement,
  actual: string | null,
  explanation: string,
): EligibilityCheck {
  return { ...checkBase(requirement), status: "unknown", actual, explanation };
}

function checkAcademicLevel(
  requirement: EligibilityRequirement,
  profile: StudentProfile,
): EligibilityCheck {
  if (!profile.academicLevel) {
    return unknown(requirement, null, "Add your academic level to your profile to check this requirement.");
  }
  const expected = splitValues(requirement.expectedValue);
  const status = levelMatches(profile.academicLevel, expected, requirement.operator) ? "satisfied" : "not_satisfied";
  return {
    ...checkBase(requirement),
    status,
    actual: profile.academicLevel,
    explanation:
      status === "satisfied"
        ? `Your level (${profile.academicLevel}) is accepted by this scholarship.`
        : `This scholarship is for ${expected.join(", ")} study.`,
  };
}

function checkField(
  requirement: EligibilityRequirement,
  profile: StudentProfile,
): EligibilityCheck {
  const field = profile.fieldOfStudy || profile.department;
  if (!field) {
    return unknown(requirement, null, "Add your field of study to your profile to check this requirement.");
  }
  const expected = splitValues(requirement.expectedValue);
  if (normalizeOperator(requirement.operator, "in") === "any" || expected.length === 0 || expected.some((item) => /any|all fields|open/i.test(item))) {
    return {
      ...checkBase(requirement),
      status: "satisfied",
      actual: field,
      explanation: "This scholarship is open to all fields of study.",
    };
  }
  const status = textMatchesAny(field, expected, requirement.operator) ? "satisfied" : "not_satisfied";
  return {
    ...checkBase(requirement),
    status,
    actual: field,
    explanation:
      status === "satisfied"
        ? `Your field (${field}) is listed as eligible.`
        : `The scholarship targets ${expected.join(", ")}.`,
  };
}

function checkNationality(
  requirement: EligibilityRequirement,
  profile: StudentProfile,
): EligibilityCheck {
  if (!profile.nationality) {
    return unknown(requirement, null, "Add your nationality to your profile to check this requirement.");
  }
  const expected = splitValues(requirement.expectedValue);
  if (expected.length === 0 || expected.some((item) => /international|all countr/i.test(item))) {
    return {
      ...checkBase(requirement),
      status: "satisfied",
      actual: profile.nationality,
      explanation: "This scholarship is open to international applicants.",
    };
  }
  const status = textMatchesAny(profile.nationality, expected, requirement.operator) ? "satisfied" : "not_satisfied";
  return {
    ...checkBase(requirement),
    status,
    actual: profile.nationality,
    explanation:
      status === "satisfied"
        ? `Applicants from ${profile.nationality} are eligible.`
        : `Eligible nationalities are ${expected.join(", ")}.`,
  };
}

function checkResidence(
  requirement: EligibilityRequirement,
  profile: StudentProfile,
): EligibilityCheck {
  if (!profile.countryOfResidence) {
    return unknown(requirement, null, "Add your country of residence to check this requirement.");
  }
  const expected = splitValues(requirement.expectedValue);
  if (expected.length === 0 || expected.some((item) => /any|all countr/i.test(item))) {
    return {
      ...checkBase(requirement),
      status: "satisfied",
      actual: profile.countryOfResidence,
      explanation: "There is no residence restriction for this scholarship.",
    };
  }
  const status = textMatchesAny(profile.countryOfResidence, expected, requirement.operator) ? "satisfied" : "not_satisfied";
  return {
    ...checkBase(requirement),
    status,
    actual: profile.countryOfResidence,
    explanation:
      status === "satisfied"
        ? `Residents of ${profile.countryOfResidence} are eligible.`
        : `Residency is limited to ${expected.join(", ")}.`,
  };
}

function checkGpa(requirement: EligibilityRequirement, profile: StudentProfile): EligibilityCheck {
  if (profile.gpa === null || profile.gpa === undefined) {
    return unknown(requirement, null, "Add your GPA to your profile to check this requirement.");
  }
  const expected = Number.parseFloat(requirement.expectedValue ?? "");
  if (Number.isNaN(expected)) {
    return unknown(requirement, `${profile.gpa}`, "The minimum GPA for this scholarship is not published.");
  }
  const scale = profile.gpaScale > 0 ? profile.gpaScale : 4;
  const normalised = (profile.gpa / scale) * 4;
  const actual = `${profile.gpa.toFixed(2)} / ${scale} (${normalised.toFixed(2)} / 4.00)`;
  const operator = normalizeOperator(requirement.operator, "min");
  const epsilon = 0.0001;
  let status: "satisfied" | "not_satisfied";
  switch (operator) {
    case "=":
    case "equals":
      status = Math.abs(normalised - expected) <= epsilon ? "satisfied" : "not_satisfied";
      break;
    case "<=":
    case "max":
      status = normalised <= expected + epsilon ? "satisfied" : "not_satisfied";
      break;
    case "<":
      status = normalised < expected - epsilon ? "satisfied" : "not_satisfied";
      break;
    case ">":
      status = normalised > expected + epsilon ? "satisfied" : "not_satisfied";
      break;
    case ">=":
    case "min":
    default:
      status = normalised + epsilon >= expected ? "satisfied" : "not_satisfied";
  }
  const requirementText = operator === "=" || operator === "equals"
    ? `GPA equal to ${expected.toFixed(2)} / 4.00`
    : operator === "<=" || operator === "max"
      ? `GPA at most ${expected.toFixed(2)} / 4.00`
      : operator === "<"
        ? `GPA below ${expected.toFixed(2)} / 4.00`
        : operator === ">"
          ? `GPA above ${expected.toFixed(2)} / 4.00`
          : `a minimum GPA of ${expected.toFixed(2)} / 4.00`;
  return {
    ...checkBase(requirement),
    status,
    actual,
    explanation: status === "satisfied" ? `Your GPA meets ${requirementText}.` : `This scholarship requires ${requirementText}.`,
  };
}

function numericMatches(actual: number, expected: number, operator: string | null | undefined, fallback = "min", epsilon = 0.0001) {
  const op = normalizeOperator(operator, fallback);
  switch (op) {
    case "=":
    case "equals":
      return Math.abs(actual - expected) <= epsilon;
    case "<=":
    case "max":
      return actual <= expected + epsilon;
    case "<":
      return actual < expected - epsilon;
    case ">":
      return actual > expected + epsilon;
    case ">=":
    case "min":
    default:
      return actual + epsilon >= expected;
  }
}

function checkEnglish(
  requirement: EligibilityRequirement,
  profile: StudentProfile,
): EligibilityCheck {
  if (!profile.englishTest || profile.englishScore === null || profile.englishScore === undefined) {
    return unknown(
      requirement,
      null,
      "Add your English test and score to your profile to check this requirement.",
    );
  }
  const expected = requirement.expectedValue ?? "";
  const match = expected.match(/(IELTS|TOEFL|Duolingo|PTE)\s*([0-9.]+)/i);
  if (!match) {
    const minimum = Number.parseFloat(expected);
    if (Number.isNaN(minimum)) {
      return unknown(requirement, `${profile.englishTest} ${profile.englishScore}`, "The required English score is not published.");
    }
    const status = numericMatches(profile.englishScore, minimum, requirement.operator) ? "satisfied" : "not_satisfied";
    return {
      ...checkBase(requirement),
      status,
      actual: `${profile.englishTest} ${profile.englishScore}`,
      explanation:
        status === "satisfied"
          ? `Your score meets the minimum of ${minimum}.`
          : `The minimum English score is ${minimum}.`,
    };
  }
  const requiredTest = match[1].toUpperCase();
  const requiredScore = Number.parseFloat(match[2]);
  if (normalize(profile.englishTest) !== normalize(requiredTest)) {
    return unknown(
      requirement,
      `${profile.englishTest} ${profile.englishScore}`,
      `This scholarship asks for ${requiredTest} ${requiredScore}. Add that test to your profile or confirm equivalence with the provider.`,
    );
  }
  const status = numericMatches(profile.englishScore, requiredScore, requirement.operator) ? "satisfied" : "not_satisfied";
  return {
    ...checkBase(requirement),
    status,
    actual: `${profile.englishTest} ${profile.englishScore}`,
    explanation:
      status === "satisfied"
        ? `Your ${requiredTest} score meets the minimum of ${requiredScore}.`
        : `The minimum ${requiredTest} score is ${requiredScore}.`,
  };
}

function checkGender(requirement: EligibilityRequirement, profile: StudentProfile): EligibilityCheck {
  if (!profile.gender) {
    return unknown(requirement, null, "Add your gender to your profile to check this requirement.");
  }
  const expected = splitValues(requirement.expectedValue);
  const status = textMatchesAny(profile.gender, expected, requirement.operator) ? "satisfied" : "not_satisfied";
  return {
    ...checkBase(requirement),
    status,
    actual: profile.gender,
    explanation:
      status === "satisfied"
        ? "Your profile matches this eligibility criterion."
        : `This opportunity is limited to ${expected.join(", ")} applicants.`,
  };
}

function checkAge(requirement: EligibilityRequirement, profile: StudentProfile): EligibilityCheck {
  if (!profile.dateOfBirth) {
    return unknown(requirement, null, "Add your date of birth to your profile to check this requirement.");
  }
  const maxAge = Number.parseInt(requirement.expectedValue ?? "", 10);
  if (Number.isNaN(maxAge)) {
    return unknown(requirement, null, "The age limit for this scholarship is not published.");
  }
  const birth = new Date(profile.dateOfBirth);
  if (Number.isNaN(birth.getTime())) {
    return unknown(requirement, null, "Your date of birth could not be read.");
  }
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const monthDiff = now.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < birth.getDate())) age -= 1;
  const status = numericMatches(age, maxAge, requirement.operator, "max") ? "satisfied" : "not_satisfied";
  return {
    ...checkBase(requirement),
    status,
    actual: `${age} years`,
    explanation: status === "satisfied" ? `Your age satisfies the requirement of ${maxAge}.` : `Your age does not satisfy the requirement of ${maxAge}.`,
  };
}

function checkUniversity(requirement: EligibilityRequirement, profile: StudentProfile): EligibilityCheck {
  if (!profile.university) {
    return unknown(requirement, null, "Add your university to your profile to check this requirement.");
  }
  const expected = splitValues(requirement.expectedValue);
  const status = textMatchesAny(profile.university, expected, requirement.operator) ? "satisfied" : "not_satisfied";
  return {
    ...checkBase(requirement),
    status,
    actual: profile.university,
    explanation:
      status === "satisfied"
        ? "Your university is accepted for this opportunity."
        : `This opportunity is limited to ${expected.join(", ")}.`,
  };
}

function checkGraduationYear(requirement: EligibilityRequirement, profile: StudentProfile): EligibilityCheck {
  if (!profile.graduationYear) {
    return unknown(requirement, null, "Add your graduation year to your profile to check this requirement.");
  }
  const expected = Number.parseInt(requirement.expectedValue ?? "", 10);
  if (Number.isNaN(expected)) {
    return unknown(requirement, null, "The required graduation year is not published.");
  }
  const meetsRequirement = numericMatches(profile.graduationYear, expected, requirement.operator, "min");
  const status: EligibilityStatus = meetsRequirement ? "satisfied" : "not_satisfied";
  return {
    ...checkBase(requirement),
    status,
    actual: String(profile.graduationYear),
    explanation:
      status === "satisfied"
        ? "Your graduation year meets this requirement."
        : `This requirement expects graduation year ${expected} or a compatible range.`,
  };
}

function evaluateRequirement(
  requirement: EligibilityRequirement,
  profile: StudentProfile | null,
): EligibilityCheck {
  if (!profile) {
    return unknown(
      requirement,
      null,
      "Complete your student profile so Edlegna can evaluate this requirement.",
    );
  }
  switch (requirement.requirementType) {
    case "study_level":
      return checkAcademicLevel(requirement, profile);
    case "field_of_study":
      return checkField(requirement, profile);
    case "nationality":
      return checkNationality(requirement, profile);
    case "country_of_residence":
      return checkResidence(requirement, profile);
    case "minimum_gpa":
      return checkGpa(requirement, profile);
    case "english_proficiency":
      return checkEnglish(requirement, profile);
    case "gender":
      return checkGender(requirement, profile);
    case "maximum_age":
      return checkAge(requirement, profile);
    case "university":
      return checkUniversity(requirement, profile);
    case "graduation_year":
      return checkGraduationYear(requirement, profile);
    default:
      return unknown(
        requirement,
        null,
        "This requirement needs to be checked manually with the scholarship provider.",
      );
  }
}

export function evaluateEligibility(
  profile: StudentProfile | null,
  requirements: EligibilityRequirement[],
): EligibilitySummary {
  const checks = requirements
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((requirement) => evaluateRequirement(requirement, profile));
  const requiredChecks = checks.filter((check) => check.required);
  const satisfied = checks.filter((check) => check.status === "satisfied").length;
  const notSatisfied = checks.filter((check) => check.status === "not_satisfied").length;
  const unknownCount = checks.filter((check) => check.status === "unknown").length;

  let overall: EligibilitySummary["overall"] = "needs_information";
  if (requiredChecks.length === 0) {
    overall = "needs_information";
  } else if (requiredChecks.some((check) => check.status === "not_satisfied")) {
    overall = "not_eligible";
  } else if (requiredChecks.some((check) => check.status === "unknown")) {
    overall = "needs_information";
  } else {
    overall = "eligible";
  }

  return { overall, checks, satisfied, notSatisfied, unknown: unknownCount };
}

export function eligibilityLabel(status: EligibilitySummary["overall"]) {
  switch (status) {
    case "eligible":
      return "Meets known requirements";
    case "not_eligible":
      return "Does not meet a requirement";
    default:
      return "More information needed";
  }
}

export function profileCompleteness(profile: StudentProfile | null) {
  if (!profile) return 0;
  const checks: Array<boolean> = [
    Boolean(profile.university),
    Boolean(profile.department),
    Boolean(profile.fieldOfStudy),
    Boolean(profile.academicLevel),
    profile.gpa !== null && profile.gpa !== undefined,
    Boolean(profile.nationality),
    Boolean(profile.countryOfResidence),
    profile.preferredDestinations.length > 0,
    profile.scholarshipInterests.length > 0,
    Boolean(profile.englishTest) && profile.englishScore !== null,
    profile.graduationYear !== null && profile.graduationYear !== undefined,
  ];
  return clamp(Math.round((checks.filter(Boolean).length / checks.length) * 100), 0, 100);
}
