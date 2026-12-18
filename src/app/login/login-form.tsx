"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { LogIn } from "lucide-react";
import { api, getApiErrorMessage } from "@/lib/api-client";
import { Alert } from "@/components/ui/alert";

export function LoginForm({ next }: { next: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const form = new FormData(event.currentTarget);
    setLoading(true);
    try {
      await api.post("/auth/login", {
        username: form.get("username"),
        password: form.get("password"),
        next,
      });
      // Refresh first so the server layout picks up the new session, then navigate.
      router.refresh();
      router.replace(next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard");
    } catch (err) {
      setError(getApiErrorMessage(err, "Invalid username or password."));
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-4">
      {error ? <Alert>{error}</Alert> : null}
      <div>
        <label htmlFor="username" className="label">
          Username
        </label>
        <input
          id="username"
          name="username"
          autoComplete="username"
          required
          autoFocus
          className="input"
          placeholder="your_username"
        />
      </div>
      <div>
        <label htmlFor="password" className="label">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="input"
          placeholder="••••••••"
        />
      </div>
      <button type="submit" disabled={loading} className="btn-primary w-full">
        <LogIn className="h-4 w-4" />
        {loading ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
