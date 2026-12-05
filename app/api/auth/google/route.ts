import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getSession, safeRedirectTarget } from "@/lib/auth";
import {
  GOOGLE_OAUTH_LINK_COOKIE,
  GOOGLE_OAUTH_NEXT_COOKIE,
  GOOGLE_OAUTH_SECONDS,
  GOOGLE_OAUTH_STATE_COOKIE,
  GOOGLE_OAUTH_VERIFIER_COOKIE,
  appBaseUrl,
  googleAuthorizationUrl,
  googleOAuthConfigured,
  randomOAuthToken,
} from "@/lib/oauth";
import { enforceRateLimit, rateLimitConfig, RATE_LIMIT_DEFAULTS, authRateLimitKey } from "@/lib/rate-limit";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const limited = await enforceRateLimit({
    key: authRateLimitKey("google_oauth_init", request),
    ...rateLimitConfig("GOOGLE_OAUTH_INIT", RATE_LIMIT_DEFAULTS.GOOGLE_OAUTH_INIT),
  });
  if (limited) return limited;
  const link = url.searchParams.get("link") === "1";
  const next = safeRedirectTarget(url.searchParams.get("next"), link ? "/security" : "/dashboard");

  if (!googleOAuthConfigured()) {
    return NextResponse.redirect(
      `${appBaseUrl()}/login?error=${encodeURIComponent("Google OAuth is not configured. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.")}`,
    );
  }

  if (link) {
    const session = await getSession();
    if (!session) return NextResponse.redirect(`${appBaseUrl()}/login?next=${encodeURIComponent("/security")}`);
  }

  const state = randomOAuthToken();
  const codeVerifier = randomOAuthToken();
  const store = await cookies();
  const base = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: GOOGLE_OAUTH_SECONDS,
  };

  store.set(GOOGLE_OAUTH_STATE_COOKIE, state, base);
  store.set(GOOGLE_OAUTH_VERIFIER_COOKIE, codeVerifier, base);
  store.set(GOOGLE_OAUTH_NEXT_COOKIE, next, base);
  store.set(GOOGLE_OAUTH_LINK_COOKIE, link ? "1" : "", base);

  return NextResponse.redirect(googleAuthorizationUrl({ state, codeVerifier, link }));
}
