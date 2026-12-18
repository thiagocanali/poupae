import { jwtVerify } from "jose";

export function getNeonAuthIssuer(baseUrl) {
  return new URL(baseUrl).origin;
}

export async function verifyBearerToken(authorization, jwks, issuer) {
  if (typeof authorization !== "string" || !authorization.startsWith("Bearer ")) {
    throw new Error("authentication required");
  }
  const token = authorization.slice(7);
  if (!token) throw new Error("authentication required");
  const { payload } = await jwtVerify(token, jwks, { issuer });
  if (typeof payload.sub !== "string" || !payload.sub) {
    throw new Error("missing subject");
  }
  return payload.sub;
}

export function withAuthenticatedOwner(data, verifiedUserId) {
  if (!data || typeof data !== "object" || Array.isArray(data) ||
      typeof verifiedUserId !== "string" || !verifiedUserId) {
    throw new TypeError("verified user identity required");
  }
  return { ...data, userId: verifiedUserId };
}
