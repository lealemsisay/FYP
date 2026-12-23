import { z } from "zod";
import { isValidOptionalIsoDate } from "@/lib/date-validation";

const SUPPORTED_REQUIREMENT_TYPES = [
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

const SUPPORTED_OPERATORS = [
  "equals",
  "=",
  "in",
  "any",
  "contains",
  "min",
  "max",
  ">=",
  "<=",
  ">",
  "<",
] as const;

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Please enter your full name.").max(120),
  email: z.string().trim().toLowerCase().email("Please enter a valid email address."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(72)
    .regex(/[A-Za-z]/, "Password must include a letter.")
    .regex(/[0-9]/, "Password must include a number."),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Please enter a valid email address."),
  password: z.string().min(1, "Please enter your password."),
  next: z.string().optional(),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email("Please enter a valid email address."),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(32, "The reset link is invalid or incomplete."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(72)
    .regex(/[A-Za-z]/, "Password must include a letter.")
    .regex(/[0-9]/, "Password must include a number."),
});

export const profileSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  university: z.string().trim().max(160).optional().default(""),
  department: z.string().trim().max(160).optional().default(""),
  fieldOfStudy: z.string().trim().max(160).optional().default(""),
  academicLevel: z
    .enum(["", "Undergraduate", "Masters", "PhD", "Diploma", "Postdoctoral"])
    .optional()
    .default(""),
  gpa: z.number().finite().min(0).max(100).nullable().optional(),
  gpaScale: z.number().finite().min(1).max(100).optional().default(4),
  nationality: z.string().trim().max(100).optional().default(""),
  countryOfResidence: z.string().trim().max(100).optional().default(""),
  preferredDestinations: z.array(z.string().trim().min(1)).max(12).optional().default([]),
  scholarshipInterests: z.array(z.string().trim().min(1)).max(20).optional().default([]),
  englishTest: z.string().trim().max(40).optional().default(""),
  englishScore: z.number().finite().min(0).max(120).nullable().optional(),
  dateOfBirth: z
    .string()
    .trim()
    .optional()
    .default("")
    .refine(isValidOptionalIsoDate, "Date of birth must be a valid YYYY-MM-DD date."),
  gender: z.string().trim().max(40).optional().default(""),
  phone: z.string().trim().max(40).optional().default(""),
  bio: z.string().trim().max(1000).optional().default(""),
  graduationYear: z.number().int().min(1950).max(2100).nullable().optional(),
  consentNotifications: z.boolean().optional().default(true),
}).superRefine((data, ctx) => {
  if (data.gpa === null || data.gpa === undefined) return;
  const scale = data.gpaScale ?? 4;
  if (data.gpa > scale) {
    ctx.addIssue({ code: "custom", path: ["gpa"], message: "Your GPA cannot be higher than the GPA scale." });
  }
});

const eligibilityItemSchema = z.object({
  requirementType: z.enum(SUPPORTED_REQUIREMENT_TYPES),
  description: z.string().trim().min(2, "Requirement description is required."),
  operator: z.enum(SUPPORTED_OPERATORS).default("equals"),
  expectedValue: z.string().trim().optional().default(""),
  isRequired: z.boolean().default(true),
});

const benefitItemSchema = z.object({
  title: z.string().trim().min(2, "Benefit title is required."),
  description: z.string().trim().optional().default(""),
});

const documentItemSchema = z.object({
  title: z.string().trim().min(2, "Document title is required."),
  url: z.string().trim().url("Document URL must be valid."),
  documentType: z.string().trim().optional().default("Guideline"),
});

export const scholarshipSchema = z.object({
  title: z.string().trim().min(4, "Title is required.").max(200),
  summary: z.string().trim().min(20, "Summary must be at least 20 characters.").max(500),
  description: z.string().trim().min(50, "Description must be at least 50 characters.").max(8000),
  provider: z.string().trim().min(2, "Provider is required.").max(160),
  providerUrl: z.union([z.string().trim().url(), z.literal("")]).optional().default(""),
  studyDestination: z.string().trim().min(2, "Destination is required.").max(160),
  studyLevels: z.array(z.string().trim().min(1)).min(1, "Select at least one study level."),
  fieldsOfStudy: z.array(z.string().trim().min(1)).min(1, "Add at least one field of study."),
  fundingType: z.string().trim().min(2).max(80).default("Fully funded"),
  benefitsSummary: z.string().trim().max(1000).optional().default(""),
  applicationDeadline: z
    .union([z.string().trim(), z.literal("")])
    .optional()
    .default("")
    .refine(isValidOptionalIsoDate, "Application deadline must be a valid YYYY-MM-DD date."),
  officialUrl: z.string().trim().url("Official application URL must be valid."),
  sourceUrl: z.union([z.string().trim().url(), z.literal("")]).optional().default(""),
  lastVerifiedAt: z
    .union([z.string().trim(), z.literal("")])
    .optional()
    .default("")
    .refine(isValidOptionalIsoDate, "Last verified date must be a valid YYYY-MM-DD date."),
  status: z.enum(["active", "inactive", "expired"]).default("active"),
  benefits: z.array(benefitItemSchema).max(20).optional().default([]),
  requirements: z.array(eligibilityItemSchema).max(40).optional().default([]),
  documents: z.array(documentItemSchema).max(20).optional().default([]),
});

export const searchFiltersSchema = z.object({
  q: z.string().trim().max(400).optional().default(""),
  level: z.string().trim().max(60).optional().default(""),
  destination: z.string().trim().max(100).optional().default(""),
  field: z.string().trim().max(100).optional().default(""),
  deadline: z.string().trim().max(20).optional().default(""),
  funding: z.string().trim().max(80).optional().default(""),
});

export type ScholarshipInput = z.infer<typeof scholarshipSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
