// Helpers shared by all REST route handlers (src/app/api/**/route.ts).

import "server-only";
import { NextResponse } from "next/server";
import { getCurrentUser, type SessionUser } from "@/lib/auth";
import type { ActionResult } from "@/lib/result";

export function apiError(error: string, status = 400) {
  return NextResponse.json({ ok: false, error }, { status });
}

export function apiResult<T>(result: ActionResult<T>, successStatus = 200) {
  if (result.ok) {
    return NextResponse.json(
      { ok: true, message: result.message, data: result.data },
      { status: successStatus },
    );
  }
  return apiError(result.error, 400);
}

/** Reads a JSON body as a plain object; returns {} for missing/invalid bodies. */
export async function readJson(request: Request): Promise<Record<string, unknown>> {
  try {
    const body: unknown = await request.json();
    return body && typeof body === "object" && !Array.isArray(body)
      ? (body as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

/** Returns the signed-in user or a 401 response. */
export async function getApiUser(): Promise<
  { user: SessionUser; response?: never } | { user?: never; response: NextResponse }
> {
  const user = await getCurrentUser();
  if (!user) return { response: apiError("You must be signed in.", 401) };
  return { user };
}
