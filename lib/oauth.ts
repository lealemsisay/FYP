import { createHash, randomBytes } from "node:crypto";
import { createRemoteJWKSet, jwtVerify } from "jose";

export const GOOGLE_OAUTH_STATE_COOKIE = "edlegna_google_oauth_state";
export const GOOGLE_OAUTH_VERIFIER_COOKIE = "edlegna_google_oauth_verifier";
export const GOOGLE_OAUTH_NEXT_COOKIE = "edlegna_google_oauth_next";
export const GOOGLE_OAUTH_LINK_COOKIE = "edlegna_google_oauth_link";
export const GOOGLE_OAUTH_SECONDS = 60 * 10;

const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_JWKS_URL = "https://www.googleapis.com/oauth2/v3/certs";
const GOOGLE_ISSUERS = ["https://accounts.google.com", "accounts.google.com"];

const googleJwks = createRemoteJWKSet(new URL(GOOGLE_JWKS_URL));

export interface GoogleProfile {
  sub: string;
  email: string;
  emailVerified: boolean;
  name: string;
  picture: string | null;
}

export function appBaseUrl() {
  return (process.env.NEXT_PUBLIC_APP_URL ?? process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

export function googleRedirectUri() {
  return process.env.GOOGLE_REDIRECT_URI ?? `${appBaseUrl()}/api/auth/google/callback`;
}

export function googleOAuthConfigured() {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

export function randomOAuthToken() {
  return randomBytes(32).toString("base64url");
}

export function pkceChallenge(verifier: string) {
  return createHash("sha256").update(verifier).digest("base64url");
}

export function googleAuthorizationUrl(params: { state: string; codeVerifier: string; link?: boolean }) {
  const query = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID ?? "",
    redirect_uri: googleRedirectUri(),
    response_type: "code",
    scope: "openid email profile",
    state: params.state,
    code_challenge: pkceChallenge(params.codeVerifier),
    code_challenge_method: "S256",
    access_type: "offline",
    include_granted_scopes: "true",
    prompt: params.link ? "select_account consent" : "select_account",
    // Intentionally no `hd` restriction: @gmail.com, Dilla University and any other verified Google account are accepted.
  });
  return `${GOOGLE_AUTH_URL}?${query.toString()}`;
}

export async function exchangeGoogleCode(code: string, codeVerifier: string) {
  const body = new URLSearchParams({
    code,
    client_id: process.env.GOOGLE_CLIENT_ID ?? "",
    client_secret: process.env.GOOGLE_CLIENT_SECRET ?? "",
    redirect_uri: googleRedirectUri(),
    grant_type: "authorization_code",
    code_verifier: codeVerifier,
  });
  const response = await fetch(GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  const data = (await response.json().catch(() => null)) as { id_token?: string; error?: string } | null;
  if (!response.ok || !data?.id_token) {
    throw new Error(data?.error ?? `Google token exchange failed (${response.status})`);
  }
  return data.id_token;
}

export async function verifyGoogleIdToken(idToken: string): Promise<GoogleProfile> {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) throw new Error("GOOGLE_CLIENT_ID is not configured");
  const { payload } = await jwtVerify(idToken, googleJwks, {
    issuer: GOOGLE_ISSUERS,
    audience: clientId,
  });
  const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
  const sub = typeof payload.sub === "string" ? payload.sub : "";
  if (!email || !sub) throw new Error("Google account did not provide an email address");
  const emailVerified =
    payload.email_verified === true || String(payload.email_verified ?? "").toLowerCase() === "true";
  const name =
    typeof payload.name === "string" && payload.name.trim()
      ? payload.name.trim()
      : email.split("@")[0] || "Edlegna student";
  const picture = typeof payload.picture === "string" && payload.picture.trim() ? payload.picture : null;
  return { sub, email, emailVerified, name, picture };
}
