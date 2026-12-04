import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { AuthShell } from "@/components/auth-shell";
import { RegisterForm } from "@/components/register-form";

export const metadata = { title: "Create account" };

export default async function RegisterPage() {
  const session = await getSession();
  if (session) redirect(session.role === "admin" ? "/admin" : "/dashboard");

  return (
    <AuthShell
      title="Create your account"
      subtitle="One free profile. Personalised recommendations, semantic search and honest eligibility checks."
      footer="Your profile is private and only used to match you with opportunities."
    >
      <RegisterForm />
    </AuthShell>
  );
}
