import Link from "next/link";
import { Bell, CalendarDays } from "lucide-react";
import { requireStudent } from "@/lib/auth";
import { getStudentNotifications } from "@/lib/scholarships";

export const metadata = { title: "Notifications" };
export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const session = await requireStudent("/notifications");
  const notifications = await getStudentNotifications(session.userId);

  return (
    <div className="space-y-6">
      <section>
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-forest">Student workspace</p>
        <h1 className="mt-2 flex items-center gap-2 font-display text-3xl font-extrabold text-charcoal">
          Notifications <Bell className="h-5 w-5 text-gold" />
        </h1>
        <p className="mt-1 text-sm text-muted">Deadline reminders for saved scholarships with upcoming application dates.</p>
      </section>
      {notifications.length === 0 ? (
        <div className="card flex flex-col items-center p-12 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-forest-soft text-forest"><Bell className="h-5 w-5" /></span>
          <h2 className="mt-4 font-display text-lg font-bold text-charcoal">No deadline alerts</h2>
          <p className="mt-1 max-w-sm text-[13px] text-muted">Save scholarships or return later when deadlines enter the next 30 days.</p>
          <Link href="/bookmarks" className="btn-primary btn-sm mt-5">View saved scholarships</Link>
        </div>
      ) : (
        <div className="grid gap-3">
          {notifications.map((item) => (
            <Link key={item.id} href={`/scholarships/${item.id}`} className="card flex items-center gap-4 p-5 transition hover:border-forest/30">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold-soft text-gold"><CalendarDays className="h-5 w-5" /></span>
              <div className="min-w-0 flex-1">
                <p className="font-display text-sm font-bold text-charcoal">{item.title}</p>
                <p className="mt-1 text-[12px] text-muted">Deadline {item.applicationDeadline} · {item.daysLeft} days left</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
