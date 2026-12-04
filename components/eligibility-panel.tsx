import Link from "next/link";
import { ArrowRight, Info, ShieldAlert } from "lucide-react";
import type { EligibilitySummary } from "@/lib/types";
import { CheckStatusIcon, EligibilityBadge } from "@/components/eligibility-badge";

export function EligibilityPanel({
  summary,
  compact = false,
  showDisclaimer = true,
}: {
  summary: EligibilitySummary | null;
  compact?: boolean;
  showDisclaimer?: boolean;
}) {
  if (!summary || summary.checks.length === 0) {
    return (
      <div className="rounded-2xl border border-line bg-cream/50 p-5">
        <h3 className="font-display text-sm font-bold text-charcoal">Eligibility check</h3>
        <p className="mt-2 text-[12px] leading-relaxed text-muted">
          This scholarship does not publish structured eligibility rules yet. Review the requirements
          on the official provider page before applying.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-line bg-white p-5 shadow-soft">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-sm font-bold text-charcoal">Eligibility check</h3>
          <p className="mt-1 text-[11px] leading-relaxed text-muted">
            Compared with your profile, requirement by requirement.
          </p>
        </div>
        <EligibilityBadge status={summary.overall} compact />
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2">
        {[
          { label: "Met", value: summary.satisfied, tone: "bg-forest-soft text-forest" },
          { label: "Not met", value: summary.notSatisfied, tone: "bg-danger-soft text-danger" },
          { label: "Unknown", value: summary.unknown, tone: "bg-warning-soft text-warning" },
        ].map((item) => (
          <div key={item.label} className={`rounded-xl px-3 py-2.5 text-center ${item.tone}`}>
            <p className="font-display text-lg font-extrabold leading-none">{item.value}</p>
            <p className="mt-1 text-[10px] font-semibold">{item.label}</p>
          </div>
        ))}
      </div>

      {summary.overall === "not_eligible" && (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-danger/15 bg-danger-soft px-3.5 py-3 text-[11px] leading-relaxed text-danger">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Based on your profile, at least one requirement is not met. Double-check the details — or
            explore other opportunities that fit you better.
          </span>
        </div>
      )}

      <ul className={`mt-4 space-y-3 ${compact ? "max-h-[320px] overflow-y-auto pr-1" : ""}`}>
        {summary.checks.map((check) => (
          <li key={check.requirementId} className="flex gap-3">
            <CheckStatusIcon status={check.status} />
            <div className="min-w-0">
              <p className="text-[12px] font-semibold leading-snug text-charcoal">{check.description}</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-muted">{check.explanation}</p>
              {check.actual && (
                <p className="mt-0.5 text-[10px] font-medium text-charcoal/50">Your profile: {check.actual}</p>
              )}
              {check.status === "unknown" && check.requirementType !== "other" && (
                <Link
                  href="/profile"
                  className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold text-forest hover:underline"
                >
                  Add this to your profile <ArrowRight className="h-3 w-3" />
                </Link>
              )}
            </div>
          </li>
        ))}
      </ul>

      {showDisclaimer && (
        <p className="mt-4 flex items-start gap-1.5 border-t border-line/70 pt-3 text-[10px] leading-relaxed text-muted">
          <Info className="mt-0.5 h-3 w-3 shrink-0" />
          Eligibility results are guidance only. Always confirm the final criteria with the scholarship
          provider.
        </p>
      )}
    </div>
  );
}
