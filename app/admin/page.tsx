import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  BrainCircuit,
  CalendarDays,
  GraduationCap,
  PlusCircle,
  Search,
  ShieldAlert,
  Users,
} from "lucide-react";
import { getAdminStats } from "@/lib/scholarships";
import { getCachedAiHealth } from "@/lib/ai";
import { formatDate, deadlineLabel } from "@/lib/utils";

export const metadata = { title: "Admin overview" };
export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const [stats, health] = await Promise.all([getAdminStats(), getCachedAiHealth()]);

  const cards = [
    { label: "Total scholarships", value: stats.total, icon: GraduationCap, tone: "text-forest", bg: "bg-forest-soft" },
    { label: "Active listings", value: stats.active, icon: ShieldAlert, tone: "text-teal", bg: "bg-teal-soft" },
    { label: "Registered students", value: stats.students, icon: Users, tone: "text-gold", bg: "bg-gold-soft" },
    { label: "Saved scholarships", value: stats.bookmarks, icon: Bookmark, tone: "text-charcoal", bg: "bg-cream-dark" },
  ];

  return (
    <div className="space-y-7">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-forest">
            Administrator console
          </p>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-charcoal">
            Platform overview
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            Keep the scholarship catalogue accurate, review deadlines, and monitor the semantic service.
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/admin/scholarships/new" className="btn-primary">
            <PlusCircle className="h-4 w-4" /> Add scholarship
          </Link>
          <Link href="/admin/scholarships" className="btn-secondary">
            Manage all
          </Link>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="rounded-2xl border border-line bg-white p-5 shadow-soft">
            <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${card.bg} ${card.tone}`}>
              <card.icon className="h-5 w-5" />
            </span>
            <p className="mt-4 font-display text-3xl font-extrabold text-charcoal">{card.value}</p>
            <p className="text-[12px] font-semibold text-charcoal/70">{card.label}</p>
          </div>
        ))}
      </section>

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <div>
              <h2 className="flex items-center gap-2 font-display text-base font-bold text-charcoal">
                <CalendarDays className="h-4 w-4 text-forest" /> Upcoming deadlines
              </h2>
              <p className="text-[11px] text-muted">Active listings closing soon</p>
            </div>
            <Link
              href="/admin/scholarships"
              className="text-[11px] font-bold text-forest hover:underline"
            >
              View all
            </Link>
          </div>
          {stats.upcoming.length === 0 ? (
            <p className="px-5 py-10 text-center text-[12px] text-muted">
              No upcoming deadlines. Add an active scholarship with a future deadline.
            </p>
          ) : (
            <ul className="divide-y divide-line/70">
              {stats.upcoming.map((item) => (
                <li key={item.id} className="flex items-center gap-3 px-5 py-3.5">
                  <span className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-xl bg-cream text-forest">
                    <span className="text-[9px] font-bold uppercase leading-none">
                      {new Date(item.applicationDeadline ?? "").toLocaleDateString("en-GB", {
                        month: "short",
                      })}
                    </span>
                    <span className="mt-0.5 font-display text-sm font-extrabold leading-none">
                      {item.applicationDeadline
                        ? new Date(item.applicationDeadline).getDate()
                        : "—"}
                    </span>
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold text-charcoal">{item.title}</p>
                    <p className="text-[10px] text-muted">
                      {item.provider} · {item.studyDestination}
                    </p>
                  </div>
                  <span className="shrink-0 text-[10px] font-bold text-gold">
                    {deadlineLabel(item.applicationDeadline)}
                  </span>
                  <Link
                    href={`/admin/scholarships/${item.id}/edit`}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-forest-soft hover:text-forest"
                    aria-label={`Edit ${item.title}`}
                  >
                    <ArrowUpRight className="h-4 w-4" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <aside className="space-y-4">
          <div className="card p-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-base font-bold text-charcoal">
                <BrainCircuit className="h-4 w-4 text-forest" /> Semantic service
              </h2>
              <span className={health.available ? "chip-green" : "chip-warning"}>
                {health.available ? "Online" : "Offline"}
              </span>
            </div>
            <div className="mt-3 space-y-2 text-[11px]">
              <div className="flex items-center justify-between">
                <span className="text-muted">Model</span>
                <span className="max-w-[180px] truncate text-right font-semibold text-charcoal">
                  {health.model ?? "all-MiniLM-L6-v2"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted">Model loaded</span>
                <span className="font-semibold text-charcoal">{health.modelLoaded ? "Yes" : "On first request"}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted">Dimensions</span>
                <span className="font-semibold text-charcoal">{health.dimensions ?? "—"}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted">Device</span>
                <span className="font-semibold text-charcoal">{health.device ?? "cpu"}</span>
              </div>
            </div>
            {!health.available && (
              <p className="mt-3 rounded-lg bg-warning-soft px-3 py-2 text-[10px] leading-relaxed text-warning">
                Start the Python service with <code className="font-bold">npm run ai:dev</code> to enable
                semantic ranking.
              </p>
            )}
          </div>

          <div className="card p-5">
            <h2 className="font-display text-base font-bold text-charcoal">Platform activity</h2>
            <div className="mt-3 space-y-2.5 text-[12px]">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-muted">
                  <Search className="h-3.5 w-3.5" /> Searches recorded
                </span>
                <span className="font-bold text-charcoal">{stats.searches}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-muted">
                  <Bookmark className="h-3.5 w-3.5" /> Bookmarks
                </span>
                <span className="font-bold text-charcoal">{stats.bookmarks}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-muted">
                  <ShieldAlert className="h-3.5 w-3.5" /> Inactive listings
                </span>
                <span className="font-bold text-charcoal">{stats.inactive}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-muted">
                  <CalendarDays className="h-3.5 w-3.5" /> Past deadlines
                </span>
                <span className="font-bold text-charcoal">{stats.expired}</span>
              </div>
            </div>
            <p className="mt-3 border-t border-line/70 pt-3 text-[10px] text-muted">
              Last refreshed {formatDate(new Date())}
            </p>
          </div>

          <Link
            href="/admin/students"
            className="group flex items-center justify-between rounded-2xl border border-forest/15 bg-forest-soft p-5 transition hover:border-forest/30"
          >
            <div>
              <p className="font-display text-sm font-bold text-forest">Student accounts</p>
              <p className="mt-0.5 text-[11px] text-forest/70">{stats.students} registered students</p>
            </div>
            <ArrowRight className="h-4 w-4 text-forest transition group-hover:translate-x-0.5" />
          </Link>
        </aside>
      </div>
    </div>
  );
}
