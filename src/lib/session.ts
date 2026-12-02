import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Minimal signed-cookie session. This is deliberately NOT real authentication:
 * reviewers pick a seeded user, and we store `<userId>.<hmac>` in an httpOnly cookie.
 * The HMAC prevents trivially forging another user's id by editing the cookie.
 */
export const SESSION_COOKIE = "ajaia_session";

function getSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("SESSION_SECRET must be set (16+ chars)");
  }
  return secret;
}

function sign(value: string, secret: string): string {
  return createHmac("sha256", secret).update(value).digest("base64url");
}

export function createSessionToken(userId: string, secret = getSecret()): string {
  return `${userId}.${sign(userId, secret)}`;
}

/** Returns the userId if the token is valid, otherwise null. */
export function verifySessionToken(token: string | undefined | null, secret = getSecret()): string | null {
  if (!token) return null;
  const idx = token.lastIndexOf(".");
  if (idx <= 0) return null;
  const userId = token.slice(0, idx);
  const given = Buffer.from(token.slice(idx + 1));
  const expected = Buffer.from(sign(userId, secret));
  if (given.length !== expected.length) return null;
  return timingSafeEqual(given, expected) ? userId : null;
}
