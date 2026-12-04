import Link from "next/link";
import { BrainCircuit, Compass, SearchX, Sparkles, WandSparkles } from "lucide-react";
import { requireStudent } from "@/lib/auth";
import { searchScholarships } from "@/lib/search";
import {
  getBookmarkedScholarships,
  getProfile,
  getScholarshipOptions,
} from "@/lib/scholarships";
import { SearchFilters } from "@/components/search-filters";
import { ScholarshipCard } from "@/components/scholarship-card";

export const metadata = { title: "Search scholarships" };
export const dynamic = "force-dynamic";

const popular = [
  "Fully funded AI master's in Germany",
  "Women in STEM PhD scholarship",
  "Public health master's in the UK",
  "Scholarships for Ethiopian students in Canada",
  "Development studies in Europe",
];

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await requireStudent("/search");
  const raw = await searchParams;
  const get = (key: string) => {
    const value = raw[key];
    return typeof value === "string" ? value : "";
  };
  const filters = {
    q: get("q"),
    level: get("level"),
    destination: get("destination"),
    field: get("field"),
    deadline: get("deadline"),
    funding: get("funding"),
  };

  const [profile, options, bookmarks] = await Promise.all([
    getProfile(session.userId),
    getScholarshipOptions(),
    getBookmarkedScholarships(session.userId),
  ]);
  const bookmarkedIds = new Set(bookmarks.map((item) => item.scholarship.id));

  let response;
  try {
    response = await searchScholarships({
      userId: session.userId,
      profile,
      filters,
      limit: 24,
    });
  } catch (error) {
    console.error("search page failed", error);
    response = null;
  }

  const hasExplicitFilter = Object.values(filters).some(Boolean);
  const showMatch = Boolean(response?.semantic) || Boolean(filters.q);

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-2xl bg-forest p-6 text-cream shadow-lift sm:p-8">
        <div className="pattern-dots absolute inset-0 opacity-40" />
        <div className="absolute -right-16 -top-24 h-56 w-56 rounded-full border border-cream/10" />
        <div className="relative">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-cream/20 bg-cream/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-cream/80">
            <BrainCircuit className="h-3 w-3 text-teal" /> Semantic discovery
          </span>
          <h1 className="mt-4 max-w-2xl font-display text-2xl font-extrabold leading-tight sm:text-3xl">
            Search the way you think, not the way a database stores.
          </h1>
          <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-cream/70">
            Describe your goal in plain language. Edlegna matches the meaning of your words against
            scholarship descriptions, then ranks the results together with your profile preferences.
          </p>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[290px_1fr]">
        <SearchFilters
          destinations={options.destinations}
          fields={options.fields}
          total={response?.total}
        />

        <section>
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="flex items-center gap-2 font-display text-xl font-extrabold text-charcoal">
                {filters.q ? `Results for “${filters.q}”` : hasExplicitFilter ? "Filtered results" : "Browse opportunities"}
                <Sparkles className="h-4 w-4 text-gold" />
              </h2>
              <p className="mt-1 text-[12px] text-muted">
                {response
                  ? `${response.total} ${response.total === 1 ? "scholarship" : "scholarships"} found${
                      response.tookMs ? ` in ${response.tookMs} ms` : ""
                    }`
                  : "Search is temporarily unavailable."}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {response?.semantic ? (
                <span className="chip-green">
                  <BrainCircuit className="h-3 w-3" /> AI semantic ranking
                </span>
              ) : filters.q ? (
                <span className="chip-warning">
                  <WandSparkles className="h-3 w-3" /> Keyword fallback
                </span>
              ) : (
                <span className="chip">
                  <Compass className="h-3 w-3" /> Curated catalogue
                </span>
              )}
            </div>
          </div>

          {response?.notice && (
            <div className="mb-4 rounded-xl border border-warning/20 bg-warning-soft px-4 py-3 text-[11px] leading-relaxed text-warning">
              {response.notice}
            </div>
          )}

          {!hasExplicitFilter && (
            <div className="mb-5 rounded-xl border border-line bg-white p-4">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
                Try a search
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {popular.map((item) => (
                  <Link
                    key={item}
                    href={`/search?q=${encodeURIComponent(item)}`}
                    className="rounded-full border border-line bg-cream/60 px-3 py-1.5 text-[11px] font-semibold text-charcoal/80 transition hover:border-forest/30 hover:bg-forest-soft hover:text-forest"
                  >
                    {item}
                  </Link>
                ))}
              </div>
            </div>
          )}

          {!response ? (
            <div className="card flex flex-col items-center p-12 text-center">
              <SearchX className="h-9 w-9 text-muted/40" />
              <p className="mt-3 font-display text-base font-bold text-charcoal">
                Search is temporarily unavailable
              </p>
              <p className="mt-1 max-w-sm text-[12px] text-muted">
                Please refresh the page or try again in a moment. Your filters have been kept.
              </p>
            </div>
          ) : response.results.length === 0 ? (
            <div className="card flex flex-col items-center p-12 text-center">
              <Compass className="h-9 w-9 text-muted/40" />
              <p className="mt-3 font-display text-base font-bold text-charcoal">
                No scholarships match these filters
              </p>
              <p className="mt-1 max-w-sm text-[12px] text-muted">
                Try a broader phrase, remove a filter, or browse all opportunities.
              </p>
              <Link href="/search" className="btn-primary btn-sm mt-4">
                Clear filters
              </Link>
            </div>
          ) : (
            <div className="grid gap-4 xl:grid-cols-2">
              {response.results.map((result) => (
                <ScholarshipCard
                  key={result.scholarship.id}
                  scholarship={result.scholarship}
                  matchScore={showMatch ? result.score : undefined}
                  eligibility={result.eligibility}
                  reasons={result.matchReasons}
                  bookmarked={bookmarkedIds.has(result.scholarship.id)}
                  showBookmark
                />
              ))}
            </div>
          )}

          <p className="mt-6 text-center text-[10px] leading-relaxed text-muted/70">
            Match scores describe how closely an opportunity relates to your profile and search. They are
            not a prediction of the selection decision. Always verify eligibility with the provider.
          </p>
        </section>
      </div>
    </div>
  );
}
