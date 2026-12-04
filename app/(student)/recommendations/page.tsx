import Link from "next/link";
import {
  ArrowRight,
  BrainCircuit,
  Info,
  Sparkles,
  Target,
  UserRound,
} from "lucide-react";
import { requireStudent } from "@/lib/auth";
import { recommendForUser } from "@/lib/search";
import { getBookmarkedScholarships, getProfile } from "@/lib/scholarships";
import { profileCompleteness } from "@/lib/eligibility";
import { ScholarshipCard } from "@/components/scholarship-card";
import type { SearchResponse } from "@/lib/types";

export const metadata = { title: "Recommended for you" };
export const dynamic = "force-dynamic";

export default async function RecommendationsPage() {
  const session = await requireStudent("/recommendations");
  const [profile, bookmarks] = await Promise.all([
    getProfile(session.userId),
    getBookmarkedScholarships(session.userId),
  ]);
  const bookmarkedIds = new Set(bookmarks.map((item) => item.scholarship.id));

  let response: SearchResponse | null = null;
  try {
    response = await recommendForUser(session.userId, 18);
  } catch (error) {
    console.error("recommendations page failed", error);
  }

  const completeness = profileCompleteness(profile);
  const hasProfileSignal = Boolean(
    profile &&
      (profile.fieldOfStudy ||
        profile.academicLevel ||
        profile.scholarshipInterests.length ||
        profile.preferredDestinations.length),
  );

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-forest">
            Personalised discovery
          </p>
          <h1 className="mt-2 flex items-center gap-2 font-display text-3xl font-extrabold tracking-tight text-charcoal">
            Recommended for you <Sparkles className="h-5 w-5 text-gold" />
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            Ranked by the meaning of your profile and goals. Eligibility is evaluated separately — a high
            match never guarantees an award.
          </p>
        </div>
        <Link href="/search" className="btn-primary shrink-0">
          <BrainCircuit className="h-4 w-4" /> Search in your own words
        </Link>
      </section>

      {!hasProfileSignal && (
        <div className="flex flex-col gap-3 rounded-2xl border border-gold/20 bg-gold-soft/60 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-gold">
              <UserRound className="h-5 w-5" />
            </span>
            <div>
              <p className="font-display text-sm font-bold text-charcoal">
                Your recommendations are still generic
              </p>
              <p className="mt-1 text-[12px] leading-relaxed text-charcoal/70">
                Add your field, level, destinations and interests so Edlegna can rank opportunities around
                your goals. Your profile is {completeness}% complete.
              </p>
            </div>
          </div>
          <Link href="/profile" className="btn-secondary btn-sm shrink-0">
            Improve profile <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {response?.notice && (
        <div className="rounded-xl border border-warning/20 bg-warning-soft px-4 py-3 text-[12px] leading-relaxed text-warning">
          {response.notice}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
        <div>
          {response && response.results.length > 0 ? (
            <>
              <div className="mb-3 flex items-center justify-between">
                <p className="text-[12px] font-semibold text-muted">
                  {response.results.length} opportunities ranked for you
                </p>
                <span className={response.semantic ? "chip-green" : "chip-warning"}>
                  {response.semantic ? "Semantic ranking active" : "Keyword fallback"}
                </span>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {response.results.map((result) => (
                  <ScholarshipCard
                    key={result.scholarship.id}
                    scholarship={result.scholarship}
                    matchScore={result.score}
                    eligibility={result.eligibility}
                    reasons={result.matchReasons}
                    bookmarked={bookmarkedIds.has(result.scholarship.id)}
                    showBookmark
                  />
                ))}
              </div>
            </>
          ) : (
            <div className="card flex flex-col items-center p-12 text-center">
              <Sparkles className="h-9 w-9 text-forest/40" />
              <p className="mt-3 font-display text-base font-bold text-charcoal">
                Recommendations are temporarily unavailable
              </p>
              <p className="mt-1 max-w-sm text-[12px] text-muted">
                This usually means the semantic service is starting up. You can still browse all
                opportunities.
              </p>
              <Link href="/search" className="btn-primary btn-sm mt-4">
                Browse scholarships
              </Link>
            </div>
          )}
        </div>

        <aside className="space-y-4">
          <div className="card p-5">
            <h2 className="flex items-center gap-2 font-display text-sm font-bold text-charcoal">
              <Target className="h-4 w-4 text-forest" /> How the ranking works
            </h2>
            <div className="mt-3 space-y-3 text-[11px] leading-relaxed text-muted">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-charcoal">Semantic relevance</span>
                  <span className="font-bold text-forest">74%</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-cream-deep">
                  <div className="h-full w-[74%] rounded-full bg-forest" />
                </div>
                <p className="mt-1">
                  Sentence Transformer similarity between your profile query and each scholarship
                  description.
                </p>
              </div>
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-charcoal">Profile preferences</span>
                  <span className="font-bold text-gold">26%</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-cream-deep">
                  <div className="h-full w-[26%] rounded-full bg-gold" />
                </div>
                <p className="mt-1">
                  Field, study level, destination and stated interests add a small, explainable boost.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-line bg-cream/60 p-5">
            <p className="flex items-center gap-2 text-[11px] font-bold text-charcoal">
              <Info className="h-3.5 w-3.5 text-forest" /> Separate from eligibility
            </p>
            <p className="mt-2 text-[11px] leading-relaxed text-muted">
              The match percentage is a discovery aid. Eligibility is calculated by a rule engine against
              your profile and never changes the AI ranking.
            </p>
          </div>

          <Link
            href="/profile"
            className="group flex items-center justify-between rounded-2xl border border-forest/15 bg-forest-soft p-5 transition hover:border-forest/30"
          >
            <div>
              <p className="font-display text-sm font-bold text-forest">Sharpen your matches</p>
              <p className="mt-0.5 text-[11px] text-forest/70">Update your profile preferences</p>
            </div>
            <ArrowRight className="h-4 w-4 text-forest transition group-hover:translate-x-0.5" />
          </Link>
        </aside>
      </div>
    </div>
  );
}
