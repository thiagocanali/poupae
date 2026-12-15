import { createAuthClient } from "@neon/auth";

export const authUrl = import.meta.env.VITE_NEON_AUTH_URL as string | undefined;

// The browser client manages the Better Auth session. The JWT for the Fastify
// API is retrieved from Neon Auth's /token endpoint in src/lib/api.ts.
export const isAuthConfigured = Boolean(authUrl);
export const authClient = authUrl ? createAuthClient(authUrl) : null;
