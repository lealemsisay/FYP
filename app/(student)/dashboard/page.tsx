import Link from "next/link";
import {
  ArrowRight,
  Bookmark,
  CalendarDays,
  CheckCircle2,
  Circle,
  Clock,
  History,
  Sparkles,
  TrendingUp,
  UserRound,
  WandSparkles,
} from "lucide-react";
import { requireStudent } from "@/lib/auth";
import {
  getBookmarkedScholarships,
  getDeadlineSoon,
  getHistoryCount,
  getProfile,
  getSavedCount,
} from "@/lib/scholarships";
import { profileCompleteness } from "@/lib/eligibility";
import { recommendForUser } from "@/lib/search";
import { SearchBar } from "@/components/search-bar";
import { ScholarshipCard } from "@/components/scholarship-card";
import { deadlineLabel, firstName, formatDate, formatShortDate } from "@/lib/utils";
import type { SearchResponse } from "@/lib/types";

export const metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

const profileItems = [
  { key: "university", label: "University", href: "/profile#academic" },
  { key: "department", label: "Department", href: "/profile#academic" },
  { key: "field", label: "Field of study", href: "/profile#academic" },
  { key: "level", label: "Academic level", href: "/profile#academic" },
  { key: "gpa", label: "GPA", href: "/profile#academic" },
  { key: "nationality", label: "Nationality", href: "/profile#personal" },
  { key: "destinations", label: "Preferred destinations", href: "/profile#preferences" },
  { key: "interests", label: "Scholarship interests", href: "/profile#preferences" },
  { key: "english", label: "English proficiency", href: "/profile#english" },
] as const;

export default async function DashboardPage() {
  const session = await requireStudent();
  const [profile, savedCount, historyCount, bookmarks, deadlines] = await Promise.all([
    getProfile(session.userId),
    getSavedCount(session.userId),
    getHistoryCount(session.userId),
    getBookmarkedScholarships(session.userId),
    getDeadlineSoon(4),
  ]);

  let recommendations: SearchResponse | null = null;
  try {
    recommendations = await recommendForUser(session.userId, 4);
  } catch (error) {
    console.error("dashboard recommendations failed", error);
  }

  const completeness = profileCompleteness(profile);
  const bookmarkedIds = new Set(bookmarks.map((item) => item.scholarship.id));
  const missing = profileItems.filter((item) => {
    if (!profile) return true;
    switch (item.key) {
      case "university":
        return !profile.university;
      case "department":
        return !profile.department;
      case "field":
        return !profile.fieldOfStudy;
      case "level":
        return !profile.academicLevel;
      case "gpa":
        return profile.gpa === null;
      case "nationality":
        return !profile.nationality;
      case "destinations":
        return profile.preferredDestinations.length === 0;
      case "interests":
        return profile.scholarshipInterests.length === 0;
      case "english":
        return !profile.englishTest || profile.englishScore === null;
      default:
        return false;
    }
  });

  const stats = [
    {
      icon: Sparkles,
      label: "Recommended matches",
      value: recommendations?.total ?? 0,
      note: "Based on your profile",
      href: "/recommendations",
      color: "bg-forest-soft text-forest",
    },
    {
      icon: Bookmark,
      label: "Saved scholarships",
      value: savedCount,
      note: "Ready to revisit",
      href: "/bookmarks",
      color: "bg-gold-soft text-gold",
    },
    {
      icon: History,
      label: "Searches",
      value: historyCount,
      note: "In your history",
      href: "/history",
      color: "bg-teal-soft text-teal",
    },
    {
      icon: UserRound,
      label: "Profile strength",
      value: `${completeness}%`,
      note: completeness === 100 ? "Fully complete" : "A few details missing",
      href: "/profile",
      color: "bg-cream-dark text-charcoal",
    },
  ];

  return (
    <div className="space-y-7">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-forest">
            Your student workspace
          </p>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-charcoal">
            {greeting()}, {firstName(session.fullName)}
          </h1>
          <p className="mt-1 text-sm text-muted">
            Here is what fits your future today. {profile?.fieldOfStudy ? `Matched to ${profile.fieldOfStudy}.` : "Add your field of study for sharper matches."}
          </p>
        </div>
        <Link href="/search" className="btn-primary shrink-0">
          <WandSparkles className="h-4 w-4" /> Find scholarships
        </Link>
      </section>

      {completeness < 100 ? (
        <section className="relative overflow-hidden rounded-2xl bg-forest p-6 text-cream shadow-lift sm:p-7">
          <div className="pattern-dots absolute inset-0 opacity-40" />
          <div className="absolute -right-16 -top-20 h-52 w-52 rounded-full border border-cream/10" />
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <div className="relative hidden h-14 w-14 shrink-0 items-center justify-center sm:flex">
                <svg viewBox="0 0 56 56" className="h-14 w-14 -rotate-90">
                  <circle cx="28" cy="28" r="24" fill="none" stroke="rgba(248,246,239,0.18)" strokeWidth="4" />
                  <circle
                    cx="28"
                    cy="28"
                    r="24"
                    fill="none"
                    stroke="#14B8A6"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeDasharray={2 * Math.PI * 24}
                    strokeDashoffset={2 * Math.PI * 24 * (1 - completeness / 100)}
                  />
                </svg>
                <span className="absolute font-display text-sm font-extrabold">{completeness}%</span>
              </div>
              <div>
                <h2 className="font-display text-lg font-bold">
                  {completeness < 50 ? "Let’s make your profile work for you" : "A few details away from better matches"}
                </h2>
                <p className="mt-1 max-w-xl text-[13px] leading-relaxed text-cream/70">
                  Complete {missing.length} more {missing.length === 1 ? "detail" : "details"} so eligibility checks
                  can replace “unknown” with a real answer. It takes less than two minutes.
                </p>
              </div>
            </div>
            <Link href="/profile" className="btn shrink-0 bg-cream px-5 py-2.5 text-forest hover:bg-white">
              Complete profile <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      ) : (
        <div className="flex items-center gap-3 rounded-2xl border border-forest/20 bg-forest-soft px-5 py-4 text-[13px] font-semibold text-forest">
          <CheckCircle2 className="h-5 w-5" /> Your profile is complete — eligibility results are fully enabled.
        </div>
      )}

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <Link
            key={stat.label}
            href={stat.href}
            className="group rounded-2xl border border-line bg-white p-5 shadow-soft transition hover:-translate-y-0.5 hover:border-forest/25 hover:shadow-lift"
          >
            <div className="flex items-start justify-between">
              <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${stat.color}`}>
                <stat.icon className="h-5 w-5" />
              </span>
              <ArrowRight className="h-4 w-4 text-muted/30 transition group-hover:translate-x-0.5 group-hover:text-forest" />
            </div>
            <p className="mt-4 font-display text-2xl font-extrabold text-charcoal">{stat.value}</p>
            <p className="text-[12px] font-semibold text-charcoal/80">{stat.label}</p>
            <p className="mt-0.5 text-[10px] text-muted">{stat.note}</p>
          </Link>
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div>
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 font-display text-xl font-extrabold text-charcoal">
                Recommended for you
                <span className="chip-green">
                  <Sparkles className="h-3 w-3" /> AI ranked
                </span>
              </h2>
              <p className="mt-1 text-[12px] text-muted">
                Semantic relevance 74% · profile preferences 26%. Eligibility is shown separately.
              </p>
            </div>
            <Link href="/recommendations" className="hidden items-center gap-1 text-[12px] font-bold text-forest hover:underline sm:flex">
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {recommendations?.notice && (
            <div className="mb-3 rounded-xl border border-warning/20 bg-warning-soft px-4 py-3 text-[11px] leading-relaxed text-warning">
              {recommendations.notice}
            </div>
          )}

          {recommendations && recommendations.results.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2">
              {recommendations.results.map((result) => (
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
          ) : (
            <div className="card flex flex-col items-center p-10 text-center">
              <Sparkles className="h-8 w-8 text-forest/40" />
              <p className="mt-3 font-display text-base font-bold text-charcoal">No recommendations yet</p>
              <p className="mt-1 max-w-sm text-[12px] text-muted">
                Add your field and interests to your profile, then search for scholarships to get started.
              </p>
              <Link href="/profile" className="btn-primary btn-sm mt-4">Update profile</Link>
            </div>
          )}
        </div>

        <aside className="space-y-5">
          <div className="card p-5">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-display text-base font-bold text-charcoal">
                <CalendarDays className="h-4 w-4 text-forest" /> Deadlines to watch
              </h3>
              <Link href="/search?deadline=90" className="text-[10px] font-bold text-forest hover:underline">
                See all
              </Link>
            </div>
            <div className="mt-3 space-y-2">
              {deadlines.length === 0 ? (
                <p className="rounded-xl bg-cream/70 px-4 py-5 text-center text-[12px] text-muted">
                  No upcoming deadlines in the next 75 days.
                </p>
              ) : (
                deadlines.map((item) => {
                  if (!item.applicationDeadline) return null;
                  const deadline = item.applicationDeadline;
                  const days = new Date(deadline).getTime() - Date.now();
                  const daysLeft = Math.ceil(days / 86_400_000);
                  return (
                    <Link
                      key={item.id}
                      href={`/scholarships/${item.id}`}
                      className="flex items-center gap-3 rounded-xl border border-line/70 p-3 transition hover:border-forest/25 hover:bg-forest-tint/50"
                    >
                      <span className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl bg-cream text-forest">
                        <span className="text-[9px] font-bold uppercase leading-none">
                          {new Date(deadline).toLocaleDateString("en-GB", { month: "short" })}
                        </span>
                        <span className="mt-0.5 font-display text-sm font-extrabold leading-none">
                          {new Date(deadline).getDate()}
                        </span>
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 text-[12px] font-semibold leading-snug text-charcoal">
                          {item.title}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 text-[10px] font-semibold text-gold">
                          <Clock className="h-3 w-3" /> {daysLeft <= 0 ? "Closes today" : `${daysLeft} days left`}
                        </p>
                      </div>
                    </Link>
                  );
                })
              )}
            </div>
          </div>

          <div className="card p-5">
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-charcoal">
              <TrendingUp className="h-4 w-4 text-forest" /> Profile checklist
            </h3>
            {missing.length === 0 ? (
              <div className="mt-3 flex items-center gap-2 rounded-xl bg-forest-soft px-4 py-4 text-[12px] font-semibold text-forest">
                <CheckCircle2 className="h-4 w-4" /> Everything is in place.
              </div>
            ) : (
              <div className="mt-3 space-y-1.5">
                {missing.slice(0, 5).map((item) => (
                  <Link
                    key={item.key}
                    href={item.href}
                    className="flex items-center justify-between rounded-lg px-2 py-1.5 text-[12px] text-muted transition hover:bg-cream hover:text-charcoal"
                  >
                    <span className="flex items-center gap-2">
                      <Circle className="h-3.5 w-3.5 text-muted/40" /> {item.label}
                    </span>
                    <span className="text-[10px] font-bold text-forest">Add</span>
                  </Link>
                ))}
                <Link href="/profile" className="mt-2 flex items-center gap-1 px-2 text-[11px] font-bold text-forest hover:underline">
                  Open profile <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-line bg-cream/60 p-5">
            <p className="flex items-center gap-2 text-[11px] font-bold text-charcoal">
              <Sparkles className="h-3.5 w-3.5 text-gold" /> How ranking works
            </p>
            <p className="mt-2 text-[11px] leading-relaxed text-muted">
              The AI compares the meaning of your profile and searches with each scholarship description.
              Your field, level, destination and interests add a small preference boost. Eligibility is
              always evaluated separately.
            </p>
          </div>
        </aside>
      </section>

      <section className="rounded-2xl border border-line bg-white p-6 shadow-soft">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
          <div className="flex-1">
            <p className="section-eyebrow">Search in your own words</p>
            <h2 className="mt-2 font-display text-xl font-extrabold text-charcoal">
              Try “fully funded AI master’s in Germany”
            </h2>
            <p className="mt-1 text-[12px] text-muted">
              Semantic search looks beyond exact keywords to find opportunities that mean the same thing.
            </p>
          </div>
          <SearchBar compact className="w-full lg:max-w-md" />
        </div>
      </section>

      {bookmarks.length > 0 && (
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-extrabold text-charcoal">Recently saved</h2>
            <Link href="/bookmarks" className="text-[11px] font-bold text-forest hover:underline">Manage saved</Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {bookmarks.slice(0, 3).map(({ scholarship }) => (
              <Link
                key={scholarship.id}
                href={`/scholarships/${scholarship.id}`}
                className="group flex items-center gap-3 rounded-xl border border-line bg-white p-4 transition hover:border-forest/25"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-forest-soft text-[10px] font-extrabold text-forest">
                  {scholarship.provider.slice(0, 2).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[12px] font-bold text-charcoal group-hover:text-forest">{scholarship.title}</p>
                  <p className="text-[10px] text-muted">
                    {scholarship.studyDestination} · {deadlineLabel(scholarship.applicationDeadline)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <p className="text-center text-[10px] text-muted/70">
        Last refreshed {formatDate(new Date())} · Data is indicative; confirm with the provider before applying.
      </p>
    </div>
  );
}
