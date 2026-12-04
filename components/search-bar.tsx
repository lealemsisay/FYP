"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import { cn } from "@/lib/utils";

export function SearchBar({
  initialQuery = "",
  placeholder = "Describe the scholarship you are looking for...",
  compact = false,
  className,
}: {
  initialQuery?: string;
  placeholder?: string;
  compact?: boolean;
  className?: string;
}) {
  const [query, setQuery] = useState(initialQuery);
  const router = useRouter();

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    router.push(`/search${params.size ? `?${params.toString()}` : ""}`);
  }

  return (
    <form onSubmit={submit} className={cn("relative", className)}>
      <Search className="pointer-events-none absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-forest/60" />
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={placeholder}
        className={cn(
          "w-full rounded-full border border-line bg-white pl-12 pr-32 text-sm text-charcoal shadow-soft outline-none transition placeholder:text-muted/60 focus:border-forest/40 focus:ring-4 focus:ring-forest/10",
          compact ? "py-3" : "py-4",
        )}
      />
      <button
        type="submit"
        className={cn(
          "absolute right-1.5 top-1/2 inline-flex -translate-y-1/2 items-center gap-1.5 rounded-full bg-forest font-semibold text-white transition hover:bg-forest-dark",
          compact ? "px-4 py-2 text-[12px]" : "px-5 py-2.5 text-[13px]",
        )}
      >
        Search <ArrowRight className="h-3.5 w-3.5" />
      </button>
    </form>
  );
}
