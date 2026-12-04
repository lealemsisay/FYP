import Link from "next/link";
import { ArrowUpRight, CalendarDays, GraduationCap, MapPin, Sparkles } from "lucide-react";
import type { EligibilitySummary, Scholarship } from "@/lib/types";
import { cn, deadlineLabel, formatDate } from "@/lib/utils";
import { BookmarkButton } from "@/components/bookmark-button";
import { EligibilityBadge } from "@/components/eligibility-badge";

function MatchRing({ score }: { score: number }) {
  const radius = 19;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.max(0, Math.min(100, score)) / 100) * circumference;
  return (
    <div className="relative flex h-12 w-12 items-center justify-center">
      <svg viewBox="0 0 48 48" className="h-12 w-12 -rotate-90 text-forest">
        <circle cx="24" cy="24" r={radius} fill="none" stroke="var(--color-line)" strokeWidth="4" />
        <circle
          cx="24"
          cy="24"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <span className="absolute font-display text-[11px] font-extrabold text-forest">{score}%</span>
    </div>
  );
}

export function ScholarshipCard({
  scholarship,
  matchScore,
  eligibility,
  reasons,
  bookmarked,
  showBookmark = false,
  className,
}: {
  scholarship: Scholarship;
  matchScore?: number;
  eligibility?: EligibilitySummary | null;
  reasons?: string[];
  bookmarked?: boolean;
  showBookmark?: boolean;
  className?: string;
}) {
  const days = deadlineLabel(scholarship.applicationDeadline);
  const urgent = days.includes("day") && !days.includes("days left") ? true : days.split(" ")[0] === "0";
  return (
    <article
      className={cn(
        "group relative flex h-full flex-col rounded-2xl border border-line bg-white p-5 shadow-soft transition duration-300 hover:-translate-y-1 hover:border-forest/25 hover:shadow-lift",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-forest-soft font-display text-xs font-extrabold text-forest">
            {scholarship.provider.slice(0, 2).toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="truncate text-[11px] font-semibold uppercase tracking-wide text-muted">
              {scholarship.provider}
            </p>
            <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted">
              <MapPin className="h-3 w-3" />
              {scholarship.studyDestination}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {typeof matchScore === "number" && <MatchRing score={matchScore} />}
          {showBookmark && (
            <BookmarkButton
              scholarshipId={scholarship.id}
              initialBookmarked={Boolean(bookmarked)}
            />
          )}
        </div>
      </div>

      <Link href={`/scholarships/${scholarship.id}`} className="mt-4 block">
        <h3 className="line-clamp-2 font-display text-[17px] font-bold leading-snug text-charcoal transition group-hover:text-forest">
          {scholarship.title}
        </h3>
        <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-muted">{scholarship.summary}</p>
      </Link>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {scholarship.studyLevels.slice(0, 2).map((level) => (
          <span key={level} className="chip">
            <GraduationCap className="h-3 w-3" /> {level}
          </span>
        ))}
        <span className="chip">{scholarship.fundingType}</span>
      </div>

      {reasons && reasons.length > 0 && (
        <div className="mt-3 space-y-1">
          {reasons.slice(0, 2).map((reason) => (
            <p key={reason} className="flex items-start gap-1.5 text-[11px] leading-snug text-forest/85">
              <Sparkles className="mt-0.5 h-3 w-3 shrink-0" />
              {reason}
            </p>
          ))}
        </div>
      )}

      <div className="mt-auto flex items-center justify-between gap-2 border-t border-line/70 pt-4">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-muted">
          <CalendarDays className={cn("h-3.5 w-3.5", urgent && "text-gold")} />
          <span className={cn(urgent && "text-gold")}>{formatDate(scholarship.applicationDeadline)}</span>
        </div>
        {eligibility ? (
          <EligibilityBadge status={eligibility.overall} compact />
        ) : (
          <span className="text-[11px] font-semibold text-forest">
            View details <ArrowUpRight className="inline h-3 w-3" />
          </span>
        )}
      </div>
    </article>
  );
}

export function PublicScholarshipCard({ scholarship }: { scholarship: Scholarship }) {
  return (
    <article className="group flex h-full flex-col rounded-2xl border border-line bg-white p-5 shadow-soft transition duration-300 hover:-translate-y-1 hover:border-forest/25 hover:shadow-lift">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest-soft font-display text-xs font-extrabold text-forest">
            {scholarship.provider.slice(0, 2).toUpperCase()}
          </span>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
              {scholarship.provider}
            </p>
            <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted">
              <MapPin className="h-3 w-3" /> {scholarship.studyDestination}
            </p>
          </div>
        </div>
        <span className="chip-green">{scholarship.fundingType}</span>
      </div>
      <h3 className="mt-4 line-clamp-2 font-display text-[17px] font-bold leading-snug text-charcoal transition group-hover:text-forest">
        {scholarship.title}
      </h3>
      <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-muted">{scholarship.summary}</p>
      <div className="mt-4 flex flex-wrap gap-1.5">
        {scholarship.studyLevels.slice(0, 2).map((level) => (
          <span key={level} className="chip">
            <GraduationCap className="h-3 w-3" /> {level}
          </span>
        ))}
      </div>
      <div className="mt-auto flex items-center justify-between border-t border-line/70 pt-4">
        <span className="flex items-center gap-1.5 text-[11px] font-semibold text-muted">
          <CalendarDays className="h-3.5 w-3.5" /> {formatDate(scholarship.applicationDeadline)}
        </span>
        <Link
          href={`/scholarships/${scholarship.id}`}
          className="text-[11px] font-bold text-forest hover:text-forest-dark"
        >
          View scholarship <ArrowUpRight className="inline h-3 w-3" />
        </Link>
      </div>
    </article>
  );
}
