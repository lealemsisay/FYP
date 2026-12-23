"use client";

import { useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Filter, Loader2, RotateCcw, Search, SlidersHorizontal, X } from "lucide-react";
import { cn } from "@/lib/utils";

const LEVELS = ["Undergraduate", "Masters", "PhD", "Diploma", "Postdoctoral"];
const FUNDING = ["Fully funded", "Partial funding", "Tuition waiver", "Tuition + stipend"];
const DEADLINES = [
  { value: "", label: "Any deadline" },
  { value: "30", label: "Next 30 days" },
  { value: "60", label: "Next 60 days" },
  { value: "90", label: "Next 90 days" },
  { value: "180", label: "Next 6 months" },
  { value: "365", label: "Next 12 months" },
];

export function SearchFilters({
  destinations,
  fields,
  total,
  className,
}: {
  destinations: string[];
  fields: string[];
  total?: number;
  className?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [mobileOpen, setMobileOpen] = useState(false);

  // Keep the input in sync when the URL changes (React's "adjusting state
  // during render" pattern) instead of calling setState from an effect.
  const [lastParamQuery, setLastParamQuery] = useState(params.get("q") ?? "");
  const paramQuery = params.get("q") ?? "";
  if (paramQuery !== lastParamQuery) {
    setLastParamQuery(paramQuery);
    setQuery(paramQuery);
  }

  function update(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    setMobileOpen(false);
    startTransition(() => {
      router.push(`${pathname}${next.size ? `?${next.toString()}` : ""}`);
    });
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const next = new URLSearchParams(params.toString());
    if (query.trim()) next.set("q", query.trim());
    else next.delete("q");
    router.push(`${pathname}${next.size ? `?${next.toString()}` : ""}`);
  }

  const active = [
    { key: "q", label: "Query", value: params.get("q") ?? "" },
    { key: "level", label: "Level", value: params.get("level") ?? "" },
    { key: "destination", label: "Destination", value: params.get("destination") ?? "" },
    { key: "field", label: "Field", value: params.get("field") ?? "" },
    { key: "funding", label: "Funding", value: params.get("funding") ?? "" },
    { key: "deadline", label: "Deadline", value: params.get("deadline") ?? "" },
  ].filter((item) => item.value);

  const body = (
    <div className="space-y-5">
      <div>
        <label htmlFor="search-query" className="label">
          Keywords or a full sentence
        </label>
        <form onSubmit={submit} className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            id="search-query"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="e.g. fully funded AI master's in Germany"
            className="input pl-10 pr-20"
          />
          <button
            type="submit"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg bg-forest px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-forest-dark"
          >
            Go
          </button>
        </form>
      </div>

      <div>
        <span className="label">Study level</span>
        <div className="flex flex-wrap gap-1.5">
          {LEVELS.map((level) => {
            const selected = params.get("level") === level;
            return (
              <button
                key={level}
                type="button"
                onClick={() => update("level", selected ? "" : level)}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-[11px] font-semibold transition",
                  selected
                    ? "border-forest bg-forest text-white"
                    : "border-line bg-white text-muted hover:border-forest/30 hover:text-forest",
                )}
              >
                {level}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label htmlFor="filter-destination" className="label">
          Destination
        </label>
        <select
          id="filter-destination"
          className="select"
          value={params.get("destination") ?? ""}
          onChange={(event) => update("destination", event.target.value)}
        >
          <option value="">All destinations</option>
          {destinations.map((destination) => (
            <option key={destination} value={destination}>
              {destination}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="filter-field" className="label">
          Field of study
        </label>
        <select
          id="filter-field"
          className="select"
          value={params.get("field") ?? ""}
          onChange={(event) => update("field", event.target.value)}
        >
          <option value="">All fields</option>
          {fields.map((field) => (
            <option key={field} value={field}>
              {field}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="filter-funding" className="label">
            Funding
          </label>
          <select
            id="filter-funding"
            className="select"
            value={params.get("funding") ?? ""}
            onChange={(event) => update("funding", event.target.value)}
          >
            <option value="">Any funding</option>
            {FUNDING.map((funding) => (
              <option key={funding} value={funding}>
                {funding}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="filter-deadline" className="label">
            Deadline
          </label>
          <select
            id="filter-deadline"
            className="select"
            value={params.get("deadline") ?? ""}
            onChange={(event) => update("deadline", event.target.value)}
          >
            {DEADLINES.map((deadline) => (
              <option key={deadline.value} value={deadline.value}>
                {deadline.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {active.length > 0 && (
        <div className="rounded-xl bg-cream/70 p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
              Active filters
            </span>
            <button
              type="button"
              onClick={() => router.push(pathname)}
              className="inline-flex items-center gap-1 text-[10px] font-bold text-gold hover:underline"
            >
              <RotateCcw className="h-3 w-3" /> Reset
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {active.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => update(item.key, "")}
                className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-2.5 py-1 text-[10px] font-semibold text-charcoal transition hover:border-danger/30 hover:text-danger"
              >
                {item.key === "deadline" ? `${item.value} days` : item.value}
                <X className="h-3 w-3" />
              </button>
            ))}
          </div>
        </div>
      )}

      {pending && (
        <p className="flex items-center gap-1.5 text-[11px] font-semibold text-forest">
          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Updating results…
        </p>
      )}
    </div>
  );

  return (
    <div className={className}>
      <div className="mb-3 flex items-center justify-between lg:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen((value) => !value)}
          className="btn-secondary btn-sm"
        >
          <SlidersHorizontal className="h-4 w-4" /> Filters
          {active.length > 0 && (
            <span className="rounded-full bg-forest px-1.5 text-[10px] text-white">{active.length}</span>
          )}
        </button>
        {typeof total === "number" && (
          <span className="text-[11px] font-semibold text-muted">{total} results</span>
        )}
      </div>
      <div
        className={cn(
          "card p-5 lg:sticky lg:top-[86px] lg:block",
          mobileOpen ? "block" : "hidden",
        )}
      >
        <div className="mb-4 hidden items-center gap-2 lg:flex">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-forest-soft text-forest">
            <Filter className="h-4 w-4" />
          </span>
          <div>
            <p className="font-display text-sm font-bold text-charcoal">Refine your search</p>
            <p className="text-[10px] text-muted">Combine filters to narrow opportunities</p>
          </div>
        </div>
        {body}
      </div>
    </div>
  );
}
