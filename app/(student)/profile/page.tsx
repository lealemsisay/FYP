import Link from "next/link";
import { ArrowLeft, Info, ShieldCheck, Sparkles } from "lucide-react";
import { requireStudent } from "@/lib/auth";
import { getProfile } from "@/lib/scholarships";
import { profileCompleteness } from "@/lib/eligibility";
import { ProfileForm } from "@/components/profile-form";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Your profile" };
export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const session = await requireStudent("/profile");
  const profile = await getProfile(session.userId);
  const completeness = profileCompleteness(profile);

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted transition hover:text-forest"
          >
            <ArrowLeft className="h-3 w-3" /> Back to dashboard
          </Link>
          <h1 className="mt-2 flex items-center gap-2 font-display text-3xl font-extrabold tracking-tight text-charcoal">
            Your profile <Sparkles className="h-5 w-5 text-gold" />
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            One profile powers semantic recommendations and rule-based eligibility. The more it knows,
            the fewer requirements stay “unknown”.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="chip-green">
            <ShieldCheck className="h-3 w-3" /> Private to this device
          </span>
          {profile?.updatedAt && (
            <span className="chip">Updated {formatDate(profile.updatedAt)}</span>
          )}
        </div>
      </section>

      <div className="flex items-start gap-2 rounded-xl border border-forest/15 bg-forest-soft/70 px-4 py-3 text-[12px] leading-relaxed text-forest">
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          Missing information is treated as <strong>unknown</strong>, not ineligible. Add details only
          when you are comfortable — every field is optional, and you can update them at any time.
          {completeness < 100
            ? ` Your profile is currently ${completeness}% complete.`
            : " Your profile is complete."}
        </p>
      </div>

      <ProfileForm
        profile={profile}
        fullName={session.fullName}
        email={session.email}
      />
    </div>
  );
}
