export type Role = "student" | "admin";

export interface SessionUser {
  userId: string;
  email: string;
  fullName: string;
  role: Role;
  profilePictureUrl?: string | null;
  sessionId?: string;
  jti?: string;
}

export interface StudentProfile {
  id: string;
  userId: string;
  university: string | null;
  department: string | null;
  fieldOfStudy: string | null;
  academicLevel: string | null;
  gpa: number | null;
  gpaScale: number;
  nationality: string | null;
  countryOfResidence: string | null;
  preferredDestinations: string[];
  scholarshipInterests: string[];
  englishTest: string | null;
  englishScore: number | null;
  dateOfBirth: string | null;
  gender: string | null;
  phone: string | null;
  bio: string | null;
  graduationYear: number | null;
  consentNotifications: boolean;
  updatedAt: string;
}

export interface Scholarship {
  id: string;
  title: string;
  slug: string;
  summary: string;
  description: string;
  provider: string;
  providerUrl: string | null;
  studyDestination: string;
  studyLevels: string[];
  fieldsOfStudy: string[];
  fundingType: string;
  benefitsSummary: string | null;
  applicationDeadline: string | null;
  officialUrl: string;
  sourceUrl: string | null;
  lastVerifiedAt: string | null;
  status: "active" | "inactive" | "expired";
  createdAt: string;
  updatedAt: string;
}

export interface EligibilityRequirement {
  id: string;
  scholarshipId: string;
  requirementType: string;
  description: string;
  operator: string;
  expectedValue: string | null;
  isRequired: boolean;
  sortOrder: number;
}

export interface ScholarshipBenefit {
  id: string;
  title: string;
  description: string | null;
  sortOrder: number;
}

export interface ScholarshipDocument {
  id: string;
  title: string;
  url: string;
  documentType: string;
  sortOrder: number;
}

export interface ScholarshipDetails extends Scholarship {
  benefits: ScholarshipBenefit[];
  requirements: EligibilityRequirement[];
  documents: ScholarshipDocument[];
  bookmarkCount: number;
}

export type EligibilityStatus = "satisfied" | "not_satisfied" | "unknown";

export interface EligibilityCheck {
  requirementId: string;
  requirementType: string;
  description: string;
  required: boolean;
  status: EligibilityStatus;
  expected: string | null;
  actual: string | null;
  explanation: string;
}

export interface EligibilitySummary {
  overall: "eligible" | "not_eligible" | "needs_information";
  checks: EligibilityCheck[];
  satisfied: number;
  notSatisfied: number;
  unknown: number;
}

export interface SearchFilters {
  q: string;
  level: string;
  destination: string;
  field: string;
  deadline: string;
  funding: string;
}

export interface ScholarshipResult {
  scholarship: Scholarship;
  score: number;
  semanticScore: number;
  preferenceScore: number;
  matchReasons: string[];
  eligibility: EligibilitySummary | null;
}

export interface SearchResponse {
  results: ScholarshipResult[];
  total: number;
  semantic: boolean;
  notice?: string;
  query: string;
  filters: SearchFilters;
  tookMs: number;
}

export type DocumentCategory = "transcript" | "certificate" | "cv" | "other";

export type DocumentProcessingStatus = "uploaded" | "processing" | "extracted" | "failed";

export interface StudentDocument {
  id: string;
  originalFilename: string;
  category: DocumentCategory;
  mimeType: string;
  fileSize: number;
  processingStatus: DocumentProcessingStatus;
  createdAt: string;
  extractionStatus?: "uploaded" | "processing" | "extracted" | "partial" | "failed";
  ocrUsed?: boolean;
}
