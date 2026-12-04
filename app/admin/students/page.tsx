import Link from "next/link";
import {
  Bookmark,
  GraduationCap,
  MapPin,
  Search,
  Users,
} from "lucide-react";
import { getAdminStudents } from "@/lib/scholarships";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Students" };
export const dynamic = "force-dynamic";

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export default async function AdminStudentsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const search = q?.trim() ?? "";
  const students = await getAdminStudents(search);
  const withProfiles = students.filter((item) => item.profileUpdatedAt).length;

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-forest">
            Community overview
          </p>
          <h1 className="mt-2 flex items-center gap-2 font-display text-3xl font-extrabold tracking-tight text-charcoal">
            Students <Users className="h-5 w-5 text-forest" />
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            Registered student accounts and their stated academic context. Edlegna never displays private
            credentials, and profile fields remain optional.
          </p>
        </div>
        <div className="flex gap-1.5">
          <span className="chip-green">{students.length} shown</span>
          <span className="chip">{withProfiles} with profiles</span>
        </div>
      </section>

      <div className="rounded-2xl border border-line bg-white p-4 shadow-soft">
        <form action="/admin/students" className="relative w-full sm:max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            name="q"
            defaultValue={search}
            placeholder="Search by name or email…"
            className="input pl-10 pr-24"
          />
          <button
            type="submit"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg bg-forest px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-forest-dark"
          >
            Search
          </button>
        </form>
        {search && (
          <Link
            href="/admin/students"
            className="mt-2 inline-block text-[11px] font-bold text-forest hover:underline"
          >
            Clear search
          </Link>
        )}
      </div>

      {students.length === 0 ? (
        <div className="card flex flex-col items-center p-14 text-center">
          <Users className="h-9 w-9 text-muted/40" />
          <p className="mt-3 font-display text-base font-bold text-charcoal">No students found</p>
          <p className="mt-1 max-w-sm text-[12px] text-muted">
            {search
              ? `Nothing matches “${search}”. Try a different name or email.`
              : "Students appear here after they register."}
          </p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="hidden grid-cols-[1.6fr_1.4fr_1fr_0.7fr_0.6fr] gap-4 border-b border-line bg-cream/50 px-5 py-3 text-[10px] font-bold uppercase tracking-[0.12em] text-muted lg:grid">
            <span>Student</span>
            <span>Academic context</span>
            <span>Location</span>
            <span>Joined</span>
            <span className="text-right">Activity</span>
          </div>
          <ul className="divide-y divide-line/70">
            {students.map((student) => (
              <li
                key={student.id}
                className="grid gap-3 px-5 py-4 transition hover:bg-cream/30 lg:grid-cols-[1.6fr_1.4fr_1fr_0.7fr_0.6fr] lg:items-center lg:gap-4"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-forest-soft font-display text-[11px] font-extrabold text-forest">
                    {initials(student.fullName)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-bold text-charcoal">{student.fullName}</p>
                    <p className="truncate text-[10px] text-muted">{student.email}</p>
                  </div>
                </div>
                <div className="min-w-0 text-[11px] text-muted">
                  <p className="flex items-center gap-1.5 truncate font-semibold text-charcoal/80">
                    <GraduationCap className="h-3 w-3 shrink-0" />
                    {student.fieldOfStudy ?? "Field not added"}
                  </p>
                  <p className="truncate">
                    {[student.academicLevel, student.university].filter(Boolean).join(" · ") ||
                      "Academic details not added"}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-muted">
                  <MapPin className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">
                    {[student.nationality, student.countryOfResidence].filter(Boolean).join(" / ") ||
                      "Not shared"}
                  </span>
                </div>
                <div className="text-[11px] text-muted">{formatDate(student.createdAt)}</div>
                <div className="flex items-center gap-3 text-[10px] text-muted lg:justify-end">
                  <span className="inline-flex items-center gap-1">
                    <Bookmark className="h-3 w-3" /> {student.bookmarkCount}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Search className="h-3 w-3" /> {student.searchCount}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="text-center text-[10px] text-muted/70">
        Student profile data is used only for recommendations and eligibility guidance.
      </p>
    </div>
  );
}
