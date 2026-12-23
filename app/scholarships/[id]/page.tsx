import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Building2,
  CalendarDays,
  CheckCircle2,
  ExternalLink,
  FileText,
  GraduationCap,
  Info,
  MapPin,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";
import type { Metadata } from "next";
import { getSession } from "@/lib/auth";
import {
  getProfile,
  getRelatedScholarships,
  getScholarshipDetails,
  isBookmarked,
} from "@/lib/scholarships";
import { evaluateEligibility } from "@/lib/eligibility";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { BookmarkButton } from "@/components/bookmark-button";
import { EligibilityPanel } from "@/components/eligibility-panel";
import { PublicScholarshipCard } from "@/components/scholarship-card";
import { cn, daysUntil, deadlineLabel, formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const scholarship = await getScholarshipDetails(id);
  if (!scholarship) return { title: "Scholarship not found" };
  return {
    title: scholarship.title,
    description: scholarship.summary,
  };
}

export default async function ScholarshipDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [session, details] = await Promise.all([getSession(), getScholarshipDetails(id)]);
  if (!details) notFound();

  const isStudent = session?.role === "student";
  const [profile, bookmarked, related] = await Promise.all([
    isStudent ? getProfile(session.userId) : Promise.resolve(null),
    isStudent ? isBookmarked(session.userId, details.id) : Promise.resolve(false),
    getRelatedScholarships(details, 3),
  ]);
  const eligibility = evaluateEligibility(profile, details.requirements);
  const days = daysUntil(details.applicationDeadline);
  const closed = days !== null && days < 0;
  const urgent = days !== null && days >= 0 && days <= 14;

  return (
    <div className="min-h-screen bg-cream">
      <SiteHeader session={session} />

      <main>
        <div className="border-b border-line bg-white/60">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3 lg:px-8">
            <Link
              href={isStudent ? "/search" : "/scholarships"}
              className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-muted transition hover:text-forest"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> {isStudent ? "Back to search" : "All scholarships"}
            </Link>
            {isStudent && (
              <Link href="/dashboard" className="text-[11px] font-bold text-forest hover:underline">
                Go to dashboard <ArrowRight className="inline h-3 w-3" />
              </Link>
            )}
          </div>
        </div>

        <div className="mx-auto max-w-7xl px-5 py-8 lg:px-8 lg:py-10">
          <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
            <div className="space-y-8">
              <header>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="chip-green">
                    <BadgeCheck className="h-3 w-3" /> {details.fundingType}
                  </span>
                  {details.status === "active" ? (
                    <span className="chip">
                      <ShieldCheck className="h-3 w-3" /> Listed as active
                    </span>
                  ) : (
                    <span className="chip-danger">Inactive listing</span>
                  )}
                  {details.lastVerifiedAt && (
                    <span className="chip">Last verified {formatDate(details.lastVerifiedAt)}</span>
                  )}
                </div>
                <h1 className="mt-4 font-display text-3xl font-extrabold leading-tight tracking-tight text-charcoal sm:text-[40px]">
                  {details.title}
                </h1>
                <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-charcoal">
                    <Building2 className="h-3.5 w-3.5 text-forest" /> {details.provider}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5" /> {details.studyDestination}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="h-3.5 w-3.5" /> {formatDate(details.applicationDeadline)}
                  </span>
                </p>
                <p className="mt-5 max-w-3xl text-[15px] leading-relaxed text-charcoal/80">
                  {details.summary}
                </p>
                <div className="mt-5 flex flex-wrap gap-1.5">
                  {details.studyLevels.map((level) => (
                    <span key={level} className="chip">
                      <GraduationCap className="h-3 w-3" /> {level}
                    </span>
                  ))}
                  {details.fieldsOfStudy.slice(0, 5).map((field) => (
                    <span key={field} className="chip">
                      {field}
                    </span>
                  ))}
                </div>
              </header>

              <section className="card p-6">
                <h2 className="font-display text-xl font-extrabold text-charcoal">About this scholarship</h2>
                <p className="mt-3 whitespace-pre-line text-[14px] leading-relaxed text-charcoal/75">
                  {details.description}
                </p>
              </section>

              <section className="card p-6">
                <div className="flex items-center gap-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest-soft text-forest">
                    <Wallet className="h-4 w-4" />
                  </span>
                  <h2 className="font-display text-xl font-extrabold text-charcoal">What is covered</h2>
                </div>
                {details.benefits.length > 0 ? (
                  <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                    {details.benefits.map((benefit) => (
                      <div
                        key={benefit.id}
                        className="flex items-start gap-2.5 rounded-xl border border-line/70 bg-cream/40 px-3.5 py-3"
                      >
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-forest" />
                        <div>
                          <p className="text-[13px] font-semibold text-charcoal">{benefit.title}</p>
                          {benefit.description && (
                            <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
                              {benefit.description}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 text-[13px] text-muted">
                    {details.benefitsSummary ?? "See the official provider page for the full funding package."}
                  </p>
                )}
              </section>

              <section className="card p-6">
                <div className="flex items-center gap-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-soft text-teal">
                    <ShieldCheck className="h-4 w-4" />
                  </span>
                  <h2 className="font-display text-xl font-extrabold text-charcoal">
                    Eligibility requirements
                  </h2>
                </div>
                {details.requirements.length > 0 ? (
                  <ul className="mt-4 space-y-2.5">
                    {details.requirements.map((requirement) => (
                      <li
                        key={requirement.id}
                        className="flex items-start gap-3 rounded-xl border border-line/70 px-4 py-3"
                      >
                        <span
                          className={cn(
                            "mt-1 h-2 w-2 shrink-0 rounded-full",
                            requirement.isRequired ? "bg-forest" : "bg-muted/40",
                          )}
                        />
                        <div>
                          <p className="text-[13px] font-semibold text-charcoal">
                            {requirement.description}
                          </p>
                          {requirement.expectedValue && (
                            <p className="mt-0.5 text-[11px] text-muted">
                              Expected: {requirement.expectedValue}
                            </p>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 text-[13px] leading-relaxed text-muted">
                    Structured requirements are not published for this record. Read the provider&apos;s official
                    guidance carefully before applying.
                  </p>
                )}
                {!isStudent && (
                  <div className="mt-4 flex items-center gap-2 rounded-xl bg-forest-soft px-4 py-3 text-[12px] font-semibold text-forest">
                    <Sparkles className="h-4 w-4" />
                    <Link href="/login" className="hover:underline">
                      Sign In
                    </Link>{" "}
                    to see which requirements your profile meets.
                  </div>
                )}
              </section>

              {details.documents.length > 0 && (
                <section className="card p-6">
                  <div className="flex items-center gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cream-dark text-charcoal">
                      <FileText className="h-4 w-4" />
                    </span>
                    <h2 className="font-display text-xl font-extrabold text-charcoal">
                      Official links & documents
                    </h2>
                  </div>
                  <div className="mt-4 space-y-2">
                    {details.documents.map((document) => (
                      <a
                        key={document.id}
                        href={document.url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between gap-3 rounded-xl border border-line/70 px-4 py-3 transition hover:border-forest/30 hover:bg-forest-tint/60"
                      >
                        <div>
                          <p className="text-[12px] font-bold text-charcoal">{document.title}</p>
                          <p className="text-[10px] uppercase tracking-wide text-muted">
                            {document.documentType}
                          </p>
                        </div>
                        <ExternalLink className="h-4 w-4 shrink-0 text-forest" />
                      </a>
                    ))}
                  </div>
                </section>
              )}

              <section className="rounded-2xl border border-gold/20 bg-gold-soft/50 p-5">
                <p className="flex items-center gap-2 text-[12px] font-bold text-charcoal">
                  <Info className="h-4 w-4 text-gold" /> Before you apply
                </p>
                <ul className="mt-2 grid gap-1.5 text-[12px] leading-relaxed text-charcoal/70 sm:grid-cols-2">
                  <li>• Confirm the deadline and time zone with the provider.</li>
                  <li>• Prepare transcripts, references and a statement of purpose.</li>
                  <li>• Check whether the programme requires an admission offer first.</li>
                  <li>• Edlegna never submits applications on your behalf.</li>
                </ul>
              </section>
            </div>

            <aside className="space-y-4 lg:sticky lg:top-[96px] lg:self-start">
              <div className="card overflow-hidden">
                <div
                  className={cn(
                    "px-5 py-4 text-white",
                    closed ? "bg-charcoal/80" : urgent ? "bg-gold" : "bg-forest",
                  )}
                >
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] opacity-80">
                    Application deadline
                  </p>
                  <p className="mt-1 font-display text-2xl font-extrabold">
                    {formatDate(details.applicationDeadline)}
                  </p>
                  <p className="mt-1 text-[12px] font-semibold opacity-90">
                    {closed ? "This deadline has passed" : deadlineLabel(details.applicationDeadline)}
                  </p>
                </div>
                <div className="space-y-3 p-5">
                  <a
                    href={details.officialUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-primary w-full"
                  >
                    Apply on official site <ExternalLink className="h-4 w-4" />
                  </a>
                  {isStudent ? (
                    <BookmarkButton
                      scholarshipId={details.id}
                      initialBookmarked={bookmarked}
                      variant="button"
                      className="w-full"
                    />
                  ) : (
                    <Link href="/register" className="btn-secondary w-full">
                      Create free account
                    </Link>
                  )}
                  <p className="text-center text-[10px] leading-relaxed text-muted">
                    Edlegna does not receive your application. You apply directly with the provider.
                  </p>
                </div>
              </div>

              {isStudent ? (
                <EligibilityPanel summary={eligibility} />
              ) : (
                <div className="rounded-2xl border border-forest/15 bg-forest-soft/70 p-5">
                  <h3 className="flex items-center gap-2 font-display text-sm font-bold text-forest">
                    <Sparkles className="h-4 w-4" /> Check your eligibility
                  </h3>
                  <p className="mt-2 text-[12px] leading-relaxed text-forest/80">
                    Create a free profile and Edlegna will compare it with every requirement here —
                    showing what you meet, what you do not, and what is still unknown.
                  </p>
                  <Link href="/register" className="btn-primary btn-sm mt-3 w-full bg-forest text-white">
                    Get started
                  </Link>
                </div>
              )}

              <div className="card p-5">
                <h3 className="font-display text-sm font-bold text-charcoal">At a glance</h3>
                <dl className="mt-3 space-y-2.5 text-[12px]">
                  {[
                    { label: "Provider", value: details.provider },
                    { label: "Destination", value: details.studyDestination },
                    { label: "Level", value: details.studyLevels.join(", ") },
                    { label: "Funding", value: details.fundingType },
                    { label: "Fields", value: details.fieldsOfStudy.join(", ") },
                  ].map((item) => (
                    <div key={item.label} className="flex items-start justify-between gap-3">
                      <dt className="text-muted">{item.label}</dt>
                      <dd className="text-right font-semibold text-charcoal">{item.value}</dd>
                    </div>
                  ))}
                </dl>
                {details.providerUrl && (
                  <a
                    href={details.providerUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-4 inline-flex items-center gap-1 text-[11px] font-bold text-forest hover:underline"
                  >
                    Visit provider <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>

              <p className="px-2 text-center text-[10px] leading-relaxed text-muted/80">
                Scholarship data is maintained by Edlegna administrators and is indicative. Always confirm
                details with the official provider.
              </p>
            </aside>
          </div>

          {related.length > 0 && (
            <section className="mt-12 border-t border-line pt-8">
              <div className="flex items-end justify-between">
                <div>
                  <p className="section-eyebrow">Keep exploring</p>
                  <h2 className="mt-2 font-display text-2xl font-extrabold text-charcoal">
                    Similar opportunities
                  </h2>
                </div>
                {isStudent && (
                  <Link href="/recommendations" className="text-[12px] font-bold text-forest hover:underline">
                    See all recommendations
                  </Link>
                )}
              </div>
              <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {related.map((item) => (
                  <PublicScholarshipCard key={item.id} scholarship={item} />
                ))}
              </div>
            </section>
          )}
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
