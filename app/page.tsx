import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BrainCircuit,
  CalendarCheck,
  CheckCircle2,
  FileCheck2,
  Globe2,
  GraduationCap,
  HelpCircle,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  TrendingUp,
  UserRound,
  Users,
  XCircle,
} from "lucide-react";
import { getSession } from "@/lib/auth";
import { getFeaturedScholarships, getPublicStats } from "@/lib/scholarships";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { HeroArt } from "@/components/hero-art";
import { PublicScholarshipCard } from "@/components/scholarship-card";

export const dynamic = "force-dynamic";

const steps = [
  {
    icon: UserRound,
    number: "01",
    title: "Build your profile",
    description:
      "Add your academic level, field of study, nationality and preferences once. Edlegna uses it to personalise every result.",
  },
  {
    icon: BrainCircuit,
    number: "02",
    title: "Discover with AI",
    description:
      "Search in your own words. A Sentence Transformer model matches the meaning of your query to scholarship descriptions.",
  },
  {
    icon: BadgeCheck,
    number: "03",
    title: "Check before you apply",
    description:
      "See which requirements you meet, which you do not, and what information is missing. Then apply through the official link.",
  },
];

const pillars = [
  { icon: ShieldCheck, title: "Trusted", text: "Reliable information, real opportunities." },
  { icon: TrendingUp, title: "Student-Centered", text: "Built for your goals, your future." },
  { icon: Users, title: "Inclusive", text: "Opportunities for every dream." },
  { icon: Sparkles, title: "Impactful", text: "More students. A brighter Ethiopia." },
];

const resources = [
  {
    icon: FileCheck2,
    title: "Application checklist",
    text: "The documents, references and essays most scholarship providers ask for.",
    href: "/register",
    label: "Start your checklist",
  },
  {
    icon: HelpCircle,
    title: "Eligibility explained",
    text: "Understand satisfied, not satisfied and unknown — and why missing data is never treated as a rejection.",
    href: "/resources",
    label: "Read the guide",
  },
  {
    icon: Globe2,
    title: "Study destinations",
    text: "Compare funding, deadlines and requirements across the UK, Europe, North America, Asia and Africa.",
    href: "/scholarships",
    label: "Browse opportunities",
  },
];

export default async function HomePage() {
  const [session, featured, stats] = await Promise.all([
    getSession(),
    getFeaturedScholarships(6),
    getPublicStats(),
  ]);

  return (
    <div id="top" className="min-h-screen bg-cream">
      <SiteHeader session={session} />

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="hero-grid absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />
          <div className="absolute -left-32 top-24 h-72 w-72 rounded-full bg-teal/10 blur-3xl" />
          <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 pb-16 pt-12 lg:grid-cols-[1.05fr_0.95fr] lg:px-8 lg:pb-24 lg:pt-20">
            <div className="animate-fade-up">
              <span className="inline-flex items-center gap-2 rounded-full border border-forest/15 bg-white/80 px-4 py-2 text-[11px] font-bold uppercase tracking-[0.14em] text-forest shadow-sm">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-teal opacity-70" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-teal" />
                </span>
                AI-assisted scholarship discovery
              </span>
              <h1 className="mt-6 max-w-2xl font-display text-[42px] font-extrabold leading-[1.04] tracking-[-0.045em] text-charcoal sm:text-6xl lg:text-[68px]">
                Your Future Deserves{" "}
                <span className="relative inline-block text-forest">
                  the Right
                  <svg
                    viewBox="0 0 220 16"
                    className="absolute -bottom-2 left-0 w-full text-gold"
                    aria-hidden="true"
                  >
                    <path
                      d="M4 11c48-8 134-9 212-2"
                      stroke="currentColor"
                      strokeWidth="5"
                      strokeLinecap="round"
                      fill="none"
                    />
                  </svg>
                </span>{" "}
                Opportunities
              </h1>
              <p className="mt-7 max-w-xl text-[16px] leading-relaxed text-muted sm:text-lg">
                Discover and get personalized scholarship recommendations that match your profile,
                interests, and goals — then understand your eligibility before you apply.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link href="/register" className="btn-primary px-6 py-3.5 text-[15px]">
                  Get Started <ArrowRight className="h-4 w-4" />
                </Link>
                <Link href="/scholarships" className="btn-secondary px-6 py-3.5 text-[15px]">
                  <Search className="h-4 w-4" /> Explore scholarships
                </Link>
              </div>
              <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs font-semibold text-muted">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-forest" /> Free for students
                </span>
                <span className="flex items-center gap-1.5">
                  <BadgeCheck className="h-4 w-4 text-forest" /> {stats.scholarships} curated opportunities
                </span>
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-forest" /> Eligibility-first matching
                </span>
              </div>
            </div>
            <div className="animate-fade-up" style={{ animationDelay: "0.12s" }}>
              <HeroArt
                scholarshipCount={stats.scholarships}
                destinationCount={stats.destinations}
              />
            </div>
          </div>

          <div className="mx-auto max-w-7xl px-5 lg:px-8">
            <div className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
              {[
                { value: `${stats.scholarships}+`, label: "Verified opportunities", icon: GraduationCap },
                { value: `${stats.destinations}+`, label: "Study destinations", icon: Globe2 },
                { value: `${stats.providers}+`, label: "Universities & providers", icon: BadgeCheck },
                { value: "3-state", label: "Eligibility checks", icon: Target },
              ].map((item) => (
                <div key={item.label} className="flex items-center gap-4 bg-white px-6 py-5">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-forest-soft text-forest">
                    <item.icon className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="font-display text-xl font-extrabold text-charcoal">{item.value}</p>
                    <p className="text-[11px] text-muted">{item.label}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Featured scholarships */}
        <section id="scholarships" className="scroll-mt-24 py-16 lg:py-24">
          <div className="mx-auto max-w-7xl px-5 lg:px-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="section-eyebrow">Opportunities worth chasing</p>
                <h2 className="mt-3 max-w-xl font-display text-3xl font-extrabold text-charcoal sm:text-4xl">
                  Scholarships selected for ambitious students
                </h2>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">
                  A preview of the opportunities in Edlegna. Create your profile to unlock AI ranking,
                  eligibility results and personalised recommendations.
                </p>
              </div>
              <Link href="/scholarships" className="btn-secondary btn-sm shrink-0">
                View all opportunities <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {featured.map((scholarship) => (
                <PublicScholarshipCard key={scholarship.id} scholarship={scholarship} />
              ))}
            </div>
            <p className="mt-5 text-center text-[11px] text-muted">
              Scholarship data is maintained by administrators and is indicative. Always verify details
              with the official provider.
            </p>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="scroll-mt-24 border-y border-line bg-white py-16 lg:py-24">
          <div className="mx-auto max-w-7xl px-5 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <p className="section-eyebrow">How Edlegna works</p>
              <h2 className="mt-3 font-display text-3xl font-extrabold text-charcoal sm:text-4xl">
                From “where do I start?” to a clear next step
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                Semantic search helps you find relevant opportunities. Rule-based eligibility checking
                tells you what you meet — without confusing a good match for a guarantee.
              </p>
            </div>
            <div className="mt-12 grid gap-5 md:grid-cols-3">
              {steps.map((step, index) => (
                <div key={step.number} className="relative rounded-2xl border border-line bg-cream/60 p-6">
                  <div className="flex items-center justify-between">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-forest text-cream shadow-[0_10px_24px_-12px_rgba(11,109,79,0.8)]">
                      <step.icon className="h-5 w-5" />
                    </span>
                    <span className="font-display text-2xl font-extrabold text-forest/15">{step.number}</span>
                  </div>
                  <h3 className="mt-5 font-display text-lg font-bold text-charcoal">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{step.description}</p>
                  {index < steps.length - 1 && (
                    <ArrowRight className="absolute -right-4 top-1/2 hidden h-5 w-5 -translate-y-1/2 text-forest/40 md:block" />
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* About / value pillars */}
        <section id="about" className="scroll-mt-24 py-16 lg:py-24">
          <div className="mx-auto grid max-w-7xl gap-12 px-5 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:px-8">
            <div className="relative overflow-hidden rounded-[2rem] bg-forest p-8 text-cream shadow-lift sm:p-10">
              <div className="pattern-dots absolute inset-0 opacity-40" />
              <div className="absolute -right-16 -top-16 h-52 w-52 rounded-full border border-cream/10" />
              <div className="relative">
                <span className="inline-flex items-center gap-2 rounded-full border border-cream/20 bg-cream/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-cream/80">
                  <Star className="h-3 w-3 fill-gold text-gold" /> The Edlegna meaning
                </span>
                <h2 className="mt-5 font-display text-3xl font-extrabold leading-tight sm:text-4xl">
                  A chance to find.
                  <br />A place to belong.
                </h2>
                <p className="mt-5 max-w-md text-sm leading-relaxed text-cream/70">
                  The Edlegna mark combines a stylised “E” with an open path, a human figure and a guiding
                  star. It represents opportunity, growth and the journey from potential to achievement.
                </p>
                <div className="mt-8 grid grid-cols-2 gap-5 border-t border-cream/15 pt-6">
                  <div>
                    <p className="font-display text-2xl font-extrabold">{stats.scholarships}+</p>
                    <p className="text-[11px] text-cream/55">Curated records</p>
                  </div>
                  <div>
                    <p className="font-display text-2xl font-extrabold">100%</p>
                    <p className="text-[11px] text-cream/55">Local, open-source AI</p>
                  </div>
                </div>
              </div>
            </div>

            <div>
              <p className="section-eyebrow">Why Edlegna</p>
              <h2 className="mt-3 font-display text-3xl font-extrabold text-charcoal sm:text-4xl">
                Built around students, not around listings
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">
                Edlegna brings scholarship discovery, semantic relevance and transparent eligibility into
                one calm workspace. No paid AI APIs, no automatic applications, no false promises.
              </p>
              <div className="mt-8 grid gap-4 sm:grid-cols-2">
                {pillars.map((pillar) => (
                  <div key={pillar.title} className="rounded-2xl border border-line bg-white p-5 transition hover:border-forest/25">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest-soft text-forest">
                      <pillar.icon className="h-5 w-5" />
                    </span>
                    <h3 className="mt-4 font-display text-base font-bold text-charcoal">{pillar.title}</h3>
                    <p className="mt-1 text-[13px] text-muted">{pillar.text}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Eligibility explainer */}
        <section id="eligibility" className="scroll-mt-24 border-y border-line bg-white py-16 lg:py-24">
          <div className="mx-auto max-w-7xl px-5 lg:px-8">
            <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
              <div>
                <p className="section-eyebrow">Eligibility, made honest</p>
                <h2 className="mt-3 font-display text-3xl font-extrabold text-charcoal sm:text-4xl">
                  A high match is not a guarantee
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-muted">
                  Semantic similarity tells you how closely an opportunity relates to your goals.
                  Eligibility is calculated separately, rule by rule, against your profile. Missing
                  information is shown as unknown — never as a rejection.
                </p>
                <div className="mt-6 rounded-2xl border border-gold/20 bg-gold-soft/60 p-4 text-[12px] leading-relaxed text-charcoal/80">
                  <strong className="font-bold">A note on decisions.</strong> Edlegna does not submit
                  applications and does not decide who receives a scholarship. Always confirm requirements
                  with the official provider.
                </div>
              </div>
              <div className="space-y-3">
                {[
                  {
                    icon: CheckCircle2,
                    color: "bg-forest-soft text-forest",
                    title: "Satisfied",
                    text: "Your profile clearly meets the requirement. Example: your IELTS score is above the minimum.",
                  },
                  {
                    icon: XCircle,
                    color: "bg-danger-soft text-danger",
                    title: "Not satisfied",
                    text: "Your profile clearly does not meet the requirement. Example: the scholarship is for PhD study and you are applying for a master's.",
                  },
                  {
                    icon: HelpCircle,
                    color: "bg-warning-soft text-warning",
                    title: "Unknown",
                    text: "There is not enough information in your profile. Add your GPA or English test to resolve it.",
                  },
                ].map((item) => (
                  <div key={item.title} className="flex gap-4 rounded-2xl border border-line bg-cream/50 p-5">
                    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${item.color}`}>
                      <item.icon className="h-5 w-5" />
                    </span>
                    <div>
                      <h3 className="font-display text-sm font-bold text-charcoal">{item.title}</h3>
                      <p className="mt-1 text-[13px] leading-relaxed text-muted">{item.text}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Resources */}
        <section id="resources" className="scroll-mt-24 py-16 lg:py-20">
          <div className="mx-auto max-w-7xl px-5 lg:px-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="section-eyebrow">Resources</p>
                <h2 className="mt-3 font-display text-3xl font-extrabold text-charcoal">
                  Prepare with confidence
                </h2>
              </div>
              <p className="max-w-sm text-sm text-muted">
                Practical guidance for every stage — from building your profile to pressing “submit” on
                the official application.
              </p>
            </div>
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {resources.map((resource) => (
                <Link
                  key={resource.title}
                  href={resource.href}
                  className="group rounded-2xl border border-line bg-white p-6 transition hover:-translate-y-1 hover:border-forest/25 hover:shadow-lift"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-forest-soft text-forest">
                    <resource.icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-5 font-display text-base font-bold text-charcoal group-hover:text-forest">
                    {resource.title}
                  </h3>
                  <p className="mt-2 text-[13px] leading-relaxed text-muted">{resource.text}</p>
                  <span className="mt-4 inline-flex items-center gap-1 text-[11px] font-bold text-forest">
                    {resource.label} <ArrowRight className="h-3 w-3" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="mx-auto max-w-7xl px-5 pb-16 lg:px-8 lg:pb-24">
          <div className="relative overflow-hidden rounded-[2.25rem] bg-forest-deep px-7 py-12 text-cream sm:px-12 lg:py-16">
            <div className="pattern-dots absolute inset-0 opacity-50" />
            <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-forest/60 blur-2xl" />
            <div className="absolute bottom-0 right-0 h-56 w-56 translate-x-1/3 translate-y-1/3 rounded-full border-[28px] border-gold/20" />
            <div className="relative grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-cream/50">
                  <CalendarCheck className="h-3.5 w-3.5" /> Your next chapter starts here
                </span>
                <h2 className="mt-3 max-w-2xl font-display text-3xl font-extrabold leading-tight sm:text-4xl">
                  Because every opportunity matters.
                </h2>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-cream/65">
                  Create a free profile, discover scholarships that fit, and know where you stand before
                  you apply.
                </p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row lg:justify-end">
                <Link href="/register" className="btn bg-cream px-6 py-3.5 text-forest hover:bg-white">
                  Create free account <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/login"
                  className="btn border border-cream/25 bg-transparent px-6 py-3.5 text-cream hover:bg-cream/10"
                >
                  Sign In
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
