import { Plus, ShieldCheck } from "lucide-react";

export const metadata = { title: "Eligibility criteria" };

export default function EligibilityCriteriaPage() {
  return (
    <div className="space-y-6">
      <section className="flex items-end justify-between gap-4">
        <div><p className="text-[11px] font-bold uppercase tracking-[0.16em] text-forest">Rule management</p><h1 className="mt-2 font-display text-3xl font-extrabold text-charcoal">Eligibility criteria</h1><p className="mt-1 text-sm text-muted">Structured rules used to evaluate scholarship profiles.</p></div>
        <button type="button" className="btn-primary btn-sm"><Plus className="h-4 w-4" /> Add rule</button>
      </section>
      <div className="grid gap-4 md:grid-cols-3">
        {["Study level","Field of study","Nationality","GPA","English proficiency","Residence"].map((item) => (
          <div key={item} className="card p-5"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest-soft text-forest"><ShieldCheck className="h-4 w-4" /></span><h2 className="mt-4 font-display text-sm font-bold text-charcoal">{item}</h2><p className="mt-1 text-[12px] text-muted">Structured deterministic rule available for scholarship dossiers.</p></div>
        ))}
      </div>
    </div>
  );
}
