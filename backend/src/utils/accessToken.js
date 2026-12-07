import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const issuer = "lootforge-api";
const audience = "lootforge-web";
export const accessTokenLifetimeSeconds = 15 * 60;
export const refreshTokenLifetimeSeconds = 7 * 24 * 60 * 60;

function getSecret() {
  const secret = process.env.JWT_ACCESS_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) {
    throw new Error("JWT_ACCESS_SECRET precisa conter ao menos 32 bytes aleatórios.");
  }
  return secret;
}

export function assertAccessTokenConfiguration() {
  getSecret();
}

function encode(value) {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
}

export function createAccessToken(user) {
  const now = Math.floor(Date.now() / 1000);
  const header = encode({ alg: "HS256", typ: "JWT" });
  const payload = encode({
    sub: user.id,
    role: user.role,
    iss: issuer,
    aud: audience,
    iat: now,
    exp: now + accessTokenLifetimeSeconds,
  });
  const unsigned = `${header}.${payload}`;
  const signature = createHmac("sha256", getSecret()).update(unsigned).digest("base64url");
  return `${unsigned}.${signature}`;
}

export function verifyAccessToken(token) {
  if (typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;

  const [headerPart, payloadPart, signaturePart] = parts;
  const unsigned = `${headerPart}.${payloadPart}`;
  const expected = createHmac("sha256", getSecret()).update(unsigned).digest();
  const actual = Buffer.from(signaturePart, "base64url");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;

  try {
    const header = JSON.parse(Buffer.from(headerPart, "base64url").toString("utf8"));
    const claims = JSON.parse(Buffer.from(payloadPart, "base64url").toString("utf8"));
    const now = Math.floor(Date.now() / 1000);
    const validUserId =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(claims.sub);

    if (
      header.alg !== "HS256" ||
      header.typ !== "JWT" ||
      claims.iss !== issuer ||
      claims.aud !== audience ||
      !validUserId ||
      !["master", "player"].includes(claims.role) ||
      !Number.isInteger(claims.exp) ||
      claims.exp <= now ||
      !Number.isInteger(claims.iat) ||
      claims.iat > now + 30
    )
      return null;

    return { id: claims.sub, role: claims.role };
  } catch {
    return null;
  }
}

export function createRefreshToken() {
  return randomBytes(48).toString("base64url");
}
