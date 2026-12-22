import { Bell } from "lucide-react";
export const metadata = { title: "Administrator notifications" };
export default function AdminNotificationsPage() {
  return <div className="space-y-6"><section><p className="text-[11px] font-bold uppercase tracking-[0.16em] text-forest">Administration</p><h1 className="mt-2 flex items-center gap-2 font-display text-3xl font-extrabold text-charcoal">Notifications <Bell className="h-5 w-5 text-gold" /></h1></section><div className="card flex flex-col items-center p-12 text-center"><span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-forest-soft text-forest"><Bell className="h-5 w-5" /></span><h2 className="mt-4 font-display text-lg font-bold text-charcoal">No new system alerts</h2><p className="mt-1 text-[13px] text-muted">Catalogue and service notifications will appear here.</p></div></div>;
}
