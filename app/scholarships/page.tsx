import Link from "next/link";
import { ArrowRight, BadgeCheck, Search, ShieldCheck, Sparkles, Users } from "lucide-react";
import { getSession } from "@/lib/auth";
import { getPublicScholarships } from "@/lib/scholarships";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { PublicScholarshipCard } from "@/components/scholarship-card";

export const metadata = {
  title: "All scholarships",
  description:
    "Browse every active Edlegna scholarship, then check your eligibility against your profile.",
};

export const dynamic = "force-dynamic";

export default async function PublicScholarshipsPage() {
  const [session, scholarships] = await Promise.all([
    getSession(),
    getPublicScholarships(),
  ]);

  return (
    <div className="min-h-screen bg-cream">
      <SiteHeader session={session} />
      <main>
        <section className="border-b border-line bg-white/60">
          <div className="mx-auto max-w-7xl px-5 py-12 lg:px-8">
            <p className="section-eyebrow">Scholarship catalogue</p>
            <div className="mt-3 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <h1 className="max-w-3xl font-display text-4xl font-extrabold tracking-tight text-charcoal sm:text-5xl">
                  All scholarships
                </h1>
                <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted">
                  Browse {scholarships.length} active opportunities with open deadlines. Semantic search,
                  filters and personalised ranking are available inside the student workspace.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                {session?.role === "student" ? (
                  <Link href="/search" className="btn-primary">
                    <Search className="h-4 w-4" /> Open AI search
                  </Link>
                ) : (
                  <>
                    <Link href="/register" className="btn-primary">
                      Create free account <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link href="/login" className="btn-secondary">Sign In</Link>
                  </>
                )}
              </div>
            </div>

            <div className="mt-7 grid gap-3 sm:grid-cols-3">
              {[
                { icon: BadgeCheck, text: "Official provider links" },
                { icon: ShieldCheck, text: "Three-state eligibility" },
                { icon: Users, text: "Clear data disclaimers" },
              ].map((item) => (
                <div key={item.text} className="card-flat flex items-center gap-2 px-4 py-3 text-[12px] font-semibold text-charcoal/75">
                  <item.icon className="h-4 w-4 text-forest" /> {item.text}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-5 py-10 lg:px-8">
          {scholarships.length === 0 ? (
            <div className="card p-12 text-center">
              <Sparkles className="mx-auto h-8 w-8 text-muted/40" />
              <p className="mt-3 font-display text-lg font-bold">No active scholarships right now.</p>
              <p className="mt-1 text-sm text-muted">Check back later or ask an administrator to publish a record.</p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {scholarships.map((scholarship) => (
                <PublicScholarshipCard key={scholarship.id} scholarship={scholarship} />
              ))}
            </div>
          )}
          <p className="mt-6 text-center text-[11px] leading-relaxed text-muted">
            Scholarship data is maintained by administrators and is indicative. Always verify details
            with the official provider before applying.
          </p>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
