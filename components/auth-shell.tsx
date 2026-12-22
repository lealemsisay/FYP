import Link from "next/link";
import { ArrowLeft } from "lucide-react";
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
    <div className="min-h-screen bg-cream">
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
    </div>
  );
}
