"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  Calendar,
  FolderKanban,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Mail,
  UsersRound,
} from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { api, getApiErrorMessage } from "@/lib/api-client";
import { formatDate } from "@/lib/format";

type Props = {
  user: { id: string; username: string; createdAt: string };
  stats: {
    ownedCount: number;
    joinedCount: number;
    projectsCreated: number;
    issuesCreated: number;
    pendingInvites: number;
  };
};

export function ProfileView({ user, stats }: Props) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  async function logout() {
    setError(null);
    setLoggingOut(true);
    try {
      await api.post("/auth/logout");
      router.replace("/");
      router.refresh();
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not sign out."));
      setLoggingOut(false);
    }
  }

  const cards = [
    { icon: Building2, label: "Owned orgs", value: stats.ownedCount },
    { icon: UsersRound, label: "Joined orgs", value: stats.joinedCount },
    { icon: FolderKanban, label: "Projects created", value: stats.projectsCreated },
    { icon: ListChecks, label: "Issues created", value: stats.issuesCreated },
  ];

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6 sm:py-10">
      <p className="text-xs font-medium uppercase tracking-[0.2em] text-gold-400">Profile</p>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-50">Your account</h1>

      {error ? (
        <div className="mt-4">
          <Alert>{error}</Alert>
        </div>
      ) : null}

      <section className="surface mt-5 flex items-center gap-4 p-5 sm:p-6">
        <span className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-gold-600/50 bg-gold-500/10 text-xl font-semibold uppercase text-gold-300">
          {user.username.slice(0, 1)}
        </span>
        <div className="min-w-0">
          <h2 className="truncate text-lg font-semibold text-zinc-50">@{user.username}</h2>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-zinc-500">
            <Calendar className="h-3.5 w-3.5" />
            Joined {formatDate(user.createdAt)}
          </p>
          {stats.pendingInvites > 0 ? (
            <p className="mt-1 flex items-center gap-1.5 text-xs text-gold-300">
              <Mail className="h-3.5 w-3.5" />
              {stats.pendingInvites} pending{" "}
              {stats.pendingInvites === 1 ? "invitation" : "invitations"}
            </p>
          ) : null}
        </div>
      </section>

      <section className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {cards.map(({ icon: Icon, label, value }) => (
          <div key={label} className="surface p-4 text-center">
            <Icon className="mx-auto h-4 w-4 text-gold-400" />
            <p className="mt-2 text-xl font-semibold text-zinc-100">{value}</p>
            <p className="mt-0.5 text-[11px] uppercase tracking-wider text-zinc-500">{label}</p>
          </div>
        ))}
      </section>

      <div className="mt-6 flex flex-col gap-2 sm:flex-row">
        <Link href="/dashboard" className="btn-primary flex-1">
          <LayoutDashboard className="h-4 w-4" />
          Go to dashboard
        </Link>
        <button
          type="button"
          onClick={logout}
          disabled={loggingOut}
          className="btn-danger flex-1"
        >
          <LogOut className="h-4 w-4" />
          {loggingOut ? "Signing out…" : "Sign out"}
        </button>
      </div>
    </div>
  );
}
