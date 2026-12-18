"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Clock,
  LogOut,
  Shield,
  Trash2,
  UserMinus,
  UsersRound,
  X,
} from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Modal } from "@/components/ui/modal";
import { RoleBadge } from "@/components/badges";
import { InviteButton } from "@/components/organization/invite-button";
import { api, getApiErrorMessage } from "@/lib/api-client";
import { formatDate } from "@/lib/format";

type Role = "OWNER" | "ADMIN" | "MANAGER";

type Member = {
  membershipId: string;
  userId: string;
  username: string;
  role: Role;
  joinedAt: string;
};

type PendingInvitation = {
  id: string;
  createdAt: string;
  inviteeUsername: string;
  inviterUsername: string;
};

type SentInvitation = {
  id: string;
  status: "ACCEPTED" | "DECLINED" | "PENDING";
  respondedAt: string | null;
  inviteeUsername: string;
};

type Props = {
  organization: { id: string; name: string; ownerId: string };
  currentUserId: string;
  role: Role;
  members: Member[];
  pendingInvitations: PendingInvitation[];
  sentInvitations: SentInvitation[];
};

export function TeamView({
  organization,
  currentUserId,
  role,
  members,
  pendingInvitations,
  sentInvitations,
}: Props) {
  const router = useRouter();
  const canManage = role === "OWNER" || role === "ADMIN";

  const [error, setError] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [removeTarget, setRemoveTarget] = useState<Member | null>(null);
  const [leaveOpen, setLeaveOpen] = useState(false);

  async function changeRole(member: Member, newRole: string) {
    if (newRole === member.role) return;
    setError(null);
    setBusyKey(`role-${member.userId}`);
    try {
      await api.patch(`/organizations/${organization.id}/members/${member.userId}`, {
        role: newRole,
      });
      router.refresh();
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not update the member role."));
    } finally {
      setBusyKey(null);
    }
  }

  async function removeMember(member: Member) {
    setError(null);
    setBusyKey(`remove-${member.userId}`);
    try {
      await api.delete(`/organizations/${organization.id}/members/${member.userId}`);
      setRemoveTarget(null);
      router.refresh();
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not remove the member."));
    } finally {
      setBusyKey(null);
    }
  }

  async function revokeInvitation(id: string) {
    setError(null);
    setBusyKey(`revoke-${id}`);
    try {
      await api.delete(`/invitations/${id}`);
      router.refresh();
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not revoke the invitation."));
    } finally {
      setBusyKey(null);
    }
  }

  async function leaveOrganization() {
    setError(null);
    setBusyKey("leave");
    try {
      await api.post(`/organizations/${organization.id}/leave`);
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not leave the organization."));
      setBusyKey(null);
      setLeaveOpen(false);
    }
  }

  if (!canManage) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
        <Link
          href={`/dashboard/organizations/${organization.id}`}
          className="inline-flex items-center gap-1.5 text-sm text-zinc-400 transition-colors hover:text-gold-300"
        >
          <ArrowLeft className="h-4 w-4" />
          {organization.name}
        </Link>
        <div className="surface mt-4 p-6 text-center">
          <Shield className="mx-auto h-8 w-8 text-gold-400" />
          <h1 className="mt-3 text-lg font-semibold text-zinc-50">Team manager is restricted</h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
            Managers can read projects and issues and change issue statuses. Ask an Owner or Admin
            if you need team changes.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Link
              href={`/dashboard/organizations/${organization.id}`}
              className="btn-outline"
            >
              Back to organization
            </Link>
            <button
              type="button"
              onClick={() => setLeaveOpen(true)}
              className="btn-ghost"
            >
              <LogOut className="h-4 w-4" />
              Leave organization
            </button>
          </div>
        </div>
        <Modal
          open={leaveOpen}
          onClose={() => setLeaveOpen(false)}
          title="Leave organization?"
          description="You will lose access to its projects and issues until you're invited again."
        >
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setLeaveOpen(false)} className="btn-ghost">
              Cancel
            </button>
            <button
              type="button"
              onClick={leaveOrganization}
              disabled={busyKey === "leave"}
              className="btn-danger"
            >
              {busyKey === "leave" ? "Leaving…" : "Leave organization"}
            </button>
          </div>
        </Modal>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <Link
        href={`/dashboard/organizations/${organization.id}`}
        className="inline-flex items-center gap-1.5 text-sm text-zinc-400 transition-colors hover:text-gold-300"
      >
        <ArrowLeft className="h-4 w-4" />
        {organization.name}
      </Link>

      <header className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-gold-400">
            Team manager
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-50">
            {organization.name}
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Manage members, roles and pending invitations.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <InviteButton organizationId={organization.id} organizationName={organization.name} />
          {currentUserId !== organization.ownerId ? (
            <button
              type="button"
              onClick={() => setLeaveOpen(true)}
              className="btn-ghost"
            >
              <LogOut className="h-4 w-4" />
              Leave
            </button>
          ) : null}
        </div>
      </header>

      {error ? (
        <div className="mt-4">
          <Alert>{error}</Alert>
        </div>
      ) : null}

      <section className="surface mt-6 p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <UsersRound className="h-4 w-4 text-gold-400" />
          <h2 className="text-sm font-semibold text-zinc-100">
            Members <span className="text-zinc-500">({members.length})</span>
          </h2>
        </div>
        <ul className="mt-3 divide-y divide-white/[0.06]">
          {members.map((member) => {
            const isOwner = member.role === "OWNER";
            const isSelf = member.userId === currentUserId;
            return (
              <li
                key={member.membershipId}
                className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gold-600/40 bg-gold-500/10 text-sm font-semibold uppercase text-gold-300">
                    {member.username.slice(0, 1)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-zinc-100">
                      @{member.username}
                      {isSelf ? (
                        <span className="ml-2 text-xs font-normal text-zinc-500">(you)</span>
                      ) : null}
                    </p>
                    <p className="text-xs text-zinc-500">Joined {formatDate(member.joinedAt)}</p>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {isOwner ? (
                    <RoleBadge role="OWNER" />
                  ) : (
                    <>
                      <label className="sr-only" htmlFor={`role-${member.userId}`}>
                        Role for {member.username}
                      </label>
                      <select
                        id={`role-${member.userId}`}
                        value={member.role}
                        disabled={busyKey === `role-${member.userId}`}
                        onChange={(event) => changeRole(member, event.target.value)}
                        className="input w-32 py-1.5 text-xs"
                      >
                        <option value="MANAGER">Manager</option>
                        <option value="ADMIN">Admin</option>
                      </select>
                      {!isSelf ? (
                        <button
                          type="button"
                          onClick={() => setRemoveTarget(member)}
                          aria-label={`Remove ${member.username}`}
                          title="Remove member"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-red-950/50 hover:text-red-300"
                        >
                          <UserMinus className="h-4 w-4" />
                        </button>
                      ) : null}
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        <p className="mt-2 border-t border-white/[0.06] pt-3 text-xs leading-relaxed text-zinc-500">
          <span className="text-gold-300">Owner</span> can do everything.{" "}
          <span className="text-violet-300">Admin</span> can do everything except remove the owner
          or change the owner&apos;s access. <span className="text-zinc-300">Manager</span> can only
          read projects and issues and change an issue&apos;s status.
        </p>
      </section>

      <section className="surface mt-6 p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-gold-400" />
          <h2 className="text-sm font-semibold text-zinc-100">
            Pending invitations <span className="text-zinc-500">({pendingInvitations.length})</span>
          </h2>
        </div>
        {pendingInvitations.length === 0 ? (
          <p className="mt-3 text-sm text-zinc-500">No pending invitations.</p>
        ) : (
          <ul className="mt-3 divide-y divide-white/[0.06]">
            {pendingInvitations.map((invitation) => (
              <li
                key={invitation.id}
                className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-sm font-medium text-zinc-100">@{invitation.inviteeUsername}</p>
                  <p className="text-xs text-zinc-500">
                    Invited by @{invitation.inviterUsername} · {formatDate(invitation.createdAt)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => revokeInvitation(invitation.id)}
                  disabled={busyKey === `revoke-${invitation.id}`}
                  className="btn-outline self-start px-3 py-1.5 text-xs sm:self-auto"
                >
                  <X className="h-3.5 w-3.5" />
                  Revoke
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {sentInvitations.length > 0 ? (
        <section className="surface mt-6 p-4 sm:p-5">
          <h2 className="text-sm font-semibold text-zinc-100">Recent responses</h2>
          <ul className="mt-3 space-y-2">
            {sentInvitations.map((invitation) => (
              <li
                key={invitation.id}
                className="flex items-center justify-between gap-3 text-sm"
              >
                <span className="truncate text-zinc-300">@{invitation.inviteeUsername}</span>
                <span className="flex items-center gap-1.5 text-xs text-zinc-500">
                  {invitation.status === "ACCEPTED" ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <X className="h-3.5 w-3.5 text-red-400" />
                  )}
                  {invitation.status === "ACCEPTED" ? "Accepted" : "Declined"}
                  {invitation.respondedAt ? ` · ${formatDate(invitation.respondedAt)}` : ""}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <Modal
        open={removeTarget !== null}
        onClose={() => setRemoveTarget(null)}
        title="Remove member?"
        description={
          removeTarget
            ? `@${removeTarget.username} will lose access to this organization and its projects.`
            : undefined
        }
      >
        <div className="flex justify-end gap-2">
          <button type="button" onClick={() => setRemoveTarget(null)} className="btn-ghost">
            Cancel
          </button>
          <button
            type="button"
            onClick={() => removeTarget && removeMember(removeTarget)}
            disabled={removeTarget !== null && busyKey === `remove-${removeTarget.userId}`}
            className="btn-danger"
          >
            <Trash2 className="h-4 w-4" />
            {removeTarget !== null && busyKey === `remove-${removeTarget.userId}`
              ? "Removing…"
              : "Remove member"}
          </button>
        </div>
      </Modal>

      <Modal
        open={leaveOpen}
        onClose={() => setLeaveOpen(false)}
        title="Leave organization?"
        description="You will lose access to its projects and issues until you're invited again."
      >
        <div className="flex justify-end gap-2">
          <button type="button" onClick={() => setLeaveOpen(false)} className="btn-ghost">
            Cancel
          </button>
          <button
            type="button"
            onClick={leaveOrganization}
            disabled={busyKey === "leave"}
            className="btn-danger"
          >
            <LogOut className="h-4 w-4" />
            {busyKey === "leave" ? "Leaving…" : "Leave organization"}
          </button>
        </div>
      </Modal>
    </div>
  );
}
