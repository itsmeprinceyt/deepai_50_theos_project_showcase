// Project service: create / update / delete projects inside an organization.

import "server-only";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireOrganizationManager, requireProjectAccess } from "@/lib/access";
import {
  validateGithubUrl,
  validateProjectColor,
  validateProjectName,
} from "@/lib/validation";
import { actionError, actionOk, type ActionResult } from "@/lib/result";

const str = (value: unknown): string => (typeof value === "string" ? value : "");

function revalidateOrganizationDashboard(organizationId: string) {
  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/organizations/${organizationId}`);
}

function parseProjectFields(input: {
  name?: unknown;
  githubUrl?: unknown;
  color?: unknown;
}):
  | { ok: true; value: { name: string; githubUrl: string; color: string } }
  | { ok: false; error: string } {
  const name = validateProjectName(str(input.name));
  if (!name.ok) return name;
  const githubUrl = validateGithubUrl(str(input.githubUrl));
  if (!githubUrl.ok) return githubUrl;
  const color = validateProjectColor(str(input.color));
  if (!color.ok) return color;
  return {
    ok: true,
    value: { name: name.value, githubUrl: githubUrl.value, color: color.value },
  };
}

export async function createProject(
  userId: string,
  organizationId: string,
  input: { name?: unknown; githubUrl?: unknown; color?: unknown },
): Promise<ActionResult<{ id: string }>> {
  const access = await requireOrganizationManager(userId, organizationId);
  if (!access.ok) return actionError(access.error);

  const fields = parseProjectFields(input);
  if (!fields.ok) return actionError(fields.error);

  const project = await prisma.project.create({
    data: { ...fields.value, organizationId, createdById: userId },
    select: { id: true },
  });

  revalidateOrganizationDashboard(organizationId);
  return actionOk(project, "Project created.");
}

export async function updateProject(
  userId: string,
  projectId: string,
  input: { name?: unknown; githubUrl?: unknown; color?: unknown },
): Promise<ActionResult> {
  const access = await requireProjectAccess(userId, projectId);
  if (!access.ok) return actionError(access.error);
  if (access.value.role === "MANAGER") {
    return actionError("You need an Owner or Admin role to edit projects.");
  }

  const fields = parseProjectFields(input);
  if (!fields.ok) return actionError(fields.error);

  await prisma.project.update({ where: { id: projectId }, data: fields.value });

  revalidateOrganizationDashboard(access.value.project.organizationId);
  revalidatePath(`/dashboard/projects/${projectId}`);
  return actionOk(undefined, "Project updated.");
}

export async function deleteProject(
  userId: string,
  projectId: string,
): Promise<ActionResult> {
  const access = await requireProjectAccess(userId, projectId);
  if (!access.ok) return actionError(access.error);
  if (access.value.role === "MANAGER") {
    return actionError("You need an Owner or Admin role to delete projects.");
  }

  const organizationId = access.value.project.organizationId;
  // Issues cascade via the schema relation.
  await prisma.project.delete({ where: { id: projectId } });

  revalidateOrganizationDashboard(organizationId);
  return actionOk(undefined, "Project deleted.");
}
