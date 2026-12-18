"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  Check,
  FolderKanban,
  ListChecks,
  Mail,
  Plus,
  UsersRound,
  X,
} from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Alert } from "@/components/ui/alert";
import { RoleBadge } from "@/components/badges";
import { EmptyState } from "@/components/empty-state";
import { InviteButton } from "@/components/organization/invite-button";
import { api, getApiErrorMessage, type ApiResponse } from "@/lib/api-client";
import { formatDate } from "@/lib/format";
import type { OrgSummary } from "@/lib/queries";

type InvitationItem = {
  id: string;
  createdAt: string;
  organization: { id: string; name: string; owner: { username: string } };
  inviterUsername: string;
};

type Props = {
  user: { id: string; username: string };
  myOrganizations: OrgSummary[];
  otherOrganizations: OrgSummary[];
  invitations: InvitationItem[];
};

export function DashboardView({ user, myOrganizations, otherOrganizations, invitations }: Props) {
  const router = useRouter();
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [createError, setCreateError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const [pendingInviteId, setPendingInviteId] = useState<string | null>(null);
  const [inviteError, setInviteError] = useState<string | null>(null);

  async function onCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreateError(null);
    setCreating(true);
    try {
      const response = await api.post<ApiResponse<{ id: string }>>("/organizations", { name });
      const newId = response.data.data?.id;
      setCreateOpen(false);
      setName("");
      router.refresh();
      if (newId) router.push(`/dashboard/organizations/${newId}`);
    } catch (err) {
      setCreateError(getApiErrorMessage(err, "Could not create the organization."));
    } finally {
      setCreating(false);
    }
  }

  async function respondToInvitation(id: string, action: "accept" | "decline") {
    setInviteError(null);
    setPendingInviteId(id);
    try {
      await api.post(`/invitations/${id}/${action}`);
      router.refresh();
    } catch (err) {
      setInviteError(getApiErrorMessage(err, "Could not respond to the invitation."));
    } finally {
      setPendingInviteId(null);
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-gold-400">Dashboard</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-50 sm:text-3xl">
            Welcome, <span className="text-gold-300">@{user.username}</span>
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Manage your organizations, projects and team invitations.
          </p>
        </div>
        <button type="button" onClick={() => setCreateOpen(true)} className="btn-primary self-start sm:self-auto">
          <Plus className="h-4 w-4" />
          New Organization
        </button>
      </header>

      {invitations.length > 0 ? (
        <section className="mt-8 rounded-xl border border-gold-700/40 bg-gold-500/[0.06] p-4 sm:p-5">
          <div className="flex items-center gap-2">
            <Mail className="h-4 w-4 text-gold-300" />
            <h2 className="text-sm font-semibold text-zinc-100">
              Invitations <span className="text-gold-300">({invitations.length})</span>
            </h2>
          </div>
          {inviteError ? (
            <div className="mt-3">
              <Alert>{inviteError}</Alert>
            </div>
          ) : null}
          <ul className="mt-3 space-y-2">
            {invitations.map((invitation) => (
              <li
                key={invitation.id}
                className="flex flex-col gap-3 rounded-lg border border-white/[0.06] bg-ink-900/70 p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-zinc-100">
                    {invitation.organization.name}
                  </p>
                  <p className="mt-0.5 text-xs text-zinc-400">
                    @{invitation.inviterUsername} invited you to join · {formatDate(invitation.createdAt)}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    disabled={pendingInviteId === invitation.id}
                    onClick={() => respondToInvitation(invitation.id, "accept")}
                    className="btn-primary px-3 py-1.5 text-xs"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Accept
                  </button>
                  <button
                    type="button"
                    disabled={pendingInviteId === invitation.id}
                    onClick={() => respondToInvitation(invitation.id, "decline")}
                    className="btn-outline px-3 py-1.5 text-xs"
                  >
                    <X className="h-3.5 w-3.5" />
                    Decline
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="mt-10">
        <div className="mb-4 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-zinc-50">My Organizations</h2>
            <p className="text-xs text-zinc-500">Organizations you created.</p>
          </div>
          <span className="text-xs text-zinc-500">{myOrganizations.length}</span>
        </div>
        {myOrganizations.length === 0 ? (
          <EmptyState
            icon={Building2}
            title="No organizations yet"
            description="Create your first organization to start adding projects and inviting your team."
            action={
              <button type="button" onClick={() => setCreateOpen(true)} className="btn-primary">
                <Plus className="h-4 w-4" />
                New Organization
              </button>
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {myOrganizations.map((org) => (
              <OrgCard key={org.id} org={org} allowInvite />
            ))}
          </div>
        )}
      </section>

      <section className="mt-10">
        <div className="mb-4 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-zinc-50">Other Organizations</h2>
            <p className="text-xs text-zinc-500">Organizations you joined through an invitation.</p>
          </div>
          <span className="text-xs text-zinc-500">{otherOrganizations.length}</span>
        </div>
        {otherOrganizations.length === 0 ? (
          <EmptyState
            icon={UsersRound}
            title="No joined organizations"
            description="When a friend invites you to their organization, accept the invitation and it will appear here."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {otherOrganizations.map((org) => (
              <OrgCard key={org.id} org={org} allowInvite={org.role === "ADMIN"} />
            ))}
          </div>
        )}
      </section>

      <Modal
        open={createOpen}
        onClose={() => {
          setCreateOpen(false);
          setCreateError(null);
        }}
        title="New organization"
        description="Give your organization a name. You can rename it later."
      >
        <form onSubmit={onCreate} className="space-y-4">
          {createError ? <Alert>{createError}</Alert> : null}
          <div>
            <label htmlFor="org-name" className="label">
              Organization name
            </label>
            <input
              id="org-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              autoFocus
              maxLength={60}
              className="input"
              placeholder="e.g. Theos Labs"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="btn-ghost"
            >
              Cancel
            </button>
            <button type="submit" disabled={creating || !name.trim()} className="btn-primary">
              <Plus className="h-4 w-4" />
              {creating ? "Creating…" : "Create"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

function OrgCard({ org, allowInvite }: { org: OrgSummary; allowInvite: boolean }) {
  return (
    <div className="surface group flex flex-col p-4 transition-colors hover:border-gold-600/40">
      <div className="flex items-start justify-between gap-2">
        <Link
          href={`/dashboard/organizations/${org.id}`}
          className="min-w-0 truncate text-base font-semibold text-zinc-50 transition-colors group-hover:text-gold-200"
        >
          {org.name}
        </Link>
        <div className="flex shrink-0 items-center gap-1">
          {allowInvite ? (
            <InviteButton organizationId={org.id} organizationName={org.name} compact />
          ) : null}
          <RoleBadge role={org.role} />
        </div>
      </div>
      <p className="mt-1 text-xs text-zinc-500">
        Owner @{org.ownerUsername}
      </p>
      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
        <Stat icon={FolderKanban} label="Projects" value={org.projectCount} />
        <Stat icon={UsersRound} label="Members" value={org.memberCount} />
        <Stat icon={ListChecks} label="Open" value={org.openIssueCount} />
      </div>
      <Link
        href={`/dashboard/organizations/${org.id}`}
        className="mt-4 inline-flex items-center justify-center rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-gold-500/50 hover:text-gold-200"
      >
        Open organization
      </Link>
    </div>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof FolderKanban;
  label: string;
  value: number;
}) {
  return (
    <div className="rounded-lg border border-white/[0.05] bg-white/[0.02] px-2 py-2">
      <Icon className="mx-auto h-3.5 w-3.5 text-gold-400" />
      <p className="mt-1 text-sm font-semibold text-zinc-100">{value}</p>
      <p className="text-[10px] uppercase tracking-wider text-zinc-500">{label}</p>
    </div>
  );
}
