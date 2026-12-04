import Link from "next/link";
import {
  Bookmark,
  CalendarDays,
  ExternalLink,
  GraduationCap,
  Pencil,
  PlusCircle,
  Search,
  ShieldCheck,
} from "lucide-react";
import { getAdminScholarships } from "@/lib/scholarships";
import { DeactivateScholarshipButton } from "@/components/admin-scholarship-actions";
import { cn, formatDate } from "@/lib/utils";

export const metadata = { title: "Manage scholarships" };
export const dynamic = "force-dynamic";

function statusChip(status: string) {
  if (status === "active") return <span className="chip-green">Active</span>;
  if (status === "inactive") return <span className="chip-danger">Inactive</span>;
  return <span className="chip-warning">Expired</span>;
}

export default async function AdminScholarshipsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const search = q?.trim() ?? "";
  const scholarships = await getAdminScholarships(search);

  const active = scholarships.filter((item) => item.status === "active").length;
  const inactive = scholarships.filter((item) => item.status === "inactive").length;

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-forest">
            Catalogue management
          </p>
          <h1 className="mt-2 flex items-center gap-2 font-display text-3xl font-extrabold tracking-tight text-charcoal">
            Scholarships <GraduationCap className="h-5 w-5 text-forest" />
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            Create, edit and deactivate scholarship records. Deactivating hides a record from students while
            preserving bookmarks and history.
          </p>
        </div>
        <Link href="/admin/scholarships/new" className="btn-primary shrink-0">
          <PlusCircle className="h-4 w-4" /> New scholarship
        </Link>
      </section>

      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-4 shadow-soft sm:flex-row sm:items-center sm:justify-between">
        <form action="/admin/scholarships" className="relative w-full sm:max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            name="q"
            defaultValue={search}
            placeholder="Search by title, provider or destination…"
            className="input pl-10 pr-24"
          />
          <button
            type="submit"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg bg-forest px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-forest-dark"
          >
            Search
          </button>
        </form>
        <div className="flex items-center gap-1.5">
          <span className="chip-green">{active} active</span>
          <span className="chip">{scholarships.length} shown</span>
          {inactive > 0 && <span className="chip-danger">{inactive} inactive</span>}
          {search && (
            <Link href="/admin/scholarships" className="text-[11px] font-bold text-forest hover:underline">
              Clear
            </Link>
          )}
        </div>
      </div>

      {scholarships.length === 0 ? (
        <div className="card flex flex-col items-center p-14 text-center">
          <GraduationCap className="h-9 w-9 text-muted/40" />
          <p className="mt-3 font-display text-base font-bold text-charcoal">No scholarships found</p>
          <p className="mt-1 max-w-sm text-[12px] text-muted">
            {search
              ? `Nothing matches “${search}”. Try a different term.`
              : "Create the first scholarship record to get started."}
          </p>
          <Link href="/admin/scholarships/new" className="btn-primary btn-sm mt-4">
            Add scholarship
          </Link>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="hidden grid-cols-[1.8fr_1fr_0.9fr_0.7fr_0.7fr_auto] gap-4 border-b border-line bg-cream/50 px-5 py-3 text-[10px] font-bold uppercase tracking-[0.12em] text-muted lg:grid">
            <span>Scholarship</span>
            <span>Provider</span>
            <span>Deadline</span>
            <span>Status</span>
            <span>Activity</span>
            <span className="text-right">Actions</span>
          </div>
          <ul className="divide-y divide-line/70">
            {scholarships.map((item) => (
              <li
                key={item.id}
                className="grid gap-3 px-5 py-4 transition hover:bg-cream/30 lg:grid-cols-[1.8fr_1fr_0.9fr_0.7fr_0.7fr_auto] lg:items-center lg:gap-4"
              >
                <div className="min-w-0">
                  <Link
                    href={`/scholarships/${item.id}`}
                    className="line-clamp-1 text-[13px] font-bold text-charcoal transition hover:text-forest"
                  >
                    {item.title}
                  </Link>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] text-muted">{item.studyDestination}</span>
                    <span className="text-[10px] text-muted/40">·</span>
                    <span className="text-[10px] text-muted">{item.studyLevels.join(", ")}</span>
                    <span className="text-[10px] text-muted/40">·</span>
                    <span className="text-[10px] text-muted">{item.fundingType}</span>
                  </div>
                </div>
                <div className="min-w-0 text-[11px] text-muted">
                  <p className="truncate font-semibold text-charcoal/80">{item.provider}</p>
                  <p className="text-[10px]">{item.fieldsOfStudy.slice(0, 2).join(", ")}</p>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-muted">
                  <CalendarDays className="h-3.5 w-3.5" /> {formatDate(item.applicationDeadline)}
                </div>
                <div>{statusChip(item.status)}</div>
                <div className="flex items-center gap-3 text-[10px] text-muted">
                  <span className="inline-flex items-center gap-1">
                    <Bookmark className="h-3 w-3" /> {item.bookmarkCount}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className="h-3 w-3" /> {item.requirementCount}
                  </span>
                </div>
                <div className="flex items-center justify-end gap-1">
                  <Link
                    href={`/admin/scholarships/${item.id}/edit`}
                    className={cn(
                      "flex h-8 w-8 items-center justify-center rounded-full text-muted transition hover:bg-forest-soft hover:text-forest",
                    )}
                    aria-label={`Edit ${item.title}`}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Link>
                  <a
                    href={item.officialUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex h-8 w-8 items-center justify-center rounded-full text-muted transition hover:bg-cream-dark hover:text-charcoal"
                    aria-label={`Open official page for ${item.title}`}
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  <DeactivateScholarshipButton
                    scholarshipId={item.id}
                    title={item.title}
                    status={item.status}
                    compact
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="text-center text-[10px] text-muted/70">
        Deactivated records remain in the database so historical bookmarks and search history stay intact.
      </p>
    </div>
  );
}
