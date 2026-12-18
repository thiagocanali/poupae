import { createAuthClient } from "@neon/auth";
import { BetterAuthReactAdapter } from "@neon/auth/react/adapters";

export const authUrl = import.meta.env.VITE_NEON_AUTH_URL as string | undefined;

// The React adapter exposes the Managed Auth React hooks and JWT method.
export const isAuthConfigured = Boolean(authUrl);
export const authClient = authUrl
  ? createAuthClient(authUrl, { adapter: BetterAuthReactAdapter() })
  : null;
