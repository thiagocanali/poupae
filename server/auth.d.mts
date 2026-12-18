import { createRemoteJWKSet } from "jose";

export function getNeonAuthIssuer(baseUrl: string): string;
export function verifyBearerToken(
  authorization: string | undefined,
  jwks: ReturnType<typeof createRemoteJWKSet>,
  issuer: string
): Promise<string>;
export function withAuthenticatedOwner<T extends Record<string, unknown>>(
  data: T,
  verifiedUserId: string
): T & { userId: string };
