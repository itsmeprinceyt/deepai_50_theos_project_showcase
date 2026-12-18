"use client";

// Browser-side HTTP client. Every API call in the UI goes through this axios instance
// (baseURL "/api" = same origin, so the Auth.js session cookie is sent automatically).

import axios from "axios";

export const api = axios.create({
  baseURL: "/api",
  headers: { "Content-Type": "application/json" },
});

/** Shape of every JSON response from /api/*. `data` is only present on success. */
export type ApiResponse<T = undefined> = {
  ok: boolean;
  message?: string;
  error?: string;
  data?: T;
};

export function getApiErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { error?: unknown } | undefined;
    if (data && typeof data.error === "string" && data.error) return data.error;
    if (error.code === "ERR_NETWORK") return "Network error — check your connection and try again.";
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}
