import { query } from "@/lib/db";
import {
  contentHash,
  embedTexts,
  getCachedAiHealth,
  AI_MODEL,
  lexicalScore,
  scholarshipEmbeddingText,
  similarityScores,
  tokenize,
} from "@/lib/ai";
import { evaluateEligibility } from "@/lib/eligibility";
import {
  getProfile,
  getRequirementsForScholarships,
  mapScholarship,
  scholarshipSelect,
} from "@/lib/scholarships";
import type {
  EligibilityRequirement,
  Scholarship,
  ScholarshipResult,
  SearchFilters,
  SearchResponse,
  StudentProfile,
} from "@/lib/types";

interface EmbeddingRow {
  scholarship_id: string;
  embedding: number[];
  content_hash: string;
  model_name: string;
}

function normalized(value: string) {
  return value.trim().toLowerCase();
}

function includesText(haystack: string, needle: string) {
  return normalized(haystack).includes(normalized(needle));
}

export function buildRecommendationQuery(profile: StudentProfile | null) {
  if (!profile) return "";
  const parts = [
    profile.scholarshipInterests.join(" "),
    profile.fieldOfStudy,
    profile.department,
    profile.academicLevel,
    profile.preferredDestinations.join(" "),
    profile.bio,
  ].filter(Boolean);
  return parts.join(". ");
}

function preferenceResult(scholarship: Scholarship, profile: StudentProfile | null) {
  if (!profile) return { score: 0, reasons: [] as string[] };
  let score = 0;
  const reasons: string[] = [];

  if (
    profile.academicLevel &&
    scholarship.studyLevels.some((level) => includesText(level, profile.academicLevel ?? ""))
  ) {
    score += 0.28;
    reasons.push(`Study level matches (${profile.academicLevel})`);
  }

  const field = profile.fieldOfStudy || profile.department;
  if (
    field &&
    (scholarship.fieldsOfStudy.some(
      (item) => includesText(item, field) || includesText(field, item) || /any field/i.test(item),
    ) ||
      includesText(scholarship.title, field) ||
      includesText(scholarship.description, field))
  ) {
    score += 0.34;
    reasons.push(`Relevant to your field (${field})`);
  }

  if (
    profile.preferredDestinations.some(
      (destination) =>
        includesText(scholarship.studyDestination, destination) ||
        includesText(destination, scholarship.studyDestination),
    )
  ) {
    score += 0.2;
    reasons.push(`Located in ${scholarship.studyDestination}, a preferred destination`);
  }

  const searchable = `${scholarship.title} ${scholarship.summary} ${scholarship.description} ${scholarship.fieldsOfStudy.join(" ")}`;
  const interest = profile.scholarshipInterests.find((item) => includesText(searchable, item));
  if (interest) {
    score += 0.18;
    reasons.push(`Aligned with your interest in ${interest}`);
  }

  return { score: Math.min(1, score), reasons };
}

const LEVEL_SIGNALS: Array<{ pattern: RegExp; level: string }> = [
  { pattern: /\bph\.?d\b|doctoral|doctorate/i, level: "phd" },
  { pattern: /\bmaster(?:'s)?\b|\bmsc\b|postgraduate/i, level: "masters" },
  { pattern: /undergrad|bachelor/i, level: "undergraduate" },
  { pattern: /postdoc/i, level: "postdoctoral" },
  { pattern: /diploma/i, level: "diploma" },
];

const FIELD_SIGNALS: Array<{ pattern: RegExp; fields: string[]; label: string }> = [
  {
    pattern: /artificial intelligence|\bai\b|machine learning|deep learning/i,
    fields: ["computer science", "artificial intelligence", "machine learning", "data science"],
    label: "artificial intelligence",
  },
  {
    pattern: /data science|data analytics|analytics/i,
    fields: ["data science", "computer science", "statistics", "mathematics"],
    label: "data science",
  },
  {
    pattern: /public health|global health|health policy/i,
    fields: ["public health", "health sciences", "medicine"],
    label: "public health",
  },
  {
    pattern: /business|\bmba\b|management|finance/i,
    fields: ["business", "economics", "finance", "management"],
    label: "business",
  },
  {
    pattern: /\blaw\b|legal/i,
    fields: ["law", "legal"],
    label: "law",
  },
  {
    pattern: /public policy|policy studies/i,
    fields: ["public policy", "political science", "economics"],
    label: "public policy",
  },
  {
    pattern: /environment|climate|sustainab/i,
    fields: ["environmental science", "climate", "sustainability"],
    label: "environmental science",
  },
  { pattern: /engineering/i, fields: ["engineering"], label: "engineering" },
];

const DESTINATION_ALIASES: Record<string, string[]> = {
  "united kingdom": ["uk", "britain", "england", "scotland", "wales"],
  "united states": ["usa", "u.s.", "us", "america"],
  netherlands: ["holland"],
  "south korea": ["korea"],
  "united arab emirates": ["uae", "emirates"],
  türkiye: ["turkey", "turkiye"],
  "hong kong": ["hk"],
  "new zealand": ["nz"],
};

interface QuerySignals {
  levels: string[];
  fields: Array<{ values: string[]; label: string }>;
  fullyFunded: boolean;
  womenOnly: boolean;
  noEnglishTest: boolean;
  destination: string | null;
}

function extractQuerySignals(query: string, destinations: string[]): QuerySignals {
  const value = normalized(query);
  const levels = LEVEL_SIGNALS.filter((signal) => signal.pattern.test(value)).map(
    (signal) => signal.level,
  );
  const fields = FIELD_SIGNALS.filter((signal) => signal.pattern.test(value)).map((signal) => ({
    values: signal.fields,
    label: signal.label,
  }));

  const destination =
    destinations.find((item) => {
      const candidate = normalized(item);
      if (!candidate || /multiple|global|africa|europe|home country/i.test(candidate)) return false;
      if (value.includes(candidate)) return true;
      return (DESTINATION_ALIASES[candidate] ?? []).some((alias) => value.includes(alias));
    }) ?? null;

  return {
    levels,
    fields,
    fullyFunded: /fully funded|full funding|full scholarship|full tuition/i.test(value),
    womenOnly: /\bwomen\b|\bfemale\b|\bgirls\b/i.test(value),
    noEnglishTest:
      /no (ielts|toefl|english|language)( test| requirement)?\b/i.test(value) ||
      /without (ielts|toefl|english)/i.test(value) ||
      /do(es)? not require (ielts|toefl|english)/i.test(value),
    destination,
  };
}

function intentAdjustment(
  scholarship: Scholarship,
  signals: QuerySignals,
  requirements: EligibilityRequirement[] = [],
) {
  let adjustment = 0;
  const reasons: string[] = [];

  if (signals.levels.length > 0) {
    const matches = scholarship.studyLevels.some((level) =>
      signals.levels.some((signal) => includesText(level, signal) || includesText(signal, level)),
    );
    if (matches) {
      adjustment += 0.12;
      reasons.push("Matches the study level in your search");
    } else {
      adjustment -= 0.15;
    }
  }

  if (signals.destination) {
    if (includesText(scholarship.studyDestination, signals.destination)) {
      adjustment += 0.14;
      reasons.push(`Located in ${scholarship.studyDestination}, as requested`);
    } else {
      adjustment -= 0.15;
    }
  }

  for (const fieldSignal of signals.fields) {
    const specific = scholarship.fieldsOfStudy.some(
      (field) =>
        !/any field/i.test(field) &&
        fieldSignal.values.some((value) => includesText(field, value) || includesText(value, field)),
    );
    const anyField = scholarship.fieldsOfStudy.some((field) => /any field/i.test(field));
    if (specific) {
      adjustment += 0.12;
      reasons.push(`Relevant to ${fieldSignal.label}`);
      break;
    }
    if (anyField) {
      adjustment += 0.04;
      reasons.push(`Open to ${fieldSignal.label} applicants`);
      break;
    }
    adjustment -= 0.06;
  }

  if (signals.fullyFunded) {
    if (/fully funded|tuition \+ stipend/i.test(scholarship.fundingType)) {
      adjustment += 0.06;
      reasons.push("Fully funded, as requested");
    } else {
      adjustment -= 0.08;
    }
  }

  if (signals.womenOnly) {
    const womenSpecific =
      /\bwomen\b|\bfemale\b|\bgirls\b/i.test(scholarship.title) ||
      /\bwomen\b|\bfemale\b|\bgirls\b/i.test(scholarship.description) ||
      requirements.some(
        (requirement) =>
          requirement.requirementType === "gender" &&
          /female|women/i.test(requirement.expectedValue ?? ""),
      );
    if (womenSpecific) {
      adjustment += 0.15;
      reasons.push("Open specifically to women");
    }
  }

  if (signals.noEnglishTest) {
    const hasEnglishRequirement = requirements.some(
      (requirement) => requirement.requirementType === "english_proficiency",
    );
    if (hasEnglishRequirement) {
      adjustment -= 0.1;
    } else {
      adjustment += 0.1;
      reasons.push("No English language test listed");
    }
  }

  return { adjustment, reasons };
}

async function ensureEmbeddings(scholarships: Scholarship[], queryText: string) {
  const ids = scholarships.map((item) => item.id);
  if (ids.length === 0) return { queryVector: [] as number[], vectors: [] as EmbeddingRow[] };

  const cachedResult = await query<EmbeddingRow>(
    `SELECT scholarship_id, embedding, content_hash, model_name
     FROM scholarship_embeddings WHERE scholarship_id = ANY($1::uuid[])`,
    [ids],
  );
  const cached = new Map(cachedResult.rows.map((row) => [row.scholarship_id, row]));
  const missing: Array<{ scholarship: Scholarship; text: string; hash: string }> = [];

  for (const scholarship of scholarships) {
    const text = scholarshipEmbeddingText(scholarship);
    const hash = contentHash(text);
    const row = cached.get(scholarship.id);
    if (!row || row.content_hash !== hash || row.model_name !== AI_MODEL) {
      missing.push({ scholarship, text, hash });
    }
  }

  const texts = [queryText, ...missing.map((item) => item.text)];
  const embedded = await embedTexts(texts);
  const queryVector = embedded.embeddings[0];

  if (missing.length > 0) {
    const values: unknown[] = [];
    const placeholders = missing.map((item, index) => {
      const base = index * 4;
      values.push(
        item.scholarship.id,
        AI_MODEL,
        item.hash,
        JSON.stringify(embedded.embeddings[index + 1]),
      );
      return `($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}::jsonb)`;
    });
    await query(
      `INSERT INTO scholarship_embeddings (scholarship_id, model_name, content_hash, embedding)
       VALUES ${placeholders.join(", ")}
       ON CONFLICT (scholarship_id) DO UPDATE SET
         model_name = EXCLUDED.model_name,
         content_hash = EXCLUDED.content_hash,
         embedding = EXCLUDED.embedding,
         updated_at = now()`,
      values,
    );
    for (const [index, item] of missing.entries()) {
      cached.set(item.scholarship.id, {
        scholarship_id: item.scholarship.id,
        embedding: embedded.embeddings[index + 1],
        content_hash: item.hash,
        model_name: AI_MODEL,
      });
    }
  }

  const vectors = ids
    .map((id) => cached.get(id))
    .filter((row): row is EmbeddingRow => Boolean(row));
  return { queryVector, vectors };
}

function filterSql(filters: SearchFilters) {
  const conditions = [
    "s.status = 'active'",
    "(s.application_deadline IS NULL OR s.application_deadline >= CURRENT_DATE)",
  ];
  const params: unknown[] = [];

  if (filters.level) {
    params.push(filters.level);
    conditions.push(
      `EXISTS (SELECT 1 FROM unnest(s.study_levels) AS lv WHERE lv ILIKE '%' || $${params.length} || '%')`,
    );
  }
  if (filters.destination) {
    params.push(filters.destination);
    conditions.push(`s.study_destination ILIKE '%' || $${params.length} || '%'`);
  }
  if (filters.field) {
    params.push(filters.field);
    conditions.push(
      `EXISTS (SELECT 1 FROM unnest(s.fields_of_study) AS fv WHERE fv ILIKE '%' || $${params.length} || '%')`,
    );
  }
  if (filters.deadline) {
    const days = Number.parseInt(filters.deadline, 10);
    if (!Number.isNaN(days) && days > 0) {
      params.push(days);
      conditions.push(
        `s.application_deadline IS NOT NULL AND s.application_deadline <= CURRENT_DATE + ($${params.length}::text || ' days')::interval`,
      );
    }
  }
  if (filters.funding) {
    params.push(filters.funding);
    conditions.push(`s.funding_type ILIKE '%' || $${params.length} || '%'`);
  }

  return { where: conditions.join(" AND "), params };
}

export interface SearchOptions {
  userId?: string | null;
  query?: string;
  filters?: Partial<SearchFilters>;
  profile?: StudentProfile | null;
  limit?: number;
  saveHistory?: boolean;
}

export async function searchScholarships(options: SearchOptions = {}): Promise<SearchResponse> {
  const started = Date.now();
  const filters: SearchFilters = {
    q: (options.query ?? options.filters?.q ?? "").trim(),
    level: options.filters?.level?.trim() ?? "",
    destination: options.filters?.destination?.trim() ?? "",
    field: options.filters?.field?.trim() ?? "",
    deadline: options.filters?.deadline?.trim() ?? "",
    funding: options.filters?.funding?.trim() ?? "",
  };
  const requestedLimit = Number.isFinite(options.limit) ? (options.limit ?? 12) : 12;
  const limit = Math.min(Math.max(Math.trunc(requestedLimit), 1), 60);

  let profile = options.profile;
  if (profile === undefined && options.userId) {
    profile = await getProfile(options.userId);
  }
  profile = profile ?? null;

  const { where, params } = filterSql(filters);
  const candidateResult = await query(
    `SELECT ${scholarshipSelect("s")} FROM scholarships s
     WHERE ${where}
     ORDER BY s.application_deadline ASC NULLS LAST, s.created_at DESC
     LIMIT 120`,
    params,
  );
  const candidates = candidateResult.rows.map(mapScholarship);
  const destinations = Array.from(new Set(candidates.map((item) => item.studyDestination)));
  const signals = extractQuerySignals(filters.q, destinations);

  const semanticQuery = filters.q || buildRecommendationQuery(profile);
  let semantic = false;
  let notice: string | undefined;
  let scoreMap = new Map<string, number>();

  if (semanticQuery && candidates.length > 0) {
    try {
      const health = await getCachedAiHealth();
      if (!health.available) {
        throw new Error(health.detail ?? "AI service offline");
      }
      const { queryVector, vectors } = await ensureEmbeddings(candidates, semanticQuery);
      const scores = await similarityScores(
        queryVector,
        vectors.map((row) => ({ id: row.scholarship_id, vector: row.embedding })),
      );
      scoreMap = scores;
      semantic = true;
    } catch {
      notice =
        "The semantic AI service is offline, so Edlegna is using a keyword fallback. Start the Python service for full semantic ranking.";
      scoreMap = new Map(
        candidates.map((scholarship) => [
          scholarship.id,
          lexicalScore(semanticQuery, scholarshipEmbeddingText(scholarship)),
        ]),
      );
    }
  }

  const requirementsMap = await getRequirementsForScholarships(candidates.map((item) => item.id));

  const scores = candidates.map((scholarship) => {
    const raw = scoreMap.get(scholarship.id) ?? 0;
    const preference = preferenceResult(scholarship, profile);
    const intent = filters.q
      ? intentAdjustment(scholarship, signals, requirementsMap.get(scholarship.id) ?? [])
      : { adjustment: 0, reasons: [] };
    // Keep the raw similarity instead of stretching every score above a fixed
    // cutoff to 100%. Stretching made dozens of results tie and hid real
    // differences between good and excellent matches.
    const adjustedSemantic = Math.max(0, Math.min(1, raw + intent.adjustment));
    const hasPersonalization = Boolean(semanticQuery);
    const finalScore = hasPersonalization
      ? adjustedSemantic * 0.74 + preference.score * 0.26
      : preference.score;
    return {
      scholarship,
      semanticScore: adjustedSemantic,
      preferenceScore: preference.score,
      finalScore,
      reasons: [...intent.reasons, ...preference.reasons],
    };
  });

  if (semanticQuery) {
    scores.sort((a, b) => b.finalScore - a.finalScore || b.semanticScore - a.semanticScore);
  }

  const results: ScholarshipResult[] = scores.slice(0, limit).map((item, index) => {
    const matchReasons = [...item.reasons];
    if (semantic && item.semanticScore >= 0.5) {
      matchReasons.unshift(
        index < 3 ? "Strong semantic match to your search" : "Semantically related to your search",
      );
    }
    if (matchReasons.length === 0) {
      matchReasons.push("Active opportunity with an upcoming deadline");
    }
    const requirements = requirementsMap.get(item.scholarship.id) ?? [];
    return {
      scholarship: item.scholarship,
      score: Math.round(item.finalScore * 100),
      semanticScore: Math.round(item.semanticScore * 100),
      preferenceScore: Math.round(item.preferenceScore * 100),
      matchReasons: matchReasons.slice(0, 3),
      eligibility:
        requirements.length > 0 ? evaluateEligibility(profile, requirements) : null,
    };
  });

  if (
    options.saveHistory !== false &&
    options.userId &&
    (filters.q || filters.level || filters.destination || filters.field || filters.deadline || filters.funding)
  ) {
    await query(
      `INSERT INTO search_history (user_id, query, filters, result_count)
       VALUES ($1, $2, $3::jsonb, $4)`,
      [options.userId, filters.q || "Filtered browse", JSON.stringify(filters), results.length],
    );
  }

  return {
    results,
    total: results.length,
    semantic,
    notice,
    query: filters.q,
    filters,
    tookMs: Date.now() - started,
  };
}

export async function recommendForUser(userId: string, limit = 9) {
  const profile = await getProfile(userId);
  const queryText = buildRecommendationQuery(profile);
  const response = await searchScholarships({
    userId,
    profile,
    query: queryText,
    limit,
    filters: { q: queryText },
    saveHistory: false,
  });
  try {
    for (const result of response.results) {
      await query(
        `INSERT INTO recommendations
           (user_id, scholarship_id, semantic_score, profile_score, final_score, explanation)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (user_id, scholarship_id) DO UPDATE SET
           semantic_score = EXCLUDED.semantic_score,
           profile_score = EXCLUDED.profile_score,
           final_score = EXCLUDED.final_score,
           explanation = EXCLUDED.explanation,
           created_at = now()`,
        [
          userId,
          result.scholarship.id,
          (result.semanticScore / 100).toFixed(4),
          (result.preferenceScore / 100).toFixed(4),
          (result.score / 100).toFixed(4),
          result.matchReasons.join(". "),
        ],
      );
    }
  } catch {
    // Recommendation retrieval remains usable before migrations/tables are applied.
  }
  return response;
}

export function searchTokens(query: string) {
  return tokenize(query);
}
