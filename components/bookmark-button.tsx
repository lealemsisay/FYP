"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bookmark, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { csrfFetch } from "@/lib/csrf-client";

export function BookmarkButton({
  scholarshipId,
  initialBookmarked,
  variant = "icon",
  className,
}: {
  scholarshipId: string;
  initialBookmarked: boolean;
  variant?: "icon" | "button";
  className?: string;
}) {
  const [bookmarked, setBookmarked] = useState(initialBookmarked);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  async function toggle() {
    setLoading(true);
    setError("");
    try {
      const response = await csrfFetch("/api/bookmarks", {
        method: bookmarked ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scholarshipId }),
      });
      const data = await response.json();
      if (!response.ok) {
        if (response.status === 401) {
          router.push(`/login?next=/scholarships/${scholarshipId}`);
          return;
        }
        throw new Error(data.error ?? "Could not update bookmark.");
      }
      setBookmarked(Boolean(data.bookmarked));
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update bookmark.");
    } finally {
      setLoading(false);
    }
  }

  if (variant === "button") {
    return (
      <button
        type="button"
        onClick={toggle}
        disabled={loading}
        title={error || undefined}
        className={cn(
          bookmarked
            ? "btn border border-forest/20 bg-forest-soft text-forest hover:bg-forest/15"
            : "btn-secondary",
          className,
        )}
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Bookmark className={cn("h-4 w-4", bookmarked && "fill-forest")} />
        )}
        {bookmarked ? "Saved" : "Save scholarship"}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={loading}
      aria-label={bookmarked ? "Remove bookmark" : "Save scholarship"}
      title={error || (bookmarked ? "Remove bookmark" : "Save scholarship")}
      className={cn(
        "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition",
        bookmarked
          ? "border-forest/20 bg-forest-soft text-forest"
          : "border-line bg-white text-muted hover:border-forest/30 hover:text-forest",
        className,
      )}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Bookmark className={cn("h-4 w-4", bookmarked && "fill-forest")} />
      )}
    </button>
  );
}
