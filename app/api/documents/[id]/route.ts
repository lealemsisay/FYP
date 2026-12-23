import { rename, unlink } from "node:fs/promises";
import { getSession } from "@/lib/auth";
import { jsonError, jsonOk } from "@/lib/api";
import { validateCsrfRequest } from "@/lib/csrf";
import { query } from "@/lib/db";
import { resolveStoredPath } from "@/lib/documents";
import { isUuid } from "@/lib/uuid";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function DELETE(request: Request, context: RouteContext) {
  if (!(await validateCsrfRequest(request))) return jsonError("Invalid CSRF token.", 403);
  const session = await getSession();
  if (!session) return jsonError("Please sign in to continue.", 401);
  if (session.role !== "student") return jsonError("Student access only.", 403);

  const { id } = await context.params;
  if (!isUuid(id)) return jsonError("Invalid document ID.", 400);

  const result = await query<{ storage_path: string }>(
    `SELECT storage_path FROM student_documents WHERE id = $1 AND user_id = $2`,
    [id, session.userId],
  );
  const row = result.rows[0];
  if (!row) return jsonError("Document not found.", 404);

  const fullPath = resolveStoredPath(row.storage_path);
  const trashPath = `${fullPath}.deleting`;

  // Move the file aside first so a database failure cannot leave a record pointing at a deleted file.
  let movedToTrash = false;
  try {
    await rename(fullPath, trashPath);
    movedToTrash = true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException)?.code !== "ENOENT") {
      console.error("document delete: could not move file", id, error instanceof Error ? error.message : "unknown");
      return jsonError("Could not delete the document file. Please try again.", 500);
    }
    // Missing file: still remove the metadata row so the record does not linger forever.
  }

  try {
    await query(`DELETE FROM student_documents WHERE id = $1 AND user_id = $2`, [id, session.userId]);
  } catch (error) {
    if (movedToTrash) await rename(trashPath, fullPath).catch(() => undefined);
    console.error("document delete failed", id, error instanceof Error ? error.message : "unknown");
    return jsonError("Could not delete this document. Please try again.", 500);
  }

  if (movedToTrash) {
    await unlink(trashPath).catch((error: unknown) => {
      console.error("document delete: trash cleanup failed", id, error instanceof Error ? error.message : "unknown");
    });
  }
  return jsonOk({ ok: true, id });
}
