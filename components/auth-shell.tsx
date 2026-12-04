import Link from "next/link";
import { ArrowLeft, BadgeCheck, Bookmark, BrainCircuit, CheckCircle2, Sparkles, Star } from "lucide-react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";

export function AuthShell({
  children,
  title,
  subtitle,
  footer,
}: {
  children: React.ReactNode;
  title: string;
  subtitle: string;
  footer: React.ReactNode;
}) {
  return (
    <div className="grid min-h-screen bg-cream lg:grid-cols-[1.02fr_0.98fr]">
      <div className="flex min-h-screen flex-col px-5 py-7 sm:px-10 lg:px-16">
        <div className="flex items-center justify-between">
          <Logo compact />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-muted transition hover:text-forest"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back home
            </Link>
          </div>
        </div>

        <div className="mx-auto flex w-full max-w-[430px] flex-1 flex-col justify-center py-10">
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-charcoal sm:text-[34px]">
            {title}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">{subtitle}</p>
          <div className="mt-8">{children}</div>
          <div className="mt-6 text-center text-[13px] text-muted">{footer}</div>
        </div>

        <p className="text-center text-[10px] text-muted/70">
          © {new Date().getFullYear()} Edlegna · AI-Assisted Scholarship Discovery
        </p>
      </div>

      <div className="relative hidden overflow-hidden bg-forest-deep p-14 text-cream lg:flex lg:flex-col lg:justify-between">
        <div className="pattern-dots absolute inset-0 opacity-50" />
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full border-[40px] border-cream/5" />
        <div className="absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-forest/60 blur-3xl" />
        <div className="relative flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-cream/45">
          <Star className="h-3.5 w-3.5 fill-gold text-gold" /> A chance to find. A place to belong.
        </div>

        <div className="relative">
          <div className="mb-8 flex h-14 w-14 items-center justify-center rounded-2xl border border-cream/15 bg-cream/10">
            <Sparkles className="h-6 w-6 text-teal" />
          </div>
          <blockquote className="font-display text-4xl font-extrabold leading-[1.15] tracking-tight">
            “The right opportunity can change the direction of a life.”
          </blockquote>
          <p className="mt-5 max-w-md text-sm leading-relaxed text-cream/60">
            Edlegna connects your profile, interests and goals with scholarships — and helps you
            understand your eligibility before you invest hours in an application.
          </p>

          <div className="mt-9 grid gap-3 sm:grid-cols-2">
            {[
              { icon: BrainCircuit, text: "Semantic AI search" },
              { icon: BadgeCheck, text: "Rule-based eligibility" },
              { icon: Bookmark, text: "Save and compare" },
              { icon: CheckCircle2, text: "Local, private AI" },
            ].map((item) => (
              <div
                key={item.text}
                className="flex items-center gap-2.5 rounded-xl border border-cream/10 bg-cream/5 px-3.5 py-3 text-[12px] font-semibold text-cream/75"
              >
                <item.icon className="h-4 w-4 text-teal" /> {item.text}
              </div>
            ))}
          </div>
        </div>

        <div className="relative flex items-center gap-3 text-[11px] text-cream/40">
          <span className="h-px flex-1 bg-cream/10" />
          Because every opportunity matters.
          <span className="h-px flex-1 bg-cream/10" />
        </div>
      </div>
    </div>
  );
}
