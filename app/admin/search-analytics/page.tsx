import { Search } from "lucide-react";
export const metadata = { title: "Search analytics" };
export default function SearchAnalyticsPage() {
  return <div className="space-y-6"><section><p className="text-[11px] font-bold uppercase tracking-[0.16em] text-forest">Analytics</p><h1 className="mt-2 font-display text-3xl font-extrabold text-charcoal">Search analytics</h1><p className="mt-1 text-sm text-muted">Review query volume and semantic search performance.</p></section><div className="grid gap-4 md:grid-cols-3">{["Queries recorded","Semantic results","Fallback searches"].map((label) => <div key={label} className="card p-5"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-soft text-teal"><Search className="h-4 w-4" /></span><p className="mt-4 font-display text-2xl font-extrabold text-charcoal">—</p><p className="text-[12px] font-semibold text-muted">{label}</p></div>)}</div></div>;
}
