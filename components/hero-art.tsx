import { CheckCircle2, Sparkles, Star } from "lucide-react";

function StudentIllustration() {
  return (
    <svg viewBox="0 0 360 420" className="h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id="blazer" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stopColor="#F8F6EF" />
          <stop offset="100%" stopColor="#E9E2CF" />
        </linearGradient>
        <linearGradient id="screen" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stopColor="#14B8A6" />
          <stop offset="100%" stopColor="#0B6D4F" />
        </linearGradient>
      </defs>
      <circle cx="180" cy="185" r="142" fill="#0B6D4F" opacity="0.35" />
      <circle cx="180" cy="185" r="112" fill="#F8F6EF" opacity="0.12" />
      <path d="M80 320c30-70 70-105 120-105s92 32 122 105" fill="#F8F6EF" opacity="0.18" />
      <g>
        <path d="M118 398c2-65 24-108 62-108s60 43 62 108z" fill="url(#blazer)" />
        <path d="M180 292v106" stroke="#D8CFB8" strokeWidth="2" />
        <path d="M153 292l27 26 27-26-14-10h-26z" fill="#F8F6EF" />
        <path d="M162 288h36l-18 18z" fill="#D44F37" />
        <path d="M131 320c-14 10-20 30-20 55h22l10-48z" fill="#E9E2CF" />
        <path d="M229 320c14 10 20 30 20 55h-22l-10-48z" fill="#E9E2CF" />
        <rect x="160" y="256" width="40" height="42" rx="16" fill="#A86848" />
        <ellipse cx="180" cy="220" rx="52" ry="58" fill="#B87855" />
        <path d="M128 212c0-40 22-64 52-64s52 24 52 64c0-18-14-28-32-31-12 10-39 12-56 4-8 6-16 14-16 27z" fill="#241C18" />
        <path d="M156 168c12-10 36-12 48-2-8-18-28-24-44-18-9 4-16 11-20 22z" fill="#2F2520" />
        <path d="M212 200c10 8 12 28 4 42 8-4 12-12 12-24 0-10-6-18-16-18z" fill="#241C18" />
        <circle cx="160" cy="222" r="4" fill="#2E211C" />
        <circle cx="200" cy="222" r="4" fill="#2E211C" />
        <path d="M168 246c8 7 17 7 25 0" stroke="#6F3A2A" strokeWidth="3.2" strokeLinecap="round" fill="none" />
        <path d="M128 206c-6 24-2 52 8 66-14-8-20-28-18-50z" fill="#241C18" />
        <path d="M123 316c-38 2-64 22-73 44l35 18 48-28z" fill="#D44F37" opacity="0.9" />
        <path d="M134 340l-30 38 42 22 34-42z" fill="#F8F6EF" opacity="0.16" />
      </g>
      <g transform="translate(95 320) rotate(-6)">
        <rect x="0" y="0" width="190" height="104" rx="10" fill="#1F2937" />
        <rect x="8" y="8" width="174" height="88" rx="6" fill="url(#screen)" />
        <rect x="22" y="24" width="82" height="7" rx="3.5" fill="#F8F6EF" opacity="0.9" />
        <rect x="22" y="39" width="120" height="5" rx="2.5" fill="#F8F6EF" opacity="0.45" />
        <rect x="22" y="51" width="100" height="5" rx="2.5" fill="#F8F6EF" opacity="0.35" />
        <rect x="22" y="70" width="48" height="12" rx="6" fill="#F8F6EF" opacity="0.9" />
        <circle cx="158" cy="32" r="8" fill="#D44F37" />
      </g>
      <path d="M286 88l4 12 12 4-12 4-4 12-4-12-12-4 12-4z" fill="#D44F37" />
      <path d="M64 122l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#F8F6EF" opacity="0.6" />
    </svg>
  );
}

export function HeroArt({
  scholarshipCount,
  destinationCount,
}: {
  scholarshipCount: number;
  destinationCount: number;
}) {
  return (
    <div className="relative mx-auto w-full max-w-[520px]">
      <div className="relative aspect-[5/5.5] overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-forest via-forest to-forest-deep shadow-[0_40px_80px_-30px_rgba(11,109,79,0.55)]">
        <div className="pattern-dots absolute inset-0 opacity-60" />
        <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full border border-cream/10" />
        <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full border border-cream/10" />
        <div className="absolute -left-16 bottom-4 h-48 w-48 rounded-full bg-teal/15 blur-2xl" />
        <div className="absolute inset-x-8 top-8 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-cream/15 bg-cream/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-cream/80 backdrop-blur">
            <Sparkles className="h-3 w-3 text-teal" /> AI powered
          </span>
          <span className="flex items-center gap-1 text-[10px] font-semibold text-cream/60">
            <Star className="h-3 w-3 fill-gold text-gold" /> Built for Ethiopia
          </span>
        </div>
        <div className="absolute inset-x-0 bottom-0 h-[78%]">
          <StudentIllustration />
        </div>

        <div className="animate-float absolute left-4 top-[27%] w-[190px] rounded-2xl border border-white/50 bg-white/95 p-3.5 shadow-xl backdrop-blur">
          <div className="flex items-center justify-between">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-forest-soft font-display text-[9px] font-extrabold text-forest">
              CH
            </span>
            <span className="rounded-full bg-forest px-2 py-0.5 text-[9px] font-bold text-white">92% match</span>
          </div>
          <p className="mt-2 text-[11px] font-bold leading-snug text-charcoal">Chevening Scholarships</p>
          <p className="mt-0.5 text-[9px] text-muted">United Kingdom · Fully funded</p>
          <div className="mt-2 flex items-center gap-1 text-[9px] font-semibold text-forest">
            <CheckCircle2 className="h-3 w-3" /> Eligibility: 5 of 6 met
          </div>
        </div>

        <div
          className="animate-float absolute bottom-[13%] right-3 w-[176px] rounded-2xl border border-white/50 bg-white/95 p-3.5 shadow-xl backdrop-blur"
          style={{ animationDelay: "1.4s" }}
        >
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gold-soft text-gold">
              <Star className="h-4 w-4 fill-gold" />
            </span>
            <div>
              <p className="text-[10px] font-bold text-charcoal">Fully funded</p>
              <p className="text-[9px] text-muted">Tuition + stipend</p>
            </div>
          </div>
          <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-cream-dark">
            <div className="h-full w-[86%] rounded-full bg-forest" />
          </div>
          <p className="mt-1.5 text-[9px] font-semibold text-muted">Application readiness · 86%</p>
        </div>

        <div className="absolute bottom-5 left-5 flex items-center gap-3 rounded-2xl bg-forest-deep/70 px-3.5 py-2.5 backdrop-blur">
          <div>
            <p className="font-display text-lg font-extrabold text-cream">{scholarshipCount}+</p>
            <p className="text-[9px] uppercase tracking-wider text-cream/55">Scholarships</p>
          </div>
          <span className="h-7 w-px bg-cream/20" />
          <div>
            <p className="font-display text-lg font-extrabold text-cream">{destinationCount}+</p>
            <p className="text-[9px] uppercase tracking-wider text-cream/55">Destinations</p>
          </div>
        </div>
      </div>
    </div>
  );
}
