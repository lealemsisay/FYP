"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { cn } from "@/lib/utils";

const LOGO_SRC = "/edilegna.jpg";
const LOGO_WIDTH = 1774;
const LOGO_HEIGHT = 887;

export function LogoMark({ className }: { className?: string }) {
  const [enlarged, setEnlarged] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!enlarged) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setEnlarged(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [enlarged]);

  return (
    <>
      <button
        type="button"
        aria-label="Enlarge Edlegna logo"
        aria-expanded={enlarged}
        title="Click to enlarge logo"
        onClick={() => setEnlarged(true)}
        className={cn(
          "relative aspect-square shrink-0 overflow-hidden rounded-full border border-line bg-white p-1 shadow-soft outline-none transition hover:scale-[1.03] focus-visible:ring-4 focus-visible:ring-forest/15",
          className || "h-10 w-10",
        )}
      >
        <img
          src={LOGO_SRC}
          alt="Edlegna logo"
          width={LOGO_WIDTH}
          height={LOGO_HEIGHT}
          className="h-full w-full rounded-full object-contain"
        />
      </button>

      {enlarged &&
        mounted &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Edlegna logo enlarged"
            onClick={() => setEnlarged(false)}
            className="fixed inset-0 z-[2147483647] flex cursor-zoom-out items-center justify-center bg-charcoal/70 p-4 backdrop-blur-sm"
            style={{ position: "fixed", inset: 0 }}
          >
            <button
              type="button"
              aria-label="Minimize Edlegna logo"
              onClick={() => setEnlarged(false)}
              className="absolute inset-0 cursor-zoom-out"
            />
            <div className="relative aspect-square w-[min(88vw,88vh)] overflow-hidden rounded-full border border-cream/20 bg-white p-5 shadow-lift">
              <img
                src={LOGO_SRC}
                alt="Edlegna logo"
                width={LOGO_WIDTH}
                height={LOGO_HEIGHT}
                className="h-full w-full rounded-full object-contain"
              />
            </div>
          </div>,
          document.body,
        )}
    </>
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
    <div className={cn("group inline-flex items-center gap-2.5", className)}>
      <LogoMark className={compact ? "h-9 w-9" : "h-11 w-11"} />
      <Link href="/" className="flex flex-col leading-none" aria-label="Edlegna home">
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
      </Link>
    </div>
  );
}
