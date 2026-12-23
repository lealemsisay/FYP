export const metadata = { title: "Reports" };
export default function ReportsPage() {
  return <div className="space-y-6"><section><p className="text-[11px] font-bold uppercase tracking-[0.16em] text-forest">Compliance</p><h1 className="mt-2 font-display text-3xl font-extrabold text-charcoal">Reports</h1><p className="mt-1 text-sm text-muted">Export and review catalogue, student and search reports.</p></section><div className="grid gap-4 md:grid-cols-3">{["Scholarship catalogue","Student registry","Search history"].map((title) => <div key={title} className="card p-5"><h2 className="font-display text-sm font-bold text-charcoal">{title}</h2><button type="button" className="btn-secondary btn-sm mt-4">Export demonstration</button></div>)}</div></div>;
}
