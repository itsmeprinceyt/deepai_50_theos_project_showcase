"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  Pencil,
  Settings,
  Trash2,
  UserRound,
} from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Modal } from "@/components/ui/modal";
import { Markdown } from "@/components/markdown";
import { PriorityBadge, RoleBadge } from "@/components/badges";
import { IssueFields, type IssueDraft } from "@/components/issue-fields";
import { api, getApiErrorMessage } from "@/lib/api-client";
import { ISSUE_STATUSES, resolveProjectColor, statusMeta } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";

type Role = "OWNER" | "ADMIN" | "MANAGER";

type IssueData = {
  id: string;
  title: string;
  description: string;
  priority: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  createdByUsername: string;
};

export function IssueDetailView({
  issue,
  project,
  organization,
  role,
}: {
  issue: IssueData;
  project: { id: string; name: string; color: string };
  organization: { id: string; name: string };
  role: Role;
}) {
  const router = useRouter();
  const canManage = role === "OWNER" || role === "ADMIN";

  const [error, setError] = useState<string | null>(null);
  const [statusValue, setStatusValue] = useState(issue.status);
  const [statusBusy, setStatusBusy] = useState(false);

  const [editOpen, setEditOpen] = useState(false);
  const [draft, setDraft] = useState<IssueDraft>({
    title: issue.title,
    description: issue.description,
    priority: issue.priority,
  });
  const [editError, setEditError] = useState<string | null>(null);
  const [editLoading, setEditLoading] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  async function onStatusChange(nextStatus: string) {
    const previous = statusValue;
    setStatusValue(nextStatus);
    setError(null);
    setStatusBusy(true);
    try {
      await api.patch(`/issues/${issue.id}/status`, { status: nextStatus });
      router.refresh();
    } catch (err) {
      setStatusValue(previous);
      setError(getApiErrorMessage(err, "Could not update the issue status."));
    } finally {
      setStatusBusy(false);
    }
  }

  function openEdit() {
    setDraft({ title: issue.title, description: issue.description, priority: issue.priority });
    setEditError(null);
    setEditOpen(true);
  }

  async function onEditSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setEditError(null);
    if (!draft.title.trim() || !draft.description.trim()) {
      setEditError("Title and description are required.");
      return;
    }
    setEditLoading(true);
    try {
      await api.patch(`/issues/${issue.id}`, draft);
      setEditOpen(false);
      router.refresh();
    } catch (err) {
      setEditError(getApiErrorMessage(err, "Could not update the issue."));
    } finally {
      setEditLoading(false);
    }
  }

  async function onDelete() {
    setDeleteError(null);
    setDeleteLoading(true);
    try {
      await api.delete(`/issues/${issue.id}`);
      router.push(`/dashboard/projects/${project.id}`);
      router.refresh();
    } catch (err) {
      setDeleteError(getApiErrorMessage(err, "Could not delete the issue."));
      setDeleteLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
      <Link
        href={`/dashboard/projects/${project.id}`}
        className="inline-flex items-center gap-1.5 text-sm text-zinc-400 transition-colors hover:text-gold-300"
      >
        <ArrowLeft className="h-4 w-4" />
        {project.name}
      </Link>

      <nav aria-label="Breadcrumb" className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-zinc-500">
        <Link href={`/dashboard/organizations/${organization.id}`} className="hover:text-gold-300">
          {organization.name}
        </Link>
        <span>/</span>
        <Link href={`/dashboard/projects/${project.id}`} className="hover:text-gold-300">
          {project.name}
        </Link>
        <span>/</span>
        <span className="truncate text-zinc-400">Issue</span>
      </nav>

      {error ? (
        <div className="mt-4">
          <Alert>{error}</Alert>
        </div>
      ) : null}

      <header className="surface mt-4 p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: resolveProjectColor(project.color) }}
              />
              <h1 className="min-w-0 break-words text-2xl font-semibold tracking-tight text-zinc-50">
                {issue.title}
              </h1>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <PriorityBadge priority={issue.priority} />
              <RoleBadge role={role} />
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500">
              <span className="inline-flex items-center gap-1.5">
                <UserRound className="h-3.5 w-3.5" />
                @{issue.createdByUsername}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" />
                Created {formatDateTime(issue.createdAt)}
              </span>
              <span>Updated {formatDateTime(issue.updatedAt)}</span>
            </div>
          </div>

          {canManage ? (
            <div className="flex shrink-0 flex-wrap gap-2">
              <button type="button" onClick={openEdit} className="btn-outline px-3 py-1.5 text-xs">
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </button>
              <button
                type="button"
                onClick={() => {
                  setDeleteError(null);
                  setDeleteOpen(true);
                }}
                className="btn-danger px-3 py-1.5 text-xs"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            </div>
          ) : null}
        </div>

        <div className="mt-5 flex flex-col gap-2 border-t border-white/[0.06] pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <label htmlFor="issue-status" className="text-xs font-medium uppercase tracking-wider text-zinc-400">
              Status
            </label>
            <select
              id="issue-status"
              value={statusValue}
              disabled={statusBusy}
              onChange={(event) => onStatusChange(event.target.value)}
              className={`input w-40 py-1.5 text-xs disabled:opacity-60 ${statusMeta(statusValue).tone}`}
            >
              {ISSUE_STATUSES.map((status) => (
                <option key={status.id} value={status.id} className="bg-ink-850 text-zinc-100">
                  {status.label}
                </option>
              ))}
            </select>
            {statusBusy ? <span className="text-xs text-zinc-500">Saving…</span> : null}
          </div>
          <p className="text-xs text-zinc-500">
            {canManage ? (
              "Owners and Admins can edit every field."
            ) : (
              <span className="inline-flex items-center gap-1.5">
                <Settings className="h-3.5 w-3.5" />
                Managers can change the status only.
              </span>
            )}
          </p>
        </div>
      </header>

      <article className="surface mt-4 p-5 sm:p-6">
        <h2 className="mb-3 text-xs font-medium uppercase tracking-wider text-zinc-500">
          Description
        </h2>
        <Markdown>{issue.description}</Markdown>
      </article>

      {/* Edit issue */}
      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit issue"
        description="Update the title, markdown description or priority."
        maxWidth="max-w-2xl"
      >
        <form onSubmit={onEditSubmit} className="space-y-5">
          {editError ? <Alert>{editError}</Alert> : null}
          <IssueFields draft={draft} onChange={setDraft} idPrefix="edit-issue" disabled={editLoading} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditOpen(false)} className="btn-ghost">
              Cancel
            </button>
            <button type="submit" disabled={editLoading} className="btn-primary">
              {editLoading ? "Saving…" : "Save changes"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete issue confirmation */}
      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete issue?"
        description="This permanently deletes the issue. This cannot be undone."
      >
        <div className="space-y-4">
          {deleteError ? <Alert>{deleteError}</Alert> : null}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setDeleteOpen(false)} className="btn-ghost">
              Cancel
            </button>
            <button type="button" onClick={onDelete} disabled={deleteLoading} className="btn-danger">
              <Trash2 className="h-4 w-4" />
              {deleteLoading ? "Deleting…" : "Delete issue"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
