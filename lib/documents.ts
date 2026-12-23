import { join, resolve, sep } from "node:path";
import { z } from "zod";
import { query } from "@/lib/db";
import type { DocumentCategory, DocumentProcessingStatus, StudentDocument } from "@/lib/types";

// ---------------------------------------------------------------------------
// Limits and types
// ---------------------------------------------------------------------------

export const DEFAULT_MAX_DOCUMENT_BYTES = 10 * 1024 * 1024; // 10 MB
const ABSOLUTE_MAX_DOCUMENT_BYTES = 100 * 1024 * 1024;

export function maxDocumentBytes() {
  const configured = Number.parseInt(process.env.DOCUMENT_MAX_BYTES ?? "", 10);
  if (!Number.isInteger(configured) || configured <= 0) return DEFAULT_MAX_DOCUMENT_BYTES;
  return Math.min(configured, ABSOLUTE_MAX_DOCUMENT_BYTES);
}

export const documentCategorySchema = z.enum(["transcript", "certificate", "cv", "other"]);

export interface DetectedDocumentType {
  mimeType: string;
  extension: "pdf" | "docx" | "jpg" | "png";
}

const PDF: DetectedDocumentType = { mimeType: "application/pdf", extension: "pdf" };
const DOCX: DetectedDocumentType = {
  mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  extension: "docx",
};
const JPEG: DetectedDocumentType = { mimeType: "image/jpeg", extension: "jpg" };
const PNG: DetectedDocumentType = { mimeType: "image/png", extension: "png" };

function startsWith(buffer: Uint8Array, signature: number[], offset = 0) {
  if (buffer.length < offset + signature.length) return false;
  return signature.every((byte, index) => buffer[offset + index] === byte);
}

const PDF_SIGNATURE = [0x25, 0x50, 0x44, 0x46, 0x2d]; // %PDF-
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPEG_SIGNATURE = [0xff, 0xd8, 0xff];
const ZIP_SIGNATURE = [0x50, 0x4b, 0x03, 0x04]; // PK\x03\x04 (DOCX is a zip)
const OLE_SIGNATURE = [0xd0, 0xcf, 0x11, 0xe0]; // legacy .doc (rejected)

/**
 * Detects the real file type from magic bytes. Client-provided MIME types and
 * extensions are never trusted. DOCX must be a zip that contains the Word
 * document part; macro-enabled files (vbaProject.bin) are rejected.
 */
export function sniffDocumentType(buffer: Uint8Array): DetectedDocumentType | null {
  if (buffer.length === 0) return null;
  if (startsWith(buffer, PDF_SIGNATURE)) {
    const latin1 = Buffer.from(buffer.buffer, buffer.byteOffset, buffer.byteLength).toString("latin1");
    if (latin1.includes("%%EOF")) return PDF;
    return null;
  }
  if (startsWith(buffer, PNG_SIGNATURE)) {
    if (buffer.length < 16) return null;
    const bytes = Buffer.from(buffer.buffer, buffer.byteOffset, buffer.byteLength);
    if (bytes.readUInt32BE(8) !== 13 || bytes.toString("latin1", 12, 16) !== "IHDR") return null;
    return PNG;
  }
  if (startsWith(buffer, JPEG_SIGNATURE)) {
    if (buffer.length < 4) return null;
    let hasStartOfFrame = false;
    for (let index = 2; index + 1 < buffer.length; index += 1) {
      if (buffer[index] !== 0xff) continue;
      while (index < buffer.length && buffer[index] === 0xff) index += 1;
      const marker = buffer[index];
      if (marker >= 0xc0 && marker <= 0xc3) hasStartOfFrame = true;
      if (marker === 0xd9) return hasStartOfFrame ? JPEG : null;
    }
    return null;
  }
  if (startsWith(buffer, OLE_SIGNATURE)) return null;
  if (startsWith(buffer, ZIP_SIGNATURE)) {
    const bytes = Buffer.from(buffer.buffer, buffer.byteOffset, buffer.byteLength);
    let eocd = -1;
    for (let index = bytes.length - 22; index >= 0 && index >= bytes.length - 65557; index -= 1) {
      if (bytes.readUInt32LE(index) === 0x06054b50) { eocd = index; break; }
    }
    if (eocd < 0) return null;
    const entryCount = bytes.readUInt16LE(eocd + 10);
    const centralSize = bytes.readUInt32LE(eocd + 12);
    const centralOffset = bytes.readUInt32LE(eocd + 16);
    if (centralOffset + centralSize > bytes.length || entryCount === 0 || entryCount > 65535) return null;

    const names: string[] = [];
    let offset = centralOffset;
    for (let entry = 0; entry < entryCount; entry += 1) {
      if (offset + 46 > bytes.length || bytes.readUInt32LE(offset) !== 0x02014b50) return null;
      const flags = bytes.readUInt16LE(offset + 8);
      if ((flags & 0x0001) !== 0) return null;
      const nameLength = bytes.readUInt16LE(offset + 28);
      const extraLength = bytes.readUInt16LE(offset + 30);
      const commentLength = bytes.readUInt16LE(offset + 32);
      if (offset + 46 + nameLength > bytes.length) return null;
      names.push(bytes.toString("utf8", offset + 46, offset + 46 + nameLength).replace(/\\/g, "/"));
      offset += 46 + nameLength + extraLength + commentLength;
    }
    if (names.some((name) => name.toLowerCase().includes("vbaproject.bin"))) return null;
    if (!names.includes("[Content_Types].xml")) return null;
    if (!names.includes("word/document.xml")) return null;
    return DOCX;
  }
  return null;
}

export type DocumentValidation =
  | { ok: true; type: DetectedDocumentType }
  | { ok: false; error: string };

export function validateDocumentBuffer(buffer: Uint8Array, maxBytes = maxDocumentBytes()): DocumentValidation {
  if (buffer.length === 0) return { ok: false, error: "The selected file is empty." };
  if (buffer.length > maxBytes) {
    return { ok: false, error: `Documents must be ${Math.max(1, Math.floor(maxBytes / (1024 * 1024)))} MB or smaller.` };
  }
  const type = sniffDocumentType(buffer);
  if (!type) {
    return { ok: false, error: "Unsupported or invalid file. Upload a PDF, DOCX, JPEG or PNG." };
  }
  return { ok: true, type };
}

// ---------------------------------------------------------------------------
// Filenames
// ---------------------------------------------------------------------------

/** Keeps the original name as display metadata only: no path, no control chars. */
export function sanitizeOriginalFilename(name: string): string {
  const base = (name ?? "").split(/[\\/]/).pop() ?? "";
  const cleaned = base
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .replace(/[<>:"|?*]/g, "_")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^\.+/, "")
    .slice(0, 200);
  return cleaned || "document";
}

/** RFC 6266/5987 content-disposition with an ASCII fallback and UTF-8 name. */
export function contentDisposition(filename: string): string {
  const ascii = filename.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_") || "document";
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(filename)}`;
}

// ---------------------------------------------------------------------------
// Private storage
// ---------------------------------------------------------------------------

const STORAGE_FILENAME_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(pdf|docx|jpg|png)$/;

/** Private storage root; never inside public/. */
export function documentStorageDir() {
  const configured = process.env.DOCUMENT_STORAGE_DIR?.trim();
  const dir = configured ? resolve(configured) : join(process.cwd(), "storage", "documents");
  if (dir.split(sep).some((part) => part.toLowerCase() === "public")) {
    throw new Error("DOCUMENT_STORAGE_DIR must not be inside public/.");
  }
  return dir;
}

export function isSafeStorageFilename(name: string) {
  return STORAGE_FILENAME_PATTERN.test(name);
}

/** Resolves a stored path, refusing anything outside the private storage root. */
export function resolveStoredPath(storagePath: string) {
  if (!isSafeStorageFilename(storagePath)) {
    throw new Error("Invalid stored document path.");
  }
  const base = documentStorageDir();
  const resolved = resolve(base, storagePath);
  if (!resolved.startsWith(base + sep)) {
    throw new Error("Invalid stored document path.");
  }
  return resolved;
}

// ---------------------------------------------------------------------------
// Database access
// ---------------------------------------------------------------------------

interface DocumentRow {
  id: string;
  original_filename: string;
  category: DocumentCategory;
  mime_type: string;
  file_size: string | number;
  processing_status: DocumentProcessingStatus;
  created_at: Date | string;
  extraction_status?: "uploaded" | "processing" | "extracted" | "partial" | "failed";
  ocr_used?: boolean;
}

export function mapDocumentRow(row: DocumentRow): StudentDocument {
  return {
    id: String(row.id),
    originalFilename: row.original_filename,
    category: row.category,
    mimeType: row.mime_type,
    fileSize: Number(row.file_size),
    processingStatus: row.processing_status,
    createdAt: new Date(row.created_at).toISOString(),
    extractionStatus: row.extraction_status ?? "uploaded",
    ocrUsed: Boolean(row.ocr_used),
  };
}

export const DOCUMENT_COLUMNS =
  "id, original_filename, category, mime_type, file_size, processing_status, created_at";

export async function getStudentDocuments(userId: string): Promise<StudentDocument[]> {
  const result = await query<DocumentRow>(
    `SELECT sd.id, sd.original_filename, sd.category, sd.mime_type, sd.file_size,
            sd.processing_status, sd.created_at,
            CASE
              WHEN de.status = 'extracted' THEN 'extracted'
              WHEN de.status = 'partial' THEN 'extracted'
              WHEN de.status = 'failed' THEN 'failed'
              WHEN de.status = 'processing' THEN 'processing'
              ELSE 'uploaded'
            END AS extraction_status,
            COALESCE(de.ocr_used, false) AS ocr_used
     FROM student_documents sd
     LEFT JOIN document_extractions de ON de.document_id = sd.id
     WHERE sd.user_id = $1 ORDER BY sd.created_at DESC`,
    [userId],
  );
  return result.rows.map(mapDocumentRow);
}
