import { requireAdmin } from "@/lib/auth";
import { getAdminStats } from "@/lib/scholarships";
import { getCachedAiHealth } from "@/lib/ai";
import { AdminShell } from "@/components/admin-shell";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAdmin();
  const [stats, health] = await Promise.all([getAdminStats(), getCachedAiHealth()]);

  return (
    <AdminShell
      session={{ fullName: session.fullName, email: session.email }}
      counts={{ active: stats.active, total: stats.total, students: stats.students }}
      aiOnline={health.available}
    >
      {children}
    </AdminShell>
  );
}
