import { readFile } from "node:fs/promises";
import { getSession } from "@/lib/auth";
import { extractDocumentBytes } from "@/lib/ai";
import { jsonError, jsonOk } from "@/lib/api";
import { validateCsrfRequest } from "@/lib/csrf";
import { query } from "@/lib/db";
import { resolveStoredPath } from "@/lib/documents";
import { isUuid } from "@/lib/uuid";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: RouteContext) {
  if (!(await validateCsrfRequest(request))) return jsonError("Invalid CSRF token.", 403);
  const session = await getSession();
  if (!session) return jsonError("Please sign in to continue.", 401);
  if (session.role !== "student") return jsonError("Student access only.", 403);

  const { id } = await context.params;
  if (!isUuid(id)) return jsonError("Invalid document ID.", 400);

  const owned = await query<{
    storage_path: string;
    original_filename: string;
    mime_type: string;
  }>(
    `SELECT storage_path, original_filename, mime_type
     FROM student_documents WHERE id = $1 AND user_id = $2`,
    [id, session.userId],
  );
  const row = owned.rows[0];
  if (!row) return jsonError("Document not found.", 404);

  await query(
    `INSERT INTO document_extractions (document_id, status)
     VALUES ($1, 'processing')
     ON CONFLICT (document_id) DO UPDATE
     SET status = 'processing', error_message = NULL, updated_at = now()`,
    [id],
  );
  await query(
    `UPDATE student_documents SET processing_status = 'processing', updated_at = now()
     WHERE id = $1 AND user_id = $2`,
    [id, session.userId],
  );

  try {
    const file = await readFile(resolveStoredPath(row.storage_path));
    const result = await extractDocumentBytes(file, row.original_filename);
    const storedStatus = result.status === "partial" ? "partial" : "extracted";

    await query(
      `INSERT INTO document_extractions
         (document_id, status, document_type, extracted_text, locations, ocr_used, warnings)
       VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7::jsonb)
       ON CONFLICT (document_id) DO UPDATE SET
         status = EXCLUDED.status,
         document_type = EXCLUDED.document_type,
         extracted_text = EXCLUDED.extracted_text,
         locations = EXCLUDED.locations,
         ocr_used = EXCLUDED.ocr_used,
         warnings = EXCLUDED.warnings,
         error_message = NULL,
         updated_at = now()`,
      [
        id,
        storedStatus,
        result.document_type,
        result.text,
        JSON.stringify(result.pages),
        result.ocr_used,
        JSON.stringify(result.warnings),
      ],
    );
    await query(
      `UPDATE student_documents SET processing_status = 'extracted', updated_at = now()
       WHERE id = $1 AND user_id = $2`,
      [id, session.userId],
    );
    return jsonOk({
      extraction: {
        status: storedStatus,
        documentType: result.document_type,
        ocrUsed: result.ocr_used,
        warnings: result.warnings,
        sourceLocations: result.pages.map((page: { source_location: string }) => page.source_location),
      },
    });
  } catch (error) {
    const timedOut = error instanceof Error && /timed out|timeout/i.test(error.message);
    const status = timedOut ? 504 : 502;
    await query(
      `INSERT INTO document_extractions
         (document_id, status, warnings, error_message)
       VALUES ($1, 'failed', $2::jsonb, $3)
       ON CONFLICT (document_id) DO UPDATE SET
         status = 'failed',
         warnings = EXCLUDED.warnings,
         error_message = EXCLUDED.error_message,
         updated_at = now()`,
      [id, JSON.stringify([timedOut ? "Extraction timed out." : "Extraction could not be completed."]), timedOut ? "timeout" : "service_error"],
    );
    await query(
      `UPDATE student_documents SET processing_status = 'failed', updated_at = now()
       WHERE id = $1 AND user_id = $2`,
      [id, session.userId],
    );
    return jsonError(timedOut ? "Document extraction timed out." : "Could not extract this document.", status);
  }
}
