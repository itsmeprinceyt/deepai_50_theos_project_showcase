"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ExternalLink,
  FolderKanban,
  FolderPlus,
  GitBranch,
  ListChecks,
  Pencil,
  Plus,
  Settings,
  Trash2,
  UsersRound,
} from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { RoleBadge } from "@/components/badges";
import { EmptyState } from "@/components/empty-state";
import { InviteButton } from "@/components/organization/invite-button";
import { ProjectFormModal, type ProjectFormValues } from "@/components/project-form-modal";
import { Modal } from "@/components/ui/modal";
import { api, getApiErrorMessage } from "@/lib/api-client";
import { PRIORITIES, priorityMeta, resolveProjectColor } from "@/lib/constants";
import { formatDate } from "@/lib/format";

type Role = "OWNER" | "ADMIN" | "MANAGER";

type OrganizationData = {
  id: string;
  name: string;
  createdAt: string;
  ownerUsername: string;
  memberCount: number;
};

type ProjectCardData = {
  id: string;
  name: string;
  githubUrl: string;
  color: string;
  createdAt: string;
  createdByUsername: string;
  issueCount: number;
  openCount: number;
  priorityCounts: Record<string, number>;
};

export function OrganizationDashboard({
  organization,
  role,
  projects,
}: {
  organization: OrganizationData;
  role: Role;
  currentUserId: string;
  projects: ProjectCardData[];
}) {
  const router = useRouter();
  const canManage = role === "OWNER" || role === "ADMIN";

  const [projectModal, setProjectModal] = useState<{ open: boolean; project?: ProjectFormValues }>({
    open: false,
  });

  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState(organization.name);
  const [editError, setEditError] = useState<string | null>(null);
  const [editLoading, setEditLoading] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const [deletingProjectId, setDeletingProjectId] = useState<string | null>(null);
  const [projectError, setProjectError] = useState<string | null>(null);

  const totalIssues = projects.reduce((sum, project) => sum + project.issueCount, 0);
  const openIssues = projects.reduce((sum, project) => sum + project.openCount, 0);

  async function onEditSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setEditError(null);
    setEditLoading(true);
    try {
      await api.patch(`/organizations/${organization.id}`, { name: editName });
      setEditOpen(false);
      router.refresh();
    } catch (err) {
      setEditError(getApiErrorMessage(err, "Could not update the organization."));
    } finally {
      setEditLoading(false);
    }
  }

  async function onDeleteOrganization() {
    setDeleteError(null);
    setDeleteLoading(true);
    try {
      await api.delete(`/organizations/${organization.id}`);
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setDeleteError(getApiErrorMessage(err, "Could not delete the organization."));
      setDeleteLoading(false);
    }
  }

  async function onDeleteProject(project: ProjectCardData) {
    setProjectError(null);
    setDeletingProjectId(project.id);
    try {
      await api.delete(`/projects/${project.id}`);
      router.refresh();
    } catch (err) {
      setProjectError(getApiErrorMessage(err, "Could not delete the project."));
    } finally {
      setDeletingProjectId(null);
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 text-sm text-zinc-400 transition-colors hover:text-gold-300"
      >
        <ArrowLeft className="h-4 w-4" />
        Dashboard
      </Link>

      <header className="surface mt-4 p-5 sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-2xl font-semibold tracking-tight text-zinc-50">
                {organization.name}
              </h1>
              {canManage ? (
                <InviteButton
                  organizationId={organization.id}
                  organizationName={organization.name}
                  compact
                />
              ) : null}
              <RoleBadge role={role} />
            </div>
            <p className="mt-2 text-sm text-zinc-400">
              Owner <span className="text-zinc-200">@{organization.ownerUsername}</span> ·{" "}
              {organization.memberCount} {organization.memberCount === 1 ? "member" : "members"} ·
              Created {formatDate(organization.createdAt)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canManage ? (
              <>
                <Link
                  href={`/dashboard/organizations/${organization.id}/team`}
                  className="btn-outline"
                >
                  <UsersRound className="h-4 w-4" />
                  Team
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setEditName(organization.name);
                    setEditError(null);
                    setEditOpen(true);
                  }}
                  className="btn-outline"
                >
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
                Manager access: read projects &amp; issues, change issue status.
              </span>
            )}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-2 sm:max-w-md">
          <StatBox icon={FolderKanban} label="Projects" value={projects.length} />
          <StatBox icon={ListChecks} label="Issues" value={totalIssues} />
          <StatBox icon={ListChecks} label="Open issues" value={openIssues} />
        </div>
      </header>

      {projectError ? (
        <div className="mt-4">
          <Alert>{projectError}</Alert>
        </div>
      ) : null}

      <section className="mt-8">
        <div className="mb-4 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-zinc-50">Projects</h2>
            <p className="text-xs text-zinc-500">All projects inside this organization.</p>
          </div>
          {canManage ? (
            <button
              type="button"
              onClick={() => setProjectModal({ open: true })}
              className="btn-primary"
            >
              <FolderPlus className="h-4 w-4" />
              New Project
            </button>
          ) : null}
        </div>

        {projects.length === 0 ? (
          <EmptyState
            icon={FolderKanban}
            title="No projects yet"
            description={
              canManage
                ? "Create a project, link its GitHub repository and pick a color."
                : "No projects have been added to this organization yet."
            }
            action={
              canManage ? (
                <button
                  type="button"
                  onClick={() => setProjectModal({ open: true })}
                  className="btn-primary"
                >
                  <Plus className="h-4 w-4" />
                  New Project
                </button>
              ) : undefined
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                canManage={canManage}
                deleting={deletingProjectId === project.id}
                onEdit={() =>
                  setProjectModal({
                    open: true,
                    project: {
                      id: project.id,
                      name: project.name,
                      githubUrl: project.githubUrl,
                      color: project.color,
                    },
                  })
                }
                onDelete={() => onDeleteProject(project)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Create / edit project */}
      <ProjectFormModal
        open={projectModal.open}
        mode={projectModal.project ? "edit" : "create"}
        project={projectModal.project}
        organizationId={organization.id}
        onClose={() => setProjectModal({ open: false })}
      />

      {/* Edit organization */}
      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit organization"
        description="Rename this organization. All members will see the new name."
      >
        <form onSubmit={onEditSubmit} className="space-y-4">
          {editError ? <Alert>{editError}</Alert> : null}
          <div>
            <label htmlFor="edit-org-name" className="label">
              Organization name
            </label>
            <input
              id="edit-org-name"
              value={editName}
              onChange={(event) => setEditName(event.target.value)}
              required
              autoFocus
              maxLength={60}
              className="input"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditOpen(false)} className="btn-ghost">
              Cancel
            </button>
            <button type="submit" disabled={editLoading || !editName.trim()} className="btn-primary">
              {editLoading ? "Saving…" : "Save changes"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete organization confirmation */}
      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete organization?"
        description="This permanently deletes the organization and every project and issue inside it. This cannot be undone."
      >
        <div className="space-y-4">
          {deleteError ? <Alert>{deleteError}</Alert> : null}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setDeleteOpen(false)} className="btn-ghost">
              Cancel
            </button>
            <button
              type="button"
              onClick={onDeleteOrganization}
              disabled={deleteLoading}
              className="btn-danger"
            >
              <Trash2 className="h-4 w-4" />
              {deleteLoading ? "Deleting…" : "Delete organization"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function StatBox({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof FolderKanban;
  label: string;
  value: number;
}) {
  return (
    <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2.5">
      <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-zinc-500">
        <Icon className="h-3.5 w-3.5 text-gold-400" />
        {label}
      </div>
      <p className="mt-1 text-lg font-semibold text-zinc-100">{value}</p>
    </div>
  );
}

function ProjectCard({
  project,
  canManage,
  deleting,
  onEdit,
  onDelete,
}: {
  project: ProjectCardData;
  canManage: boolean;
  deleting: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const hex = resolveProjectColor(project.color);
  const topPriorities = [...PRIORITIES]
    .reverse()
    .filter((priority) => (project.priorityCounts[priority.id] ?? 0) > 0)
    .slice(0, 3);

  return (
    <article className="surface flex flex-col p-4 transition-colors hover:border-white/15">
      <div className="flex items-start justify-between gap-3">
        <Link
          href={`/dashboard/projects/${project.id}`}
          className="flex min-w-0 items-center gap-2.5"
        >
          <span
            className="mt-0.5 inline-block h-3 w-3 shrink-0 rounded-full"
            style={{ backgroundColor: hex }}
          />
          <span className="truncate text-base font-semibold text-zinc-50 transition-colors hover:text-gold-200">
            {project.name}
          </span>
        </Link>
        <a
          href={project.githubUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open ${project.name} on GitHub`}
          title="Open GitHub repository"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-gold-300"
        >
          <GitBranch className="h-4 w-4" />
        </a>
      </div>

      <p className="mt-1 truncate text-xs text-zinc-500">
        <ExternalLink className="mr-1 inline h-3 w-3" />
        {project.githubUrl.replace(/^https?:\/\//, "")}
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="chip border-white/10 bg-white/[0.04] text-zinc-300">
          {project.openCount} open / {project.issueCount} total
        </span>
        {topPriorities.map((priority) => (
          <span key={priority.id} className={`chip ${priorityMeta(priority.id).tone}`}>
            {priority.label.replace(" Priority", "")}: {project.priorityCounts[priority.id]}
          </span>
        ))}
      </div>

      <p className="mt-3 text-xs text-zinc-500">
        Created by @{project.createdByUsername} · {formatDate(project.createdAt)}
      </p>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-3">
        <Link
          href={`/dashboard/projects/${project.id}`}
          className="text-xs font-medium text-gold-300 transition-colors hover:text-gold-200"
        >
          Open project →
        </Link>
        {canManage ? (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onEdit}
              aria-label={`Edit ${project.name}`}
              title="Edit project"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-gold-300"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onDelete}
              disabled={deleting}
              aria-label={`Delete ${project.name}`}
              title="Delete project"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-red-950/50 hover:text-red-300 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : null}
      </div>
    </article>
  );
}
