import Link from "next/link";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      role="img"
      aria-label="Edlegna logo mark"
      className={cn("h-10 w-10 shrink-0", className)}
    >
      <rect width="64" height="64" rx="16" fill="#0B6D4F" />
      <path
        d="M17 18h27M17 32h20M17 46h27"
        stroke="#F8F6EF"
        strokeWidth="7.5"
        strokeLinecap="round"
      />
      <path
        d="M42 44c-8 8-19 6-25 0"
        stroke="#D44F37"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M49 10l1.7 4.9L56 17l-5.3 2.1L49 24l-1.7-4.9L42 17l5.3-2.1z"
        fill="#D44F37"
      />
      <circle cx="38" cy="25" r="3" fill="#14B8A6" />
    </svg>
  );
}

export function Logo({
  className,
  compact = false,
  light = false,
}: {
  className?: string;
  compact?: boolean;
  light?: boolean;
}) {
  return (
    <Link href="/" className={cn("group inline-flex items-center gap-2.5", className)} aria-label="Edlegna home">
      <LogoMark className={compact ? "h-9 w-9" : "h-11 w-11"} />
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-display text-[23px] font-extrabold tracking-[-0.045em]",
            light ? "text-cream" : "text-forest",
            compact && "text-xl",
          )}
        >
          Edlegna
        </span>
        <span
          className={cn(
            "amharic mt-1 text-[13px] leading-none",
            light ? "text-cream/70" : "text-forest/65",
            compact && "text-[11px]",
          )}
        >
          እድለኛ
        </span>
      </span>
    </Link>
  );
}
