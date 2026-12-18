// Shared by client and server code.

/** Safe redirect target: only allows same-site relative paths (prevents open redirects). */
export function sanitizeNextPath(next: unknown, fallback = "/dashboard"): string {
  if (typeof next !== "string") return fallback;
  if (!next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return fallback;
  return next;
}
