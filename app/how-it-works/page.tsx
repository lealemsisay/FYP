import Link from "next/link";
import { ArrowRight, BrainCircuit, CheckCircle2, ShieldCheck, UserRound } from "lucide-react";
import { getSession } from "@/lib/auth";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const metadata = { title: "How it works" };

const steps = [
  {
    number: "01",
    icon: UserRound,
    title: "Build your profile",
    text: "Add your academic level, field of study, GPA, nationality, destinations and interests.",
  },
  {
    number: "02",
    icon: BrainCircuit,
    title: "Search and compare",
    text: "Search naturally or use structured filters. Semantic ranking is explained beside each result.",
  },
  {
    number: "03",
    icon: CheckCircle2,
    title: "Check eligibility",
    text: "See satisfied, not satisfied and unknown requirements without confusing missing data with rejection.",
  },
];

export default async function HowItWorksPage() {
  const session = await getSession();
  return (
    <div className="min-h-screen bg-cream">
      <SiteHeader session={session} />
      <main>
        <section className="border-b border-line bg-white/60">
          <div className="mx-auto max-w-7xl px-5 py-12 lg:px-8">
            <p className="section-eyebrow">How it works</p>
            <h1 className="mt-3 max-w-3xl font-display text-4xl font-extrabold tracking-tight text-charcoal sm:text-5xl">
              One profile, clearer opportunities
            </h1>
            <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted">
              Edlegna separates semantic relevance from eligibility so every recommendation remains honest.
            </p>
          </div>
        </section>
        <section className="mx-auto max-w-7xl px-5 py-12 lg:px-8">
          <div className="grid gap-5 md:grid-cols-3">
            {steps.map((step) => (
              <article key={step.number} className="card p-6">
                <div className="flex items-center justify-between">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-forest text-cream">
                    <step.icon className="h-5 w-5" />
                  </span>
                  <span className="font-display text-2xl font-extrabold text-forest/15">{step.number}</span>
                </div>
                <h2 className="mt-5 font-display text-lg font-bold text-charcoal">{step.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted">{step.text}</p>
              </article>
            ))}
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/register" className="btn-primary">Create free account <ArrowRight className="h-4 w-4" /></Link>
            <Link href="/scholarships" className="btn-secondary"><ShieldCheck className="h-4 w-4" /> Browse opportunities</Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
