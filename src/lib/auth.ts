// Server-side auth helpers — the single place pages and services ask "who is logged in?".
// NEVER trust a client-supplied user id; always go through requireUser() / getCurrentUser().

import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { io } from "next/cache";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { sanitizeNextPath } from "@/lib/redirect";

export { sanitizeNextPath };

export type SessionUser = {
  id: string;
  username: string;
};

/**
 * Returns the logged-in user (verified against the database) or null. Deduped per request.
 * `await io()` marks this as request-time work: with Cache Components enabled, reading the
 * session (Auth.js) can no longer run during prerendering and simply waits for the request,
 * which is what every <Suspense> boundary around it is for.
 */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  await io();
  const session = await auth();
  const id = session?.user?.id;
  if (!id) return null;

  const user = await prisma.user.findUnique({ where: { id }, select: { id: true, username: true } });
  return user;
});

/** Same as getCurrentUser but redirects to /login when there is no valid session. */
export async function requireUser(nextPath?: string): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect(nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : "/login");
  }
  return user;
}

/**
 * For pages rendered with `export const instant = false` (login / register): resolves the
 * signed-in user id, or null when signed out. `await io()` marks the read as request-time.
 */
export async function getSignedInUserId(): Promise<string | null> {
  await io();
  const session = await auth();
  return session?.user?.id ?? null;
}
