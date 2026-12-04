import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { AuthShell } from "@/components/auth-shell";
import { LoginForm } from "@/components/login-form";

export const metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const session = await getSession();
  if (session) redirect(session.role === "admin" ? "/admin" : "/dashboard");
  const { next, error } = await searchParams;
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : undefined;

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to continue discovering scholarships that fit your future."
      footer={
        <>
          Demo student: <span className="font-semibold text-charcoal">demo@edlegna.com</span> ·{" "}
          <span className="font-semibold text-charcoal">Student@12345</span>
        </>
      }
    >
      <LoginForm next={safeNext} initialError={error} />
    </AuthShell>
  );
}
