import { createHash } from "node:crypto";

const AI_URL = (process.env.AI_SERVICE_URL ?? "http://127.0.0.1:8001").replace(/\/$/, "");
const AI_TIMEOUT = Number(process.env.AI_TIMEOUT_MS ?? 12_000);
export const AI_MODEL = process.env.AI_MODEL_NAME ?? "sentence-transformers/all-MiniLM-L6-v2";

export interface AiHealth {
  available: boolean;
  model?: string;
  modelLoaded?: boolean;
  dimensions?: number;
  device?: string;
  detail?: string;
}

export async function aiHealth(): Promise<AiHealth> {
  try {
    const response = await fetch(`${AI_URL}/health`, {
      cache: "no-store",
      signal: AbortSignal.timeout(3_000),
    });
    if (!response.ok) {
      return { available: false, detail: `AI service returned ${response.status}` };
    }

    const data = (await response.json()) as {
      status?: string;
      model?: string;
      model_loaded?: boolean;
      dimensions?: number;
      device?: string;
    };
    return {
      available: data.status === "ok",
      model: data.model,
      modelLoaded: data.model_loaded,
      dimensions: data.dimensions,
      device: data.device,
    };
  } catch {
    return { available: false, detail: "The semantic search service is not reachable." };
  }
}

export interface DocumentExtractionResult {
  status: "extracted" | "partial" | "failed";
  document_type: "pdf" | "docx" | "jpeg" | "png";
  text: string;
  pages: Array<{ page?: number; source_location: string; text: string; ocr_used: boolean }>;
  ocr_used: boolean;
  warnings: string[];
}

export async function extractDocumentBytes(
  data: Uint8Array,
  filename: string,
  timeoutMs = Number(process.env.AI_EXTRACTION_TIMEOUT_MS ?? 30_000),
): Promise<DocumentExtractionResult> {
  const form = new FormData();
  const copy = new Uint8Array(data.byteLength);
  copy.set(data);
  form.set("file", new Blob([copy], { type: "application/octet-stream" }), filename);
  const response = await fetch(`${AI_URL}/extract`, {
    method: "POST",
    body: form,
    cache: "no-store",
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) {
    throw new Error(`Extraction service returned ${response.status}`);
  }
  const result = (await response.json()) as DocumentExtractionResult;
  if (!result || typeof result.text !== "string" || !Array.isArray(result.pages)) {
    throw new Error("Extraction service returned an unexpected payload.");
  }
  return result;
}

let healthCache: { expires: number; value: AiHealth } | null = null;

export async function getCachedAiHealth(maxAgeMs = 30_000): Promise<AiHealth> {
  if (healthCache && healthCache.expires > Date.now()) return healthCache.value;
  const value = await aiHealth();
  healthCache = { value, expires: Date.now() + maxAgeMs };
  return value;
}

export function clearAiHealthCache() {
  healthCache = null;
}

export async function embedTexts(texts: string[]): Promise<{
  embeddings: number[][];
  model: string;
  dimensions: number;
}> {
  if (texts.length === 0) return { embeddings: [], model: AI_MODEL, dimensions: 0 };
  let lastError: unknown;
  try {
    const response = await fetch(`${AI_URL}/embed`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ texts }),
      cache: "no-store",
      signal: AbortSignal.timeout(AI_TIMEOUT),
    });
    if (!response.ok) {
      const detail = await response.text();
      throw new Error(`Embedding service error (${response.status}): ${detail.slice(0, 200)}`);
    }
    const data = (await response.json()) as {
      embeddings: number[][];
      model: string;
      dimensions: number;
    };
    if (!Array.isArray(data.embeddings) || data.embeddings.length !== texts.length) {
      throw new Error("Embedding service returned an unexpected payload.");
    }
    return data;
  } catch (error) {
    lastError = error;
  }
  throw lastError instanceof Error ? lastError : new Error("Embedding service unavailable");
}

export async function similarityScores(
  queryEmbedding: number[],
  documents: Array<{ id: string; vector: number[] }>,
): Promise<Map<string, number>> {
  try {
    const response = await fetch(`${AI_URL}/similarity`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        query_embedding: queryEmbedding,
        documents: documents.map((doc) => ({ id: doc.id, vector: doc.vector })),
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(AI_TIMEOUT),
    });
    if (!response.ok) throw new Error(`Similarity service returned ${response.status}`);
    const data = (await response.json()) as {
      scores: Array<{ id: string; score: number }>;
    };
    return new Map(data.scores.map((item) => [item.id, item.score]));
  } catch {
    // Degrade to local cosine if only the similarity call fails. The vectors were
    // produced by the transformer, so ranking remains semantic.
    return cosineScores(queryEmbedding, documents);
  }
}

export function cosineScores(
  queryEmbedding: number[],
  documents: Array<{ id: string; vector: number[] }>,
) {
  const queryNorm = Math.sqrt(queryEmbedding.reduce((sum, value) => sum + value * value, 0)) || 1;
  const scores = new Map<string, number>();
  for (const doc of documents) {
    const length = Math.min(queryEmbedding.length, doc.vector.length);
    let dot = 0;
    let docNorm = 0;
    for (let i = 0; i < length; i += 1) {
      dot += queryEmbedding[i] * doc.vector[i];
      docNorm += doc.vector[i] * doc.vector[i];
    }
    const denominator = queryNorm * (Math.sqrt(docNorm) || 1);
    scores.set(doc.id, denominator === 0 ? 0 : dot / denominator);
  }
  return scores;
}

export function contentHash(text: string) {
  return createHash("sha256").update(`${AI_MODEL}:${text}`).digest("hex");
}

export function scholarshipEmbeddingText(scholarship: {
  title: string;
  summary: string;
  description: string;
  provider: string;
  studyDestination: string;
  studyLevels: string[];
  fieldsOfStudy: string[];
  fundingType: string;
}) {
  return [
    scholarship.title,
    scholarship.summary,
    scholarship.description,
    `Provider: ${scholarship.provider}.`,
    `Study destination: ${scholarship.studyDestination}.`,
    `Study level: ${scholarship.studyLevels.join(", ")}.`,
    `Fields: ${scholarship.fieldsOfStudy.join(", ")}.`,
    `Funding: ${scholarship.fundingType}.`,
  ].join(" ");
}

const STOP_WORDS = new Set([
  "the", "and", "for", "with", "from", "that", "this", "are", "was", "were", "you", "your", "our",
  "scholarship", "scholarships", "study", "studies", "students", "student", "program", "programme",
  "international", "opportunity", "opportunities", "apply", "application", "award", "degree",
  "about", "into", "have", "has", "can", "will", "all", "any", "who", "how", "what", "looking",
  "want", "need", "help", "find", "best", "fully", "funded", "university", "universities",
]);

export function tokenize(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s+#.-]/g, " ")
    .split(/\s+/)
    .map((token) => token.replace(/^[.-]+|[.-]+$/g, ""))
    .filter((token) => token.length > 2 && !STOP_WORDS.has(token));
}

export function lexicalScore(query: string, text: string) {
  const queryTokens = tokenize(query);
  if (queryTokens.length === 0) return 0;
  const textLower = text.toLowerCase();
  const textTokens = new Set(tokenize(text));
  let hits = 0;
  for (const token of new Set(queryTokens)) {
    if (textTokens.has(token)) hits += 1;
    else if (textLower.includes(token)) hits += 0.7;
  }
  const coverage = hits / new Set(queryTokens).size;
  const phraseBonus = textLower.includes(query.toLowerCase()) ? 0.2 : 0;
  return Math.min(1, coverage * 0.8 + phraseBonus);
}
