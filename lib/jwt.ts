import { randomBytes } from "node:crypto";
import { SignJWT, jwtVerify, type JWTPayload } from "jose";
import { authAudience, authIssuer, jwtSigningKey } from "@/lib/env";

export const SESSION_SECONDS = 60 * 60 * 24 * 7;
export const PENDING_2FA_SECONDS = 60 * 5;
export const SESSION_JWT_TYPE = "access";
export const PENDING_2FA_JWT_TYPE = "two_factor_pending";

export interface SessionJwtClaims extends JWTPayload {
  sub: string;
  userId: string;
  email: string;
  fullName: string;
  role: "student" | "admin";
  profilePictureUrl?: string | null;
  sid: string;
  jti: string;
  type: string;
}

function secretKey() {
  return new TextEncoder().encode(jwtSigningKey());
}

export function secureRandomId() {
  return randomBytes(32).toString("base64url");
}

export async function signSessionJwt(
  claims: {
    userId: string;
    email: string;
    fullName: string;
    role: "student" | "admin";
    profilePictureUrl?: string | null;
  },
  session: { sid: string; jti?: string; expiresAt?: Date; issuedAt?: Date },
) {
  const issuedAt = session.issuedAt ?? new Date();
  const expiresAt = session.expiresAt ?? new Date(issuedAt.getTime() + SESSION_SECONDS * 1000);
  const jti = session.jti ?? secureRandomId();
  const token = await new SignJWT({
    userId: claims.userId,
    email: claims.email,
    fullName: claims.fullName,
    role: claims.role,
    profilePictureUrl: claims.profilePictureUrl ?? null,
    sid: session.sid,
    jti,
    type: SESSION_JWT_TYPE,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(claims.userId)
    .setIssuer(authIssuer())
    .setAudience(authAudience())
    .setIssuedAt(Math.floor(issuedAt.getTime() / 1000))
    .setNotBefore(Math.floor(issuedAt.getTime() / 1000))
    .setExpirationTime(Math.floor(expiresAt.getTime() / 1000))
    .setJti(jti)
    .sign(secretKey());
  return { token, jti, sid: session.sid, issuedAt, expiresAt };
}

export async function verifySessionJwt(token: string): Promise<SessionJwtClaims> {
  const { payload } = await jwtVerify(token, secretKey(), {
    issuer: authIssuer(),
    audience: authAudience(),
    algorithms: ["HS256"],
    clockTolerance: 5,
  });
  const claims = payload as SessionJwtClaims;
  // Validate every required claim explicitly; do not rely only on library parsing.
  if (claims.type !== SESSION_JWT_TYPE) throw new Error("Wrong token type");
  if (!claims.sub || !claims.userId || claims.sub !== claims.userId) throw new Error("Invalid subject");
  if (!claims.sid || !claims.jti) throw new Error("Missing session/token identifiers");
  if (!claims.role || (claims.role !== "student" && claims.role !== "admin")) throw new Error("Invalid role");
  if (!claims.email || !claims.fullName) throw new Error("Missing identity claims");
  if (typeof claims.iat !== "number" || typeof claims.exp !== "number" || typeof claims.nbf !== "number") {
    throw new Error("Missing time claims");
  }
  if (claims.exp <= claims.iat) throw new Error("Invalid token lifetime");
  return claims;
}

export async function signPendingTwoFactorJwt(userId: string) {
  const jti = secureRandomId();
  const sid = `pending_${secureRandomId()}`;
  const issuedAt = new Date();
  const expiresAt = new Date(issuedAt.getTime() + PENDING_2FA_SECONDS * 1000);
  const token = await new SignJWT({ userId, type: PENDING_2FA_JWT_TYPE, sid, jti })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuer(authIssuer())
    .setAudience(`${authAudience()}:2fa`)
    .setIssuedAt(Math.floor(issuedAt.getTime() / 1000))
    .setExpirationTime(Math.floor(expiresAt.getTime() / 1000))
    .setJti(jti)
    .sign(secretKey());
  return { token, sid, jti, issuedAt, expiresAt };
}

export async function verifyPendingTwoFactorJwt(token: string) {
  const { payload } = await jwtVerify(token, secretKey(), {
    issuer: authIssuer(),
    audience: `${authAudience()}:2fa`,
    algorithms: ["HS256"],
    clockTolerance: 5,
  });
  if (payload.type !== PENDING_2FA_JWT_TYPE) throw new Error("Wrong token type");
  if (!payload.userId || !payload.sub || !payload.jti || !payload.sid) throw new Error("Invalid pending token");
  if (payload.sub !== payload.userId) throw new Error("Invalid pending subject");
  if (typeof payload.iat !== "number" || typeof payload.exp !== "number") throw new Error("Missing time claims");
  return { userId: String(payload.userId), sid: String(payload.sid), jti: String(payload.jti) };
}
