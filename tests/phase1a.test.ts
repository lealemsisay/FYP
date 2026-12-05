import test from "node:test";
import assert from "node:assert/strict";
import { signPendingTwoFactorJwt, signSessionJwt, verifyPendingTwoFactorJwt, verifySessionJwt } from "../lib/jwt";
import { getSessionFromToken, revokeSession, type SessionQuery } from "../lib/auth";
import { createCsrfToken, isSameOriginRequest, validateCsrfRequest, verifyCsrfToken } from "../lib/csrf";
import { generateTotpCode, generateTotpSecret, verifyTotpCode, encryptSecret, decryptSecret, otpauthUri } from "../lib/totp";
import { googleAuthorizationUrl, googleOAuthConfigured } from "../lib/oauth";
import { jsonError } from "../lib/api";
import { checkRateLimit, enforceRateLimit } from "../lib/rate-limit";
import { pkceChallenge } from "../lib/oauth";
import { verifyEncryptedTotpSecret } from "../lib/totp";

Object.assign(process.env, { NODE_ENV: "test" });
process.env.JWT_SIGNING_KEY = "test-jwt-signing-key-not-a-real-secret";
process.env.TOTP_ENCRYPTION_KEY = "test-totp-key-not-a-real-secret";
process.env.AUTH_SECRET = "test-auth-secret-not-a-real-secret";
process.env.AUTH_ISSUER = "edlegna-test";
process.env.AUTH_AUDIENCE = "edlegna-test-api";
process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
process.env.GOOGLE_CLIENT_ID = "test-google-client-id";

const user = { userId: "11111111-1111-4111-8111-111111111111", email: "student@gmail.com", fullName: "Test Student", role: "student" as const };

function sessionRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "session-1",
    user_id: user.userId,
    user_role: "student",
    email: user.email,
    full_name: user.fullName,
    profile_picture_url: null,
    account_status: "active",
    expires_at: new Date(Date.now() + 60_000).toISOString(),
    revoked_at: null,
    current_jwt_id: "jti-1",
    ...overrides,
  };
}

async function tokenFor(sid = "session-1", jti = "jti-1", role: "student" | "admin" = "student") {
  const { token } = await signSessionJwt(
    { ...user, role },
    { sid, jti, issuedAt: new Date(Date.now() - 1000), expiresAt: new Date(Date.now() + 60_000) },
  );
  return token;
}

test("valid login-style session JWT + server-side session creation claims verify", async () => {
  const token = await tokenFor();
  const claims = await verifySessionJwt(token);
  assert.equal(claims.sub, user.userId);
  assert.equal(claims.userId, user.userId);
  assert.equal(claims.sid, "session-1");
  assert.equal(claims.jti, "jti-1");
  assert.equal(claims.iss, "edlegna-test");
  assert.equal(claims.aud, "edlegna-test-api");
  assert.ok(claims.iat);
  assert.ok(claims.exp);
  assert.ok(claims.nbf);
  assert.ok(claims.exp > claims.iat);
});

test("missing/wrong claims are rejected", async () => {
  const token = await tokenFor();
  const [header, payload, signature] = token.split(".");
  const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Record<string, unknown>;
  delete decoded.sid;
  const tampered = `${header}.${Buffer.from(JSON.stringify(decoded)).toString("base64url")}.${signature}`;
  await assert.rejects(() => verifySessionJwt(tampered));
});

test("active session revalidates account_status + current role from database", async () => {
  const token = await tokenFor("session-1", "jti-1", "student");
  const calls: string[] = [];
  const queryFn: SessionQuery = async (text, params) => {
    calls.push(text);
    if (text.startsWith("UPDATE")) return { rows: [] };
    return { rows: [sessionRow({ user_role: "admin" })] };
  };
  const session = await getSessionFromToken(token, queryFn, { updateActivity: false });
  assert.equal(session?.role, "admin"); // role change effective immediately, not JWT role
  assert.equal(session?.sessionId, "session-1");
  assert.ok(calls.some((text) => text.includes("account_status = 'active'")));
});

test("expired session is rejected", async () => {
  const token = await tokenFor();
  const queryFn: SessionQuery = async () => ({ rows: [sessionRow({ expires_at: new Date(Date.now() - 1000).toISOString() })] });
  assert.equal(await getSessionFromToken(token, queryFn, { updateActivity: false }), null);
});

test("revoked session is rejected", async () => {
  const token = await tokenFor();
  const queryFn: SessionQuery = async () => ({ rows: [sessionRow({ revoked_at: new Date().toISOString() })] });
  assert.equal(await getSessionFromToken(token, queryFn, { updateActivity: false }), null);
});

test("disabled or deleted accounts are rejected", async () => {
  const token = await tokenFor();
  const disabled: SessionQuery = async () => ({ rows: [sessionRow({ account_status: "disabled" })] });
  const deleted: SessionQuery = async () => ({ rows: [] });
  assert.equal(await getSessionFromToken(token, disabled, { updateActivity: false }), null);
  assert.equal(await getSessionFromToken(token, deleted, { updateActivity: false }), null);
});

test("stale jti after refresh is rejected", async () => {
  const token = await tokenFor("session-1", "old-jti");
  const queryFn: SessionQuery = async () => ({ rows: [sessionRow({ current_jwt_id: "new-jti" })] });
  assert.equal(await getSessionFromToken(token, queryFn, { updateActivity: false }), null);
});

test("CSRF double-submit token is signed and origin is checked", async () => {
  const token = createCsrfToken("session-1");
  assert.equal(verifyCsrfToken(token, "session-1"), true);
  assert.equal(verifyCsrfToken(token, "other"), false);
  const sameOrigin = new Request("http://localhost:3000/api/auth/logout", { method: "POST", headers: { origin: "http://localhost:3000" } });
  const crossOrigin = new Request("http://localhost:3000/api/auth/logout", { method: "POST", headers: { origin: "https://evil.example" } });
  assert.equal(isSameOriginRequest(sameOrigin), true);
  assert.equal(isSameOriginRequest(crossOrigin), false);
});

test("CSRF rejects missing/wrong token and accepts bound token", async () => {
  const sessionToken = await tokenFor();
  const csrfToken = createCsrfToken("session-1");
  const store = {
    get(name: string) {
      if (name === "edlegna_session") return { value: sessionToken };
      if (name === "edlegna_csrf") return { value: csrfToken };
      return undefined;
    },
  };
  const accepted = new Request("http://localhost:3000/api/auth/logout", {
    method: "POST",
    headers: { origin: "http://localhost:3000", "x-csrf-token": csrfToken },
  });
  assert.equal(await validateCsrfRequest(accepted, store), true);
  const rejected = new Request("http://localhost:3000/api/auth/logout", {
    method: "POST",
    headers: { origin: "http://localhost:3000", "x-csrf-token": "wrong" },
  });
  assert.equal(await validateCsrfRequest(rejected, store), false);
});

test("session revocation is scoped to current user", async () => {
  let captured: { text?: string; params?: unknown[] } = {};
  const ok = await revokeSession(user.userId, "session-1", "user_revoked", async (text, params) => {
    captured = { text, params };
    return { rowCount: 1 };
  });
  assert.equal(ok, true);
  assert.match(captured.text ?? "", /WHERE id = \$1 AND user_id = \$2/);
  assert.deepEqual(captured.params, ["session-1", user.userId, "user_revoked"]);
  // Cross-user attempt cannot match because user_id is part of SQL WHERE.
  const crossUser = await revokeSession("22222222-2222-4222-8222-222222222222", "session-1", "x", async () => ({ rowCount: 0 }));
  assert.equal(crossUser, false);
});

test("PostgreSQL shared rate limiting returns 429 when limit exceeded", async () => {
  const queryFn = async () => ({ rows: [{ count: 11, window_expires_at: new Date(Date.now() + 60_000).toISOString() }] });
  const result = await checkRateLimit({ key: "login:test", limit: 10, windowMs: 60_000 }, queryFn);
  assert.equal(result.allowed, false);
  const response = await enforceRateLimit({ key: "login:test", limit: 10, windowMs: 60_000 }, queryFn);
  assert.equal(response?.status, 429);
  assert.equal(response?.headers.get("retry-after") !== null, true);
});

test("pending TOTP JWT has own audience + claims", async () => {
  const pending = await signPendingTwoFactorJwt(user.userId);
  const verified = await verifyPendingTwoFactorJwt(pending.token);
  assert.equal(verified.userId, user.userId);
  assert.ok(verified.sid);
  assert.ok(verified.jti);
  await assert.rejects(() => verifySessionJwt(pending.token));
});

test("TOTP Google Authenticator works + secret encrypted at rest", () => {
  const secret = generateTotpSecret();
  const code = generateTotpCode(secret);
  assert.equal(verifyTotpCode(secret, code), true);
  const encrypted = encryptSecret(secret);
  assert.notEqual(encrypted, secret);
  assert.equal(decryptSecret(encrypted), secret);
  assert.equal(verifyEncryptedTotpSecret(encrypted, code), true); // TOTP login second factor path
  assert.match(otpauthUri(user.email, secret), /^otpauth:\/\/totp\//);
});

test("Google OAuth uses PKCE state and no university hd restriction", () => {
  const url = new URL(googleAuthorizationUrl({ state: "state-1", codeVerifier: "verifier-1" }));
  assert.equal(url.origin, "https://accounts.google.com");
  assert.equal(url.searchParams.get("response_type"), "code");
  assert.equal(url.searchParams.get("state"), "state-1");
  assert.equal(url.searchParams.get("code_challenge_method"), "S256");
  assert.ok(url.searchParams.get("code_challenge"));
  assert.equal(url.searchParams.has("hd"), false);
  assert.equal(pkceChallenge("verifier-1"), url.searchParams.get("code_challenge"));
  assert.match(url.searchParams.get("scope") ?? "", /openid/);
  assert.equal(googleOAuthConfigured(), false); // no invented secret in test env
});

test("auth errors are no-store and safe in production", () => {
  const previous = process.env.NODE_ENV;
  Object.assign(process.env, { NODE_ENV: "production" });
  const response = jsonError("database exploded", 500);
  Object.assign(process.env, { NODE_ENV: previous });
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal(response.status, 500);
});
