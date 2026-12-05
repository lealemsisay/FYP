"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, RotateCcw, Search, Trash2 } from "lucide-react";
import { formatDate } from "@/lib/utils";
import { csrfFetch } from "@/lib/csrf-client";

interface HistoryItem {
  id: string;
  query: string;
  filters: Record<string, string>;
  resultCount: number;
  createdAt: string;
}

function searchHref(item: HistoryItem) {
  const params = new URLSearchParams();
  if (item.query) params.set("q", item.query);
  for (const key of ["level", "destination", "field", "deadline", "funding"]) {
    const value = item.filters?.[key];
    if (value) params.set(key, value);
  }
  return `/search${params.size ? `?${params.toString()}` : ""}`;
}

export function HistoryList({ history }: { history: HistoryItem[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function remove(id?: string) {
    if (id && !window.confirm("Remove this search from your history?")) return;
    if (!id && !window.confirm("Clear your entire search history? This cannot be undone.")) return;
    setBusy(id ?? "all");
    setError("");
    try {
      const response = await csrfFetch(`/api/history${id ? `?id=${id}` : ""}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Could not update your history.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update your history.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[12px] font-semibold text-muted">
          {history.length} saved {history.length === 1 ? "search" : "searches"}
        </p>
        <button
          type="button"
          onClick={() => remove()}
          disabled={busy !== null}
          className="btn-secondary btn-sm text-danger hover:border-danger/30 hover:bg-danger-soft"
        >
          {busy === "all" ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Trash2 className="h-3.5 w-3.5" />
          )}
          Clear history
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-danger/20 bg-danger-soft px-4 py-3 text-[12px] text-danger">
          {error}
        </div>
      )}

      <div className="card divide-y divide-line/70 overflow-hidden">
        {history.map((item) => {
          const activeFilters = Object.entries(item.filters ?? {}).filter(
            ([key, value]) => value && key !== "q",
          );
          return (
            <div
              key={item.id}
              className="flex flex-col gap-3 p-4 transition hover:bg-cream/40 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-forest-soft text-forest">
                  <Search className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold text-charcoal">
                    {item.query || "Filtered browse"}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    {activeFilters.map(([key, value]) => (
                      <span key={key} className="chip">
                        {key === "deadline" ? `${value} days` : value}
                      </span>
                    ))}
                    <span className="text-[10px] text-muted">
                      {item.resultCount} {item.resultCount === 1 ? "result" : "results"} ·{" "}
                      {formatDate(item.createdAt)}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2 sm:pl-4">
                <Link href={searchHref(item)} className="btn-secondary btn-sm">
                  <RotateCcw className="h-3.5 w-3.5" /> Run again
                </Link>
                <button
                  type="button"
                  onClick={() => remove(item.id)}
                  disabled={busy !== null}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-muted transition hover:bg-danger-soft hover:text-danger"
                  aria-label="Remove search"
                >
                  {busy === item.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
