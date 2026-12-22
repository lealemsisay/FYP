import { Plus } from "lucide-react";

export const metadata = { title: "Categories and filters" };

export default function CategoriesPage() {
  return (
    <div className="space-y-6">
      <section className="flex items-end justify-between gap-4"><div><p className="text-[11px] font-bold uppercase tracking-[0.16em] text-forest">Taxonomy</p><h1 className="mt-2 font-display text-3xl font-extrabold text-charcoal">Categories & filters</h1><p className="mt-1 text-sm text-muted">Manage fields, destinations, funding types and study levels.</p></div><button type="button" className="btn-primary btn-sm"><Plus className="h-4 w-4" /> Add category</button></section>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">{["Study levels","Fields of study","Destinations","Funding types"].map((title) => <div key={title} className="card p-5"><h2 className="font-display text-sm font-bold text-charcoal">{title}</h2><p className="mt-2 text-[12px] text-muted">Values are used across search filters and scholarship forms.</p></div>)}</div>
    </div>
  );
}
