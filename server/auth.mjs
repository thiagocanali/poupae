import { jwtVerify } from "jose";

export function getNeonAuthIssuer(baseUrl) {
  return new URL(baseUrl).origin;
}

export async function verifyBearerToken(authorization, jwks, issuer) {
  const match = typeof authorization === "string"
    ? /^Bearer[ \t]+(\\S+)$/i.exec(authorization.trim())
    : null;

  if (!match) {
    throw new Error("authentication required");
  }

  const { payload } = await jwtVerify(match[1], jwks, { issuer });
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
