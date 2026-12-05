// Server-only environment validation. Never log secret values.
const DEV_FALLBACK = "edlegna-dev-secret-change-me-9f2b7c41e8d65a03";

function read(name: string) {
  return process.env[name]?.trim() || undefined;
}

function requireSecret(name: string, productionOnlyNames: string[] = []) {
  const value = read(name);
  if (value) return value;
  if (process.env.NODE_ENV === "production") {
    throw new Error(`Missing required production environment variable: ${name}`);
  }
  return read("AUTH_SECRET") ?? DEV_FALLBACK;
}

export function jwtSigningKey(): string {
  // Phase 1A separates signing from TOTP encryption. In local development,
  // existing AUTH_SECRET installs keep working; production requires a distinct key.
  if (process.env.NODE_ENV === "production") {
    const value = read("JWT_SIGNING_KEY");
    if (!value) throw new Error("Missing required production environment variable: JWT_SIGNING_KEY");
    if (read("JWT_SIGNING_KEY") === read("TOTP_ENCRYPTION_KEY")) {
      throw new Error("JWT_SIGNING_KEY and TOTP_ENCRYPTION_KEY must be different");
    }
    return value;
  }
  return read("JWT_SIGNING_KEY") ?? read("JWT_SECRET") ?? read("AUTH_SECRET") ?? DEV_FALLBACK;
}

export function totpEncryptionKey(): string {
  if (process.env.NODE_ENV === "production") {
    const value = read("TOTP_ENCRYPTION_KEY");
    if (!value) throw new Error("Missing required production environment variable: TOTP_ENCRYPTION_KEY");
    return value;
  }
  return read("TOTP_ENCRYPTION_KEY") ?? read("AUTH_SECRET") ?? DEV_FALLBACK;
}

export function authIssuer() {
  return read("AUTH_ISSUER") ?? read("JWT_ISSUER") ?? "edlegna";
}

export function authAudience() {
  return read("AUTH_AUDIENCE") ?? read("JWT_AUDIENCE") ?? "edlegna-api";
}

export function appOrigin() {
  return (read("NEXT_PUBLIC_APP_URL") ?? read("APP_URL") ?? read("APP_BASE_URL") ?? "http://localhost:3000").replace(/\/$/, "");
}

export function validateAuthEnvironment() {
  if (process.env.NODE_ENV !== "production") return;
  // Next.js sets NODE_ENV=production during static build. Do not require runtime
  // secrets to inspect pages; production server startup still validates them.
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  // Production must not rely on development fallbacks.
  for (const name of ["DATABASE_URL", "JWT_SIGNING_KEY", "TOTP_ENCRYPTION_KEY"]) {
    if (!read(name)) throw new Error(`Missing required production environment variable: ${name}`);
  }
  if (read("JWT_SIGNING_KEY") === read("TOTP_ENCRYPTION_KEY")) {
    throw new Error("JWT_SIGNING_KEY and TOTP_ENCRYPTION_KEY must be different");
  }
  if (!read("AUTH_ISSUER") && !read("JWT_ISSUER")) throw new Error("Missing AUTH_ISSUER (or JWT_ISSUER)");
  if (!read("AUTH_AUDIENCE") && !read("JWT_AUDIENCE")) throw new Error("Missing AUTH_AUDIENCE (or JWT_AUDIENCE)");
  if (!read("NEXT_PUBLIC_APP_URL") && !read("APP_URL")) throw new Error("Missing NEXT_PUBLIC_APP_URL (or APP_URL)");
}

// Kept as a private helper for clear production checks; not a credential.
void requireSecret;
