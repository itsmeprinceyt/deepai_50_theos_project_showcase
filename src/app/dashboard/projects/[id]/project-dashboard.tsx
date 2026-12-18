"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpDown,
  ExternalLink,
  GitBranch,
  ListChecks,
  Pencil,
  Plus,
  Search,
  Settings,
  Trash2,
} from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Modal } from "@/components/ui/modal";
import { EmptyState } from "@/components/empty-state";
import { PriorityBadge, RoleBadge } from "@/components/badges";
import { ProjectFormModal } from "@/components/project-form-modal";
import { api, getApiErrorMessage } from "@/lib/api-client";
import {
  ISSUE_STATUSES,
  PRIORITIES,
  priorityMeta,
  resolveProjectColor,
  statusMeta,
} from "@/lib/constants";
import { formatDate } from "@/lib/format";

type Role = "OWNER" | "ADMIN" | "MANAGER";

type IssueItem = {
  id: string;
  title: string;
  description: string;
  priority: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  createdByUsername: string;
};

type SortKey = "priority-desc" | "priority-asc" | "newest" | "oldest";

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "priority-desc", label: "Priority: Urgent first" },
  { value: "priority-asc", label: "Priority: Low first" },
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
];

const ACTIVE_STATUSES = new Set(["OPEN", "IN_PROGRESS"]);

export function ProjectDashboard({
  organization,
  project,
  role,
  issues,
}: {
  organization: { id: string; name: string };
  project: {
    id: string;
    name: string;
    githubUrl: string;
    color: string;
    createdAt: string;
    createdByUsername: string;
  };
  role: Role;
  issues: IssueItem[];
}) {
  const router = useRouter();
  const canManage = role === "OWNER" || role === "ADMIN";
  const hex = resolveProjectColor(project.color);

  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("priority-desc");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [error, setError] = useState<string | null>(null);
  const [updatingIssueId, setUpdatingIssueId] = useState<string | null>(null);

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const activePriorityCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const issue of issues) {
      if (ACTIVE_STATUSES.has(issue.status)) {
        counts[issue.priority] = (counts[issue.priority] ?? 0) + 1;
      }
    }
    return counts;
  }, [issues]);

  const visibleIssues = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    const filtered = issues.filter((issue) => {
      if (statusFilter !== "ALL" && issue.status !== statusFilter) return false;
      if (!normalized) return true;
      return (
        issue.title.toLowerCase().includes(normalized) ||
        issue.description.toLowerCase().includes(normalized)
      );
    });

    const weight = (priority: string) => priorityMeta(priority).weight;
    return [...filtered].sort((a, b) => {
      switch (sort) {
        case "priority-desc":
          return weight(b.priority) - weight(a.priority) || b.createdAt.localeCompare(a.createdAt);
        case "priority-asc":
          return weight(a.priority) - weight(b.priority) || b.createdAt.localeCompare(a.createdAt);
        case "newest":
          return b.createdAt.localeCompare(a.createdAt);
        case "oldest":
          return a.createdAt.localeCompare(b.createdAt);
      }
    });
  }, [issues, query, sort, statusFilter]);

  const hasFilters = query.trim() !== "" || statusFilter !== "ALL";

  async function updateStatus(issue: IssueItem, status: string) {
    if (status === issue.status) return;
    setError(null);
    setUpdatingIssueId(issue.id);
    try {
      await api.patch(`/issues/${issue.id}/status`, { status });
      router.refresh();
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not update the issue status."));
    } finally {
      setUpdatingIssueId(null);
    }
  }

  async function onDeleteProject() {
    setDeleteError(null);
    setDeleteLoading(true);
    try {
      await api.delete(`/projects/${project.id}`);
      router.push(`/dashboard/organizations/${organization.id}`);
      router.refresh();
    } catch (err) {
      setDeleteError(getApiErrorMessage(err, "Could not delete the project."));
      setDeleteLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <Link
        href={`/dashboard/organizations/${organization.id}`}
        className="inline-flex items-center gap-1.5 text-sm text-zinc-400 transition-colors hover:text-gold-300"
      >
        <ArrowLeft className="h-4 w-4" />
        {organization.name}
      </Link>

      <header className="surface mt-4 p-5 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className="inline-block h-3.5 w-3.5 shrink-0 rounded-full"
                style={{ backgroundColor: hex }}
              />
              <h1 className="min-w-0 break-words text-2xl font-semibold tracking-tight text-zinc-50">
                {project.name}
              </h1>
              <RoleBadge role={role} />
            </div>
            <p className="mt-2 text-sm text-zinc-400">
              Created by <span className="text-zinc-200">@{project.createdByUsername}</span> ·{" "}
              {formatDate(project.createdAt)}
            </p>
            <a
              href={project.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex max-w-full items-center gap-1.5 text-sm text-gold-300 transition-colors hover:text-gold-200"
            >
              <GitBranch className="h-4 w-4 shrink-0" />
              <span className="truncate">{project.githubUrl.replace(/^https?:\/\//, "")}</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canManage ? (
              <>
                <button type="button" onClick={() => setEditOpen(true)} className="btn-outline">
                  <Pencil className="h-4 w-4" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDeleteError(null);
                    setDeleteOpen(true);
                  }}
                  className="btn-danger"
                >
                  <Trash2 className="h-4 w-4" />
                  Delete
                </button>
              </>
            ) : (
              <span className="rounded-lg border border-white/[0.07] bg-white/[0.02] px-3 py-2 text-xs text-zinc-400">
                <Settings className="mr-1.5 inline h-3.5 w-3.5" />
                Manager access: change issue status only.
              </span>
            )}
          </div>
        </div>

        <div className="mt-5 border-t border-white/[0.06] pt-4">
          <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
            Active priorities
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {PRIORITIES.map((priority) => {
              const count = activePriorityCounts[priority.id] ?? 0;
              return (
                <span
                  key={priority.id}
                  className={`chip ${count > 0 ? priority.tone : "border-white/[0.06] bg-transparent text-zinc-600"}`}
                >
                  {priority.label}: {count}
                </span>
              );
            })}
          </div>
        </div>
      </header>

      {error ? (
        <div className="mt-4">
          <Alert>{error}</Alert>
        </div>
      ) : null}

      <section className="mt-8">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-semibold text-zinc-50">
              <ListChecks className="h-4 w-4 text-gold-400" />
              Issues
              <span className="text-sm font-normal text-zinc-500">({issues.length})</span>
            </h2>
            <p className="text-xs text-zinc-500">Search by title or description and sort by priority.</p>
          </div>
          {canManage ? (
            <Link
              href={`/dashboard/projects/${project.id}/issues/new`}
              className="btn-primary self-start sm:self-auto"
            >
              <Plus className="h-4 w-4" />
              New Issue
            </Link>
          ) : null}
        </div>

        {/* Search + sort bar (above the issues list) */}
        <div className="surface flex flex-col gap-3 p-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <label htmlFor="issue-search" className="sr-only">
              Search issues
            </label>
            <input
              id="issue-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="input pl-9"
              placeholder="Search title and description…"
            />
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="issue-status-filter" className="sr-only">
              Filter by status
            </label>
            <select
              id="issue-status-filter"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="input w-full sm:w-36"
            >
              <option value="ALL">All statuses</option>
              {ISSUE_STATUSES.map((status) => (
                <option key={status.id} value={status.id}>
                  {status.label}
                </option>
              ))}
            </select>
            <label htmlFor="issue-sort" className="sr-only">
              Sort issues
            </label>
            <div className="relative">
              <ArrowUpDown className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
              <select
                id="issue-sort"
                value={sort}
                onChange={(event) => setSort(event.target.value as SortKey)}
                className="input w-full pl-8 sm:w-48"
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {hasFilters ? (
          <p className="mt-2 text-xs text-zinc-500">
            Showing {visibleIssues.length} of {issues.length} issues
          </p>
        ) : null}

        {issues.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              icon={ListChecks}
              title="No issues yet"
              description={
                canManage
                  ? "Create the first issue with a title, markdown description and priority."
                  : "No issues have been created in this project yet."
              }
              action={
                canManage ? (
                  <Link
                    href={`/dashboard/projects/${project.id}/issues/new`}
                    className="btn-primary"
                  >
                    <Plus className="h-4 w-4" />
                    New Issue
                  </Link>
                ) : undefined
              }
            />
          </div>
        ) : visibleIssues.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              icon={Search}
              title="No matching issues"
              description="Try a different search term or clear the filters."
              action={
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setStatusFilter("ALL");
                  }}
                  className="btn-outline"
                >
                  Clear filters
                </button>
              }
            />
          </div>
        ) : (
          <ul className="mt-4 space-y-3">
            {visibleIssues.map((issue) => (
              <li
                key={issue.id}
                className="surface p-4 transition-colors hover:border-white/15"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/dashboard/projects/${project.id}/issues/${issue.id}`}
                        className="text-base font-semibold text-zinc-50 transition-colors hover:text-gold-200"
                      >
                        {issue.title}
                      </Link>
                      <PriorityBadge priority={issue.priority} />
                    </div>
                    {issue.description ? (
                      <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-zinc-400">
                        {issue.description.replace(/[#*_`>\-\[\]()]/g, " ").replace(/\s+/g, " ").trim()}
                      </p>
                    ) : null}
                    <p className="mt-2 text-xs text-zinc-500">
                      @{issue.createdByUsername} · Updated {formatDate(issue.updatedAt)}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                    <label htmlFor={`status-${issue.id}`} className="sr-only">
                      Status for {issue.title}
                    </label>
                    <select
                      id={`status-${issue.id}`}
                      value={issue.status}
                      disabled={updatingIssueId === issue.id}
                      onChange={(event) => updateStatus(issue, event.target.value)}
                      title="Change status"
                      className={`input w-36 py-1.5 text-xs disabled:opacity-60 ${statusMeta(issue.status).tone}`}
                    >
                      {ISSUE_STATUSES.map((status) => (
                        <option key={status.id} value={status.id} className="bg-ink-850 text-zinc-100">
                          {status.label}
                        </option>
                      ))}
                    </select>
                    <Link
                      href={`/dashboard/projects/${project.id}/issues/${issue.id}`}
                      className="text-xs font-medium text-gold-300 transition-colors hover:text-gold-200"
                    >
                      View details →
                    </Link>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ProjectFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        mode="edit"
        organizationId={organization.id}
        project={{
          id: project.id,
          name: project.name,
          githubUrl: project.githubUrl,
          color: project.color,
        }}
      />

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete project?"
        description="This permanently deletes the project and all of its issues. This cannot be undone."
      >
        <div className="space-y-4">
          {deleteError ? <Alert>{deleteError}</Alert> : null}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setDeleteOpen(false)} className="btn-ghost">
              Cancel
            </button>
            <button
              type="button"
              onClick={onDeleteProject}
              disabled={deleteLoading}
              className="btn-danger"
            >
              <Trash2 className="h-4 w-4" />
              {deleteLoading ? "Deleting…" : "Delete project"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
