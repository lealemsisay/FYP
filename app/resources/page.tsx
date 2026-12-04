import Link from "next/link";
import { ArrowRight, CheckCircle2, FileCheck2, Globe2, HelpCircle, ShieldCheck } from "lucide-react";
import { getSession } from "@/lib/auth";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const metadata = {
  title: "Resources",
  description: "Application checklist, eligibility guide, study destinations and Edlegna transparency notes.",
};

const checklist = [
  "Completed application form and personal details",
  "Unofficial or official academic transcripts",
  "Certified copies of degree / diploma certificates",
  "Curriculum vitae (CV) or résumé",
  "Two or three academic or professional references",
  "Personal statement / statement of purpose / motivation letter",
  "Research proposal (for postgraduate research / PhD programmes)",
  "English proficiency certificate (IELTS / TOEFL / other, if required)",
  "Copy of passport / national identity document",
  "Proof of nationality or residence, if requested",
  "Portfolio, work samples or publications, if required",
  "Proof of financial support, if required",
  "Any additional scholarship-specific forms",
];

const eligibility = [
  {
    icon: CheckCircle2,
    title: "Satisfied",
    text: "Your profile clearly meets the requirement. Example: your IELTS score is above the minimum.",
    tone: "bg-forest-soft text-forest",
  },
  {
    icon: ShieldCheck,
    title: "Not satisfied",
    text: "Your profile clearly does not meet the requirement. Example: the scholarship is for PhD study and you are applying for a master's.",
    tone: "bg-danger-soft text-danger",
  },
  {
    icon: HelpCircle,
    title: "Unknown",
    text: "There is not enough information in your profile, or the rule needs manual checking. Missing data is never treated as rejection.",
    tone: "bg-warning-soft text-warning",
  },
];

export default async function ResourcesPage() {
  const session = await getSession();
  return (
    <div className="min-h-screen bg-cream">
      <SiteHeader session={session} />
      <main>
        <section className="border-b border-line bg-white/60">
          <div className="mx-auto max-w-7xl px-5 py-12 lg:px-8">
            <p className="section-eyebrow">Resources</p>
            <h1 className="mt-3 max-w-3xl font-display text-4xl font-extrabold tracking-tight text-charcoal sm:text-5xl">
              Prepare with confidence
            </h1>
            <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted">
              Practical guidance for every stage — from building your profile to pressing submit on the official application.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-5 py-10 lg:px-8">
          <div className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
            <div className="card p-6">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-forest-soft text-forest">
                  <FileCheck2 className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="font-display text-xl font-extrabold text-charcoal">Application checklist</h2>
                  <p className="mt-1 text-[12px] text-muted">Most scholarship providers ask for these documents.</p>
                </div>
              </div>
              <ul className="mt-5 grid gap-2 sm:grid-cols-2">
                {checklist.map((item) => (
                  <li key={item} className="rounded-xl border border-line/70 bg-cream/40 px-3.5 py-3 text-[12px] leading-relaxed text-charcoal/75">
                    {item}
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-[11px] leading-relaxed text-muted">
                Requirements vary by scholarship. Always check the official provider page for exact names, formats,
                deadlines, notarised documents and submission method.
              </p>
              {session?.role === "student" ? (
                <Link href="/profile" className="btn-primary btn-sm mt-4">
                  Complete your profile <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              ) : (
                <Link href="/register" className="btn-primary btn-sm mt-4">
                  Start your profile <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>

            <div className="space-y-5">
              <div className="card p-6">
                <h2 className="font-display text-xl font-extrabold text-charcoal">Eligibility explained</h2>
                <p className="mt-2 text-[12px] leading-relaxed text-muted">
                  Edlegna separates semantic match from eligibility. Unknown means add profile info or verify manually.
                </p>
                <div className="mt-4 space-y-3">
                  {eligibility.map((item) => (
                    <div key={item.title} className="flex gap-3 rounded-xl border border-line/70 p-4">
                      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${item.tone}`}>
                        <item.icon className="h-4 w-4" />
                      </span>
                      <div>
                        <h3 className="text-[13px] font-bold text-charcoal">{item.title}</h3>
                        <p className="mt-1 text-[11px] leading-relaxed text-muted">{item.text}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="card p-6">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest-soft text-forest">
                    <Globe2 className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 className="font-display text-base font-extrabold text-charcoal">Study destinations</h2>
                    <p className="mt-1 text-[12px] text-muted">Compare funding, deadlines and requirements.</p>
                  </div>
                </div>
                <Link href="/scholarships" className="btn-secondary btn-sm mt-4">
                  Browse opportunities <ArrowRight className="h-3.5 w-3.5" />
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
