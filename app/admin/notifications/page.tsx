"use client";

import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { csrfFetch } from "@/lib/csrf-client";

interface Notification { id: string; title: string; message: string; type: string; read_at: string | null; created_at: string }

export default function AdminNotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);

  async function load() {
    const response = await fetch("/api/notifications", { credentials: "same-origin", cache: "no-store" });
    const data = await response.json();
    if (response.ok) setNotifications(data.notifications ?? []);
  }

  useEffect(() => {
    let cancelled = false;
    fetch("/api/notifications", { credentials: "same-origin", cache: "no-store" })
      .then((response) => response.json())
      .then((data) => {
        if (!cancelled) setNotifications(data.notifications ?? []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  async function markAllRead() {
    await csrfFetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ all: true }),
    });
    await load();
  }

  return (
    <div className="space-y-6">
      <section className="flex items-end justify-between gap-4">
        <div><p className="text-[11px] font-bold uppercase tracking-[0.16em] text-forest">Administration</p><h1 className="mt-2 flex items-center gap-2 font-display text-3xl font-extrabold text-charcoal">Notifications <Bell className="h-5 w-5 text-gold" /></h1></div>
        {notifications.some((item) => !item.read_at) ? <button type="button" onClick={markAllRead} className="btn-secondary btn-sm">Mark all read</button> : null}
      </section>
      {notifications.length === 0 ? (
        <div className="card flex flex-col items-center p-12 text-center"><span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-forest-soft text-forest"><Bell className="h-5 w-5" /></span><h2 className="mt-4 font-display text-lg font-bold text-charcoal">No new system alerts</h2><p className="mt-1 text-[13px] text-muted">Catalogue and service notifications will appear here.</p></div>
      ) : (
        <div className="space-y-3">
          {notifications.map((item) => (
            <div key={item.id} className={`card p-5 ${item.read_at ? "opacity-70" : "border-forest/30"}`}>
              <h2 className="font-display text-sm font-bold text-charcoal">{item.title}</h2>
              <p className="mt-1 text-[12px] text-muted">{item.message}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
