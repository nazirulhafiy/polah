/**
 * Shared LIVE-PREVIEW OAuth client (server-only — NEVER import from the client).
 *
 * The sandbox serves each live preview on a dynamic `https://*.grok-sandbox.com`
 * URL, which can't be pre-registered per app. The broker instead exposes ONE
 * shared "preview" client that accepts any
 * `https://*.grok-sandbox.com/api/auth/oauth2/callback/*`
 * (broker: `app-builder-deployer/auth/src/preview-oauth.ts`).
 *
 * Credentials are read from the server environment only:
 *   `GROK_PREVIEW_CLIENT_ID` / `GROK_PREVIEW_CLIENT_SECRET`
 * There is no hardcoded fallback. When deployed the deployer injects a per-app
 * `GROK_AUTH_*` that overrides these (see `server.ts`).
 *
 * These MUST equal the broker's `GROK_PREVIEW_CLIENT_ID` /
 * `GROK_PREVIEW_CLIENT_SECRET` (set in the broker's Vercel env; the broker stores
 * only the secret's `base64url(SHA-256)` hash). This is a dedicated, low-privilege
 * client (preview-only, `*.grok-sandbox.com`).
 */

/** Read an env var, treating empty/whitespace as unset. */
const env = (key: string): string | undefined => {
  const value = process.env[key]?.trim();
  return value ? value : undefined;
};

/** Preview OAuth client id from the server environment, if set. */
export function previewClientId(): string | undefined {
  return env("GROK_PREVIEW_CLIENT_ID");
}

/** Preview OAuth client secret from the server environment, if set. */
export function previewClientSecret(): string | undefined {
  return env("GROK_PREVIEW_CLIENT_SECRET");
}

/**
 * Require both preview OAuth credentials. Throws a clear error when either is
 * missing so preview auth fails closed instead of using a baked secret.
 */
export function requirePreviewClientCredentials(): {
  id: string;
  secret: string;
} {
  const id = previewClientId();
  const secret = previewClientSecret();
  if (!id || !secret) {
    throw new Error(
      "Preview OAuth is not configured. Set GROK_PREVIEW_CLIENT_ID and " +
        "GROK_PREVIEW_CLIENT_SECRET in the server environment. There is no " +
        "hardcoded fallback.",
    );
  }
  return { id, secret };
}

/** The shared auth broker issuer (OIDC discovery lives under it). */
export const GROK_ISSUER_DEFAULT = "https://auth.grok.me";

/**
 * Host patterns whose callbacks the preview client accepts. Better Auth derives
 * the live preview's real origin from the request host and validates it against
 * this list (wildcard-matched), so the OAuth `redirect_uri` becomes the concrete
 * `https://<preview-host>/api/auth/oauth2/callback/...` the broker allows.
 */
export const PREVIEW_ALLOWED_HOSTS = ["*.grok-sandbox.com"] as const;
