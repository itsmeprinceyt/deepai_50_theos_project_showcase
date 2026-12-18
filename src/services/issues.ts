// Issue service: create / update / change status / delete issues.
// Role rules (see src/lib/access.ts): managers may only change the status.

import "server-only";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireIssueAccess, requireProjectAccess } from "@/lib/access";
import {
  validateIssueDescription,
  validateIssueTitle,
  validatePriority,
  validateStatus,
} from "@/lib/validation";
import { actionError, actionOk, type ActionResult } from "@/lib/result";

const str = (value: unknown): string => (typeof value === "string" ? value : "");

type Priority = "NOT_IMPORTANT" | "LOW" | "MEDIUM" | "HIGH" | "URGENT";
type Status = "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";

function revalidateIssueSurfaces(organizationId: string, projectId: string, issueId?: string) {
  revalidatePath(`/dashboard/projects/${projectId}`);
  if (issueId) revalidatePath(`/dashboard/projects/${projectId}/issues/${issueId}`);
  revalidatePath(`/dashboard/organizations/${organizationId}`);
  revalidatePath("/dashboard");
}

function parseIssueFields(input: {
  title?: unknown;
  description?: unknown;
  priority?: unknown;
}):
  | { ok: true; value: { title: string; description: string; priority: Priority } }
  | { ok: false; error: string } {
  const title = validateIssueTitle(str(input.title));
  if (!title.ok) return title;
  const description = validateIssueDescription(str(input.description));
  if (!description.ok) return description;
  const priority = validatePriority(str(input.priority));
  if (!priority.ok) return priority;
  return {
    ok: true,
    value: {
      title: title.value,
      description: description.value,
      priority: priority.value as Priority,
    },
  };
}

export async function createIssue(
  userId: string,
  projectId: string,
  input: { title?: unknown; description?: unknown; priority?: unknown },
): Promise<ActionResult<{ id: string }>> {
  const access = await requireProjectAccess(userId, projectId);
  if (!access.ok) return actionError(access.error);
  if (access.value.role === "MANAGER") {
    return actionError("You need an Owner or Admin role to create issues.");
  }

  const fields = parseIssueFields(input);
  if (!fields.ok) return actionError(fields.error);

  const issue = await prisma.issue.create({
    data: { ...fields.value, projectId, createdById: userId },
    select: { id: true },
  });

  revalidateIssueSurfaces(access.value.project.organizationId, projectId);
  return actionOk(issue, "Issue created.");
}

export async function updateIssue(
  userId: string,
  issueId: string,
  input: { title?: unknown; description?: unknown; priority?: unknown },
): Promise<ActionResult> {
  const access = await requireIssueAccess(userId, issueId);
  if (!access.ok) return actionError(access.error);
  if (access.value.role === "MANAGER") {
    return actionError("Managers can only change the issue status.");
  }

  const fields = parseIssueFields(input);
  if (!fields.ok) return actionError(fields.error);

  await prisma.issue.update({ where: { id: issueId }, data: fields.value });
  revalidateIssueSurfaces(
    access.value.issue.project.organizationId,
    access.value.issue.project.id,
    issueId,
  );
  return actionOk(undefined, "Issue updated.");
}

/** Every member (Owner, Admin, Manager) can move an issue to a new status. */
export async function updateIssueStatus(
  userId: string,
  issueId: string,
  input: { status?: unknown },
): Promise<ActionResult> {
  const access = await requireIssueAccess(userId, issueId);
  if (!access.ok) return actionError(access.error);

  const statusResult = validateStatus(str(input.status));
  if (!statusResult.ok) return actionError(statusResult.error);

  await prisma.issue.update({
    where: { id: issueId },
    data: { status: statusResult.value as Status },
  });
  revalidateIssueSurfaces(
    access.value.issue.project.organizationId,
    access.value.issue.project.id,
    issueId,
  );
  return actionOk(undefined, "Status updated.");
}

export async function deleteIssue(
  userId: string,
  issueId: string,
): Promise<ActionResult> {
  const access = await requireIssueAccess(userId, issueId);
  if (!access.ok) return actionError(access.error);
  if (access.value.role === "MANAGER") {
    return actionError("You need an Owner or Admin role to delete issues.");
  }

  const { organizationId, id: projectId } = access.value.issue.project;
  await prisma.issue.delete({ where: { id: issueId } });
  revalidateIssueSurfaces(organizationId, projectId);
  return actionOk(undefined, "Issue deleted.");
}
