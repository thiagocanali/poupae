import { createAuthClient } from "@neon/auth";

const authUrl = import.meta.env.VITE_NEON_AUTH_URL as string | undefined;

// Use the vanilla client API: it exposes getJWTToken() alongside the
// Better Auth methods used by the UI. The React adapter's public type does
// not expose that helper, which broke the API client's typecheck.
export const isAuthConfigured = Boolean(authUrl);
export const authClient = authUrl ? createAuthClient(authUrl) : null;
