// Shared return type for all Server Actions so forms/buttons can show errors consistently.

export type ActionResult<T = undefined> =
  | { ok: true; message?: string; data?: T }
  | { ok: false; error: string };

export const actionOk = <T>(data?: T, message?: string): ActionResult<T> => ({
  ok: true,
  data,
  message,
});

export const actionError = <T = undefined>(error: string): ActionResult<T> => ({
  ok: false,
  error,
});

/** First non-empty string in a FormData. */
export function readString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}
