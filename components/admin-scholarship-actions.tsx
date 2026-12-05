"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { csrfFetch } from "@/lib/csrf-client";
import { Loader2, PowerOff } from "lucide-react";

export function DeactivateScholarshipButton({
  scholarshipId,
  title,
  status,
  compact = false,
}: {
  scholarshipId: string;
  title: string;
  status: string;
  compact?: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (status !== "active") return null;

  async function deactivate() {
    if (
      !window.confirm(
        `Deactivate “${title}”? It will be hidden from students, but existing bookmarks and data are kept.`,
      )
    ) {
      return;
    }
    setLoading(true);
    setError("");
    try {
      const response = await csrfFetch(`/api/scholarships/${scholarshipId}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not deactivate this scholarship.");
      router.refresh();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not deactivate this scholarship.";
      setError(message);
      window.alert(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={deactivate}
      disabled={loading}
      title={error || "Deactivate scholarship"}
      className={
        compact
          ? "flex h-8 w-8 items-center justify-center rounded-full text-muted transition hover:bg-danger-soft hover:text-danger"
          : "btn-secondary btn-sm text-danger hover:border-danger/30 hover:bg-danger-soft"
      }
    >
      {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <PowerOff className="h-3.5 w-3.5" />}
      {!compact && (loading ? "Deactivating…" : "Deactivate")}
    </button>
  );
}
