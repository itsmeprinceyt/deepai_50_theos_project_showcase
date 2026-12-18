"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { UserPlus } from "lucide-react";
import { api, getApiErrorMessage } from "@/lib/api-client";
import { Alert } from "@/components/ui/alert";

export function RegisterForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const formEl = event.currentTarget;
    const form = new FormData(formEl);
    const username = String(form.get("username") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const confirmPassword = String(form.get("confirmPassword") ?? "");

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      await api.post("/auth/register", { username, password, confirmPassword });
      // Account created — sign in right away and land on the dashboard.
      await api.post("/auth/login", { username, password, next: "/dashboard" });
      router.refresh();
      router.replace("/dashboard");
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not create the account."));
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
          minLength={3}
          maxLength={24}
          pattern="[A-Za-z0-9_]+"
          title="3-24 characters: letters, numbers and underscore"
          className="input"
          placeholder="your_username"
        />
        <p className="mt-1 text-xs text-zinc-500">3-24 characters: letters, numbers, underscore.</p>
      </div>
      <div>
        <label htmlFor="password" className="label">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          className="input"
          placeholder="At least 8 characters"
        />
      </div>
      <div>
        <label htmlFor="confirmPassword" className="label">
          Confirm password
        </label>
        <input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          className="input"
          placeholder="Repeat your password"
        />
      </div>
      <button type="submit" disabled={loading} className="btn-primary w-full">
        <UserPlus className="h-4 w-4" />
        {loading ? "Creating account…" : "Create account"}
      </button>
    </form>
  );
}
