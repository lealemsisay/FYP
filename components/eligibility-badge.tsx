import type { EligibilitySummary } from "@/lib/types";
import { CheckCircle2, HelpCircle, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

const config = {
  eligible: {
    label: "Meets known requirements",
    short: "Eligible",
    className: "bg-forest-soft text-forest",
    Icon: CheckCircle2,
  },
  not_eligible: {
    label: "Does not meet a requirement",
    short: "Not eligible",
    className: "bg-danger-soft text-danger",
    Icon: XCircle,
  },
  needs_information: {
    label: "More information needed",
    short: "Needs info",
    className: "bg-warning-soft text-warning",
    Icon: HelpCircle,
  },
} as const;

export function EligibilityBadge({
  status,
  compact = false,
  className,
}: {
  status: EligibilitySummary["overall"];
  compact?: boolean;
  className?: string;
}) {
  const item = config[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold",
        item.className,
        className,
      )}
    >
      <item.Icon className="h-3.5 w-3.5" />
      {compact ? item.short : item.label}
    </span>
  );
}

export function CheckStatusIcon({ status }: { status: "satisfied" | "not_satisfied" | "unknown" }) {
  if (status === "satisfied") {
    return (
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-forest-soft text-forest">
        <CheckCircle2 className="h-4 w-4" />
      </span>
    );
  }
  if (status === "not_satisfied") {
    return (
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-danger-soft text-danger">
        <XCircle className="h-4 w-4" />
      </span>
    );
  }
  return (
    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-warning-soft text-warning">
      <HelpCircle className="h-4 w-4" />
    </span>
  );
}
