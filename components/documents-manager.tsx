"use client";

import { useRef, useState } from "react";
import { Download, FileSearch, FileText, Loader2, Trash2, Upload, X } from "lucide-react";
import { csrfFetch } from "@/lib/csrf-client";
import { formatDate } from "@/lib/utils";
import type { DocumentCategory, StudentDocument } from "@/lib/types";

const CATEGORIES: Array<{ value: DocumentCategory; label: string }> = [
  { value: "transcript", label: "Transcript" },
  { value: "certificate", label: "Certificate" },
  { value: "cv", label: "CV / Résumé" },
  { value: "other", label: "Other" },
];

const CATEGORY_LABELS: Record<DocumentCategory, string> = {
  transcript: "Transcript",
  certificate: "Certificate",
  cv: "CV / Résumé",
  other: "Other",
};

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function DocumentsManager({ initialDocuments }: { initialDocuments: StudentDocument[] }) {
  const [documents, setDocuments] = useState<StudentDocument[]>(initialDocuments);
  const [category, setCategory] = useState<DocumentCategory>("transcript");
  const [status, setStatus] = useState<"idle" | "uploading" | "deleting">("idle");
  const [message, setMessage] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [extractingId, setExtractingId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function upload(event: React.FormEvent) {
    event.preventDefault();
    const file = fileRef.current?.files?.[0];
    if (!file) {
      setMessage({ kind: "error", text: "Choose a document to upload first." });
      return;
    }
    setStatus("uploading");
    setMessage(null);
    try {
      const form = new FormData();
      form.set("file", file);
      form.set("category", category);
      const response = await csrfFetch("/api/documents", { method: "POST", body: form });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error ?? "Could not upload this document.");
      const document = data.document as StudentDocument;
      setDocuments((current) => {
        const rest = current.filter((item) => item.id !== document.id);
        return [document, ...rest];
      });
      if (fileRef.current) fileRef.current.value = "";
      setMessage({
        kind: "success",
        text: data.duplicate
          ? "This file was already in your library, so no second copy was stored."
          : `Uploaded “${document.originalFilename}”.`,
      });
    } catch (error) {
      setMessage({ kind: "error", text: error instanceof Error ? error.message : "Could not upload this document." });
    } finally {
      setStatus("idle");
    }
  }

  async function remove(document: StudentDocument) {
    if (!window.confirm(`Delete “${document.originalFilename}”? This removes the file permanently.`)) return;
    setDeletingId(document.id);
    setMessage(null);
    try {
      const response = await csrfFetch(`/api/documents/${document.id}`, { method: "DELETE" });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error ?? "Could not delete this document.");
      setDocuments((current) => current.filter((item) => item.id !== document.id));
      setMessage({ kind: "success", text: `Deleted “${document.originalFilename}”.` });
    } catch (error) {
      setMessage({ kind: "error", text: error instanceof Error ? error.message : "Could not delete this document." });
    } finally {
      setDeletingId(null);
    }
  }

  async function extract(document: StudentDocument) {
    setExtractingId(document.id);
    setMessage(null);
    try {
      const response = await csrfFetch(`/api/documents/${document.id}/extract`, { method: "POST" });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error ?? "Could not extract this document.");
      setDocuments((current) =>
        current.map((item) =>
          item.id === document.id
            ? { ...item, extractionStatus: "extracted", ocrUsed: data.extraction.ocrUsed }
            : item,
        ),
      );
      setMessage({
        kind: "success",
        text: data.extraction.ocrUsed ? "Extraction completed using OCR." : "Text extraction completed.",
      });
    } catch (error) {
      setDocuments((current) =>
        current.map((item) => item.id === document.id ? { ...item, extractionStatus: "failed" } : item),
      );
      setMessage({ kind: "error", text: error instanceof Error ? error.message : "Could not extract this document." });
    } finally {
      setExtractingId(null);
    }
  }

  const busy = status !== "idle";

  return (
    <div className="space-y-5">
      <form onSubmit={upload} className="card space-y-4 p-5 sm:p-6">
        <div className="grid gap-4 sm:grid-cols-[1fr_auto_auto] sm:items-end">
          <div>
            <label htmlFor="document-file" className="label">
              Document file
            </label>
            <input
              ref={fileRef}
              id="document-file"
              type="file"
              accept=".pdf,.docx,.jpg,.jpeg,.png,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/jpeg,image/png"
              disabled={busy}
              className="input file:mr-3 file:rounded-full file:border-0 file:bg-forest-soft file:px-3 file:py-1.5 file:text-[12px] file:font-semibold file:text-forest"
            />
          </div>
          <div>
            <label htmlFor="document-category" className="label">
              Category
            </label>
            <select
              id="document-category"
              value={category}
              onChange={(event) => setCategory(event.target.value as DocumentCategory)}
              disabled={busy}
              className="select"
            >
              {CATEGORIES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" disabled={busy} className="btn-primary sm:mb-0.5">
            {status === "uploading" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            {status === "uploading" ? "Uploading…" : "Upload"}
          </button>
        </div>
        <p className="text-[11px] leading-relaxed text-muted">
          PDF, DOCX, JPEG or PNG · up to 10 MB · stored privately and visible only to you.
        </p>
        {message ? (
          <div
            role="status"
            className={
              message.kind === "success"
                ? "flex items-start gap-2 rounded-xl border border-forest/15 bg-forest-soft px-4 py-3 text-[12px] text-forest"
                : "flex items-start gap-2 rounded-xl border border-danger/20 bg-danger-soft px-4 py-3 text-[12px] text-danger"
            }
          >
            <span className="flex-1">{message.text}</span>
            <button type="button" onClick={() => setMessage(null)} aria-label="Dismiss message" className="shrink-0 opacity-70 hover:opacity-100">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : null}
      </form>

      {documents.length === 0 ? (
        <div className="card flex flex-col items-center p-14 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-soft text-teal">
            <FileText className="h-6 w-6" />
          </span>
          <h2 className="mt-4 font-display text-lg font-bold text-charcoal">No documents yet</h2>
          <p className="mt-1 max-w-sm text-[13px] leading-relaxed text-muted">
            Upload your transcript, certificates or CV above. They stay private to your account.
          </p>
        </div>
      ) : (
        <div className="card divide-y divide-line/70">
          {documents.map((document) => (
            <div key={document.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
              <div className="flex min-w-0 items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-forest-soft text-forest">
                  <FileText className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold text-charcoal">{document.originalFilename}</p>
                  <p className="mt-0.5 text-[11px] text-muted">
                    {CATEGORY_LABELS[document.category]} · {formatBytes(document.fileSize)} · {formatDate(document.createdAt)}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className="chip text-[10px] capitalize">{document.processingStatus}</span>
                <button
                  type="button"
                  onClick={() => extract(document)}
                  disabled={extractingId !== null || deletingId !== null}
                  className="btn-secondary btn-sm"
                  title={`Extract text from ${document.originalFilename}`}
                >
                  {extractingId === document.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileSearch className="h-3.5 w-3.5" />}
                  Extract
                </button>
                <a
                  href={`/api/documents/${document.id}/download`}
                  className="btn-secondary btn-sm"
                  title={`Download ${document.originalFilename}`}
                >
                  <Download className="h-3.5 w-3.5" /> Download
                </a>
                <button
                  type="button"
                  onClick={() => remove(document)}
                  disabled={deletingId !== null}
                  className="btn-secondary btn-sm text-danger hover:border-danger/30 hover:bg-danger-soft"
                  title={`Delete ${document.originalFilename}`}
                >
                  {deletingId === document.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
