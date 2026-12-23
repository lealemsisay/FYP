import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import { getSession } from "@/lib/auth";
import { jsonError } from "@/lib/api";
import { query } from "@/lib/db";
import { contentDisposition, resolveStoredPath } from "@/lib/documents";
import { isUuid } from "@/lib/uuid";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const session = await getSession();
  if (!session) return jsonError("Please sign in to download documents.", 401);
  if (session.role !== "student") return jsonError("Student access only.", 403);

  const { id } = await context.params;
  if (!isUuid(id)) return jsonError("Invalid document ID.", 400);

  // Ownership is enforced in the query: another student's document is indistinguishable from a missing one.
  const result = await query<{ storage_path: string; original_filename: string; mime_type: string }>(
    `SELECT storage_path, original_filename, mime_type FROM student_documents WHERE id = $1 AND user_id = $2`,
    [id, session.userId],
  );
  const row = result.rows[0];
  if (!row) return jsonError("Document not found.", 404);

  try {
    const file = await readFile(resolveStoredPath(row.storage_path));
    return new NextResponse(new Uint8Array(file), {
      headers: {
        "Content-Type": row.mime_type,
        "Content-Length": String(file.byteLength),
        "Content-Disposition": contentDisposition(row.original_filename),
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    if ((error as NodeJS.ErrnoException)?.code === "ENOENT") {
      return jsonError("The stored file for this document is missing.", 410);
    }
    console.error("document download failed", id, error instanceof Error ? error.message : "unknown");
    return jsonError("Could not read this document right now.", 500);
  }
}
