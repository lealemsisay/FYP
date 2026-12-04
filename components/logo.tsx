import Link from "next/link";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    // Use the original project-root asset unchanged; object-contain preserves its 2:1 proportions.
    <img
      src="/edilegna.jpg"
      alt="Edlegna logo"
      width={1774}
      height={887}
      className={cn("w-auto object-contain", className || "h-10")}
    />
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
      <LogoMark className={compact ? "h-9 w-auto" : "h-11 w-auto"} />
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
