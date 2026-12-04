import { AuthShell } from "@/components/auth-shell";
import { TwoFactorForm } from "@/components/two-factor-form";

export const metadata = { title: "Two-factor authentication" };

export default async function TwoFactorPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : undefined;
  return (
    <AuthShell
      title="Two-factor authentication"
      subtitle="Confirm it’s you with a code from Google Authenticator."
      footer="This extra check protects your account after Google sign-in or password sign-in."
    >
      <TwoFactorForm next={safeNext} />
    </AuthShell>
  );
}
