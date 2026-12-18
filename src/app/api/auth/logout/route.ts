import { NextResponse } from "next/server";
import { signOut } from "@/auth";
import { apiError } from "@/lib/api-server";

export async function POST() {
  try {
    await signOut({ redirect: false });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("POST /api/auth/logout failed", error);
    return apiError("Could not sign out. Please try again.", 500);
  }
}
