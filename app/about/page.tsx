import Link from "next/link";
import { ArrowRight, BrainCircuit, ShieldCheck, Sparkles, Target, Users } from "lucide-react";
import { getSession } from "@/lib/auth";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const metadata = {
  title: "About Edlegna",
  description: "About Edlegna, the Edlegna mark, and how AI-assisted scholarship discovery stays honest.",
};

const pillars = [
  { icon: ShieldCheck, title: "Trusted", text: "Reliable information, real opportunities." },
  { icon: Target, title: "Student-Centered", text: "Built for your goals, your future." },
  { icon: Users, title: "Inclusive", text: "Opportunities for every dream." },
  { icon: Sparkles, title: "Impactful", text: "More students. A brighter Ethiopia." },
];

const steps = [
  {
    number: "01",
    title: "Build your profile",
    text: "Add academic level, field, nationality, GPA, English test, destinations and interests once.",
  },
  {
    number: "02",
    title: "Discover with AI",
    text: "Search in plain language. MiniLM semantic matching runs locally; keyword fallback keeps search usable.",
  },
  {
    number: "03",
    title: "Check before you apply",
    text: "See satisfied, not satisfied and unknown requirements separately from match score, then apply officially.",
  },
];

export default async function AboutPage() {
  const session = await getSession();
  return (
    <div className="min-h-screen bg-cream">
      <SiteHeader session={session} />
      <main>
        <section className="mx-auto max-w-7xl px-5 py-12 lg:px-8">
          <p className="section-eyebrow">About</p>
          <h1 className="mt-3 max-w-3xl font-display text-4xl font-extrabold tracking-tight text-charcoal sm:text-5xl">
            A chance to find. A place to belong.
          </h1>
          <p className="mt-5 max-w-3xl text-[15px] leading-relaxed text-muted">
            Edlegna (እድለኛ) is an AI-assisted scholarship discovery and recommendation platform for university
            students. It helps students find opportunities, understand eligibility honestly, save favourites and
            track searches — without applying on anyone&apos;s behalf.
          </p>

          <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {pillars.map((pillar) => (
              <div key={pillar.title} className="card p-5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest-soft text-forest">
                  <pillar.icon className="h-5 w-5" />
                </span>
                <h2 className="mt-4 font-display text-base font-bold text-charcoal">{pillar.title}</h2>
                <p className="mt-1 text-[13px] leading-relaxed text-muted">{pillar.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="border-y border-line bg-white py-12">
          <div className="mx-auto max-w-7xl px-5 lg:px-8">
            <h2 className="font-display text-3xl font-extrabold text-charcoal">How Edlegna works</h2>
            <div className="mt-8 grid gap-5 md:grid-cols-3">
              {steps.map((step) => (
                <div key={step.number} className="card p-6">
                  <span className="font-display text-2xl font-extrabold text-forest/15">{step.number}</span>
                  <h3 className="mt-3 font-display text-lg font-bold text-charcoal">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{step.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-5 py-12 lg:px-8">
          <div className="mx-auto max-w-7xl rounded-[2rem] bg-forest p-8 text-cream sm:p-10">
            <div className="flex items-center gap-2 text-gold">
              <BrainCircuit className="h-5 w-5" />
              <p className="text-[11px] font-bold uppercase tracking-[0.18em]">Eligibility is separate from ranking</p>
            </div>
            <h2 className="mt-3 max-w-2xl font-display text-3xl font-extrabold leading-tight">
              Because every opportunity matters.
            </h2>
            <p className="mt-4 max-w-3xl text-sm leading-relaxed text-cream/70">
              A high match score is not a guarantee of admission. Missing profile information is shown as unknown,
              never as not satisfied. Always confirm final criteria with the official provider.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/scholarships" className="btn bg-cream text-forest hover:bg-white">
                Browse scholarships <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/register" className="btn border border-cream/25 bg-transparent text-cream hover:bg-cream/10">
                Create free account
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
