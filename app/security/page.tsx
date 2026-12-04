import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { query } from "@/lib/db";
import { googleOAuthConfigured } from "@/lib/oauth";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { SecuritySettings } from "@/components/security-settings";

export const metadata = { title: "Security settings" };
export const dynamic = "force-dynamic";

export default async function SecurityPage() {
  const session = await getSession();
  if (!session) redirect("/login?next=/security");

  const [userResult, oauthResult] = await Promise.all([
    query<{ totp_enabled: boolean; profile_picture_url: string | null }>(
      `SELECT totp_enabled, profile_picture_url FROM users WHERE id = $1`,
      [session.userId],
    ),
    query<{ provider_account_id: string }>(
      `SELECT provider_account_id FROM oauth_accounts WHERE user_id = $1 AND provider = 'google' LIMIT 1`,
      [session.userId],
    ),
  ]);

  return (
    <div className="min-h-screen bg-cream">
      <SiteHeader session={session} />
      <main className="mx-auto max-w-4xl px-5 py-10 lg:px-8">
        <p className="section-eyebrow">Account</p>
        <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-charcoal">Security settings</h1>
        <p className="mt-4 text-[14px] leading-relaxed text-muted">
          Manage Google sign-in, session logout, and optional Google Authenticator two-factor authentication.
        </p>
        <div className="mt-8">
          <SecuritySettings
            totpEnabled={Boolean(userResult.rows[0]?.totp_enabled)}
            googleConnected={oauthResult.rows.length > 0}
            googleConfigured={googleOAuthConfigured()}
          />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
