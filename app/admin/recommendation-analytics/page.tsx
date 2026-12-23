import { BrainCircuit } from "lucide-react";
export const metadata = { title: "Recommendation analytics" };
export default function RecommendationAnalyticsPage() {
  return <div className="space-y-6"><section><p className="text-[11px] font-bold uppercase tracking-[0.16em] text-forest">Analytics</p><h1 className="mt-2 font-display text-3xl font-extrabold text-charcoal">Recommendation analytics</h1><p className="mt-1 text-sm text-muted">Monitor profile-based ranking and recommendation quality.</p></section><div className="card p-6"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest-soft text-forest"><BrainCircuit className="h-5 w-5" /></span><p className="mt-4 text-[13px] text-muted">Detailed model-quality metrics become available after recorded recommendation events are analysed.</p></div></div>;
}
