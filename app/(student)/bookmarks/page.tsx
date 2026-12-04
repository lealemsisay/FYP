import Link from "next/link";
import { ArrowRight, Bookmark, Compass } from "lucide-react";
import { requireStudent } from "@/lib/auth";
import {
  getBookmarkedScholarships,
  getProfile,
  getRequirementsForScholarships,
} from "@/lib/scholarships";
import { evaluateEligibility } from "@/lib/eligibility";
import { ScholarshipCard } from "@/components/scholarship-card";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Saved scholarships" };
export const dynamic = "force-dynamic";

export default async function BookmarksPage() {
  const session = await requireStudent("/bookmarks");
  const [items, profile] = await Promise.all([
    getBookmarkedScholarships(session.userId),
    getProfile(session.userId),
  ]);
  const requirements = await getRequirementsForScholarships(
    items.map((item) => item.scholarship.id),
  );

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-forest">Your library</p>
          <h1 className="mt-2 flex items-center gap-2 font-display text-3xl font-extrabold tracking-tight text-charcoal">
            Saved scholarships <Bookmark className="h-5 w-5 text-gold" />
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            A shortlist of opportunities worth a second look. Eligibility is recalculated every time you
            open this page.
          </p>
        </div>
        <Link href="/search" className="btn-primary shrink-0">
          <Compass className="h-4 w-4" /> Find more
        </Link>
      </section>

      {items.length === 0 ? (
        <div className="card flex flex-col items-center p-14 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-forest-soft text-forest">
            <Bookmark className="h-6 w-6" />
          </span>
          <h2 className="mt-4 font-display text-lg font-bold text-charcoal">Nothing saved yet</h2>
          <p className="mt-1 max-w-sm text-[13px] leading-relaxed text-muted">
            Tap the bookmark icon on any scholarship to keep it here. Saved opportunities appear with
            their eligibility status and deadline.
          </p>
          <div className="mt-5 flex gap-2">
            <Link href="/search" className="btn-primary btn-sm">
              Browse scholarships <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link href="/recommendations" className="btn-secondary btn-sm">
              See recommendations
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between">
            <p className="text-[12px] font-semibold text-muted">
              {items.length} saved {items.length === 1 ? "scholarship" : "scholarships"}
            </p>
            <span className="chip">
              Sorted by most recently saved
            </span>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {items.map(({ scholarship, savedAt }) => {
              const summary = evaluateEligibility(
                profile,
                requirements.get(scholarship.id) ?? [],
              );
              return (
                <div key={scholarship.id} className="flex flex-col gap-2">
                  <ScholarshipCard
                    scholarship={scholarship}
                    eligibility={requirements.get(scholarship.id)?.length ? summary : null}
                    bookmarked
                    showBookmark
                  />
                  <p className="px-1 text-[10px] text-muted/70">
                    Saved {formatDate(savedAt)}
                  </p>
                </div>
              );
            })}
          </div>
        </>
      )}

      <p className="text-center text-[10px] text-muted/70">
        Eligibility results are guidance only. Confirm final requirements with the official provider.
      </p>
    </div>
  );
}
