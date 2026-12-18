// Session cookie contract shared between the Auth.js runtime and the lightweight proxy
// (src/proxy.ts). The proxy only needs to know whether a session cookie is present, so it
// reads the Auth.js default cookie names here instead of importing the Auth.js runtime.

// Auth.js (NextAuth v5) default session cookie names:
// - HTTPS (or AUTH_URL=https://...): "__Secure-authjs.session-token" (possibly chunked with ".0", ".1", ...)
// - plain HTTP (local development): "authjs.session-token" (possibly chunked with ".0", ".1", ...)
const SESSION_TOKENS = ["__Secure-authjs.session-token", "authjs.session-token"] as const;

export function hasSessionToken(cookieValue: (name: string) => string | undefined): boolean {
  return SESSION_TOKENS.some((name) => {
    if (cookieValue(name)) return true;
    const firstChunk = cookieValue(`${name}.0`);
    return Boolean(firstChunk);
  });
}
