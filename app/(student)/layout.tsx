import { requireStudent } from "@/lib/auth";
import { getProfile, getSavedCount, getStudentNotifications } from "@/lib/scholarships";
import { profileCompleteness } from "@/lib/eligibility";
import { StudentShell } from "@/components/student-shell";

export const dynamic = "force-dynamic";

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const session = await requireStudent();
  const [profile, savedCount, notifications] = await Promise.all([
    getProfile(session.userId),
    getSavedCount(session.userId),
    getStudentNotifications(session.userId),
  ]);

  return (
    <StudentShell
      session={{
        fullName: session.fullName,
        email: session.email,
        profilePictureUrl: session.profilePictureUrl ?? null,
      }}
      completeness={profileCompleteness(profile)}
      savedCount={savedCount}
      notifications={notifications}
    >
      {children}
    </StudentShell>
  );
}
