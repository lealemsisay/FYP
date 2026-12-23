import { NextResponse } from "next/server";
import { createHash, randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import { getSession } from "@/lib/auth";
import { jsonError, jsonOk } from "@/lib/api";
import { validateCsrfRequest } from "@/lib/csrf";
import { query } from "@/lib/db";
import {
  DOCUMENT_COLUMNS,
  documentCategorySchema,
  documentStorageDir,
  mapDocumentRow,
  maxDocumentBytes,
  resolveStoredPath,
  sanitizeOriginalFilename,
  validateDocumentBuffer,
} from "@/lib/documents";
import { authRateLimitKey, enforceRateLimit, rateLimitConfig, RATE_LIMIT_DEFAULTS } from "@/lib/rate-limit";

export const runtime = "nodejs";

interface UploadRow {
  id: string;
  original_filename: string;
  category: "transcript" | "certificate" | "cv" | "other";
  mime_type: string;
  file_size: string | number;
  processing_status: "uploaded" | "processing" | "extracted" | "failed";
  created_at: Date | string;
}

export async function GET() {
  const session = await getSession();
  if (!session) return jsonError("Please sign in to continue.", 401);
  if (session.role !== "student") return jsonError("Student access only.", 403);
  const result = await query<UploadRow>(
    `SELECT sd.id, sd.original_filename, sd.category, sd.mime_type, sd.file_size,
            sd.processing_status, sd.created_at
     FROM student_documents sd
     WHERE sd.user_id = $1
     ORDER BY sd.created_at DESC`,
    [session.userId],
  );
  return jsonOk({ documents: result.rows.map(mapDocumentRow) });
}

export async function POST(request: Request) {
  if (!(await validateCsrfRequest(request))) return jsonError("Invalid CSRF token.", 403);
  const session = await getSession();
  const limited = await enforceRateLimit({
    key: authRateLimitKey("document_upload", request, session?.userId),
    ...rateLimitConfig("DOCUMENT_UPLOAD", RATE_LIMIT_DEFAULTS.DOCUMENT_UPLOAD),
  });
  if (limited) return limited;
  if (!session) return jsonError("Please sign in to upload documents.", 401);
  if (session.role !== "student") return jsonError("Student access only.", 403);

  const form = await request.formData().catch(() => null);
  if (!form) return jsonError("Expected a multipart form upload.", 400);

  const file = form.get("file");
  if (!(file instanceof File)) return jsonError("Choose a document to upload.", 400);

  const category = documentCategorySchema.safeParse(form.get("category") ?? "other");
  if (!category.success) return jsonError("Choose a valid document category.", 400);

  const maxBytes = maxDocumentBytes();
  if (file.size > maxBytes) {
    return jsonError(`Documents must be ${Math.max(1, Math.floor(maxBytes / (1024 * 1024)))} MB or smaller.`, 413);
  }

  // Never trust the client-provided MIME type or extension.
  const buffer = new Uint8Array(await file.arrayBuffer());
  const validation = validateDocumentBuffer(buffer, maxBytes);
  if (!validation.ok) {
    const status = buffer.length === 0 ? 400 : buffer.length > maxBytes ? 413 : 415;
    return jsonError(validation.error, status);
  }

  const originalFilename = sanitizeOriginalFilename(file.name);
  const sha256 = createHash("sha256").update(buffer).digest("hex");

  const existing = await query<UploadRow>(
    `SELECT ${DOCUMENT_COLUMNS} FROM student_documents WHERE user_id = $1 AND sha256 = $2`,
    [session.userId, sha256],
  );
  if (existing.rows[0]) {
    return jsonOk({ document: mapDocumentRow(existing.rows[0]), duplicate: true });
  }

  const id = randomUUID();
  const storageFilename = `${id}.${validation.type.extension}`;
  const fullPath = resolveStoredPath(storageFilename);
  try {
    await mkdir(documentStorageDir(), { recursive: true });
    await writeFile(fullPath, buffer, { flag: "wx" });
  } catch (error) {
    console.error("document upload storage failed", error instanceof Error ? error.message : "unknown");
    return jsonError("Could not store this document. Please try again.", 500);
  }

  try {
    const inserted = await query<UploadRow>(
      `INSERT INTO student_documents
         (id, user_id, original_filename, storage_filename, mime_type, file_size, sha256, storage_path, category)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       ON CONFLICT (user_id, sha256) DO NOTHING
       RETURNING ${DOCUMENT_COLUMNS}`,
      [
        id,
        session.userId,
        originalFilename,
        storageFilename,
        validation.type.mimeType,
        buffer.length,
        sha256,
        storageFilename,
        category.data,
      ],
    );
    const row = inserted.rows[0];
    if (!row) {
      // Another request stored the same file concurrently: keep one copy only.
      await unlink(fullPath).catch(() => undefined);
      const raced = await query<UploadRow>(
        `SELECT ${DOCUMENT_COLUMNS} FROM student_documents WHERE user_id = $1 AND sha256 = $2`,
        [session.userId, sha256],
      );
      if (!raced.rows[0]) return jsonError("Could not store this document. Please try again.", 500);
      return jsonOk({ document: mapDocumentRow(raced.rows[0]), duplicate: true });
    }
    return NextResponse.json(
      { document: mapDocumentRow(row), duplicate: false },
      { status: 201, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    await unlink(fullPath).catch(() => undefined);
    console.error("document upload failed", error instanceof Error ? error.message : "unknown");
    return jsonError("Could not store this document. Please try again.", 500);
  }
}
