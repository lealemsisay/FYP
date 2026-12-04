import Link from "next/link";
import { History, Search } from "lucide-react";
import { requireStudent } from "@/lib/auth";
import { getSearchHistory } from "@/lib/scholarships";
import { HistoryList } from "@/components/history-list";

export const metadata = { title: "Search history" };
export const dynamic = "force-dynamic";

export default async function HistoryPage() {
  const session = await requireStudent("/history");
  const history = await getSearchHistory(session.userId, 50);

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-forest">Your library</p>
          <h1 className="mt-2 flex items-center gap-2 font-display text-3xl font-extrabold tracking-tight text-charcoal">
            Search history <History className="h-5 w-5 text-teal" />
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            Revisit past searches and continue where you left off. Only searches made while signed in are
            stored.
          </p>
        </div>
        <Link href="/search" className="btn-primary shrink-0">
          <Search className="h-4 w-4" /> New search
        </Link>
      </section>

      {history.length === 0 ? (
        <div className="card flex flex-col items-center p-14 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-soft text-teal">
            <History className="h-6 w-6" />
          </span>
          <h2 className="mt-4 font-display text-lg font-bold text-charcoal">No searches yet</h2>
          <p className="mt-1 max-w-sm text-[13px] leading-relaxed text-muted">
            Try describing the scholarship you are looking for. Your searches will appear here so you can
            pick up where you left off.
          </p>
          <Link href="/search" className="btn-primary btn-sm mt-5">
            Start searching
          </Link>
        </div>
      ) : (
        <HistoryList history={history} />
      )}
    </div>
  );
}
