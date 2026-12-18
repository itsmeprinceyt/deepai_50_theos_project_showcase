import { NextResponse } from "next/server";
import { AuthError } from "next-auth";
import { signIn } from "@/auth";
import { sanitizeNextPath } from "@/lib/auth";
import { apiError, readJson } from "@/lib/api-server";

/** Validates credentials via Auth.js and sets the session cookie. */
export async function POST(request: Request) {
  const body = await readJson(request);
  const username = typeof body.username === "string" ? body.username.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const next = sanitizeNextPath(body.next);

  if (!username || !password) return apiError("Enter your username and password.");

  try {
    const result = await signIn("credentials", {
      username,
      password,
      redirect: false,
      redirectTo: next,
    });
    // Auth.js reports failed credentials by returning a URL with ?error=CredentialsSignin
    if (typeof result === "string" && result.includes("error=")) {
      return apiError("Invalid username or password.", 401);
    }
    return NextResponse.json({ ok: true, data: { next } });
  } catch (error) {
    // Expected for wrong credentials: Auth.js throws CredentialsSignin — log quietly.
    if (error instanceof AuthError) {
      return apiError("Invalid username or password.", 401);
    }
    console.error("POST /api/auth/login failed", error);
    return apiError("Could not sign in. Please try again.", 500);
  }
}
