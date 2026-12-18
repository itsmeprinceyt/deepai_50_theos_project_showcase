// Central permission rules. Every organization / project / issue service and page
// calls into this module so the rules live in ONE place.
//
// Role rules:
// - OWNER   : created the organization. Can do everything.
// - ADMIN   : can do everything the owner can, except kick the owner or remove the owner's access.
// - MANAGER : can read projects and issues and change an issue's status. Nothing else.

import "server-only";
import { prisma } from "@/lib/prisma";
import type { Role } from "@/generated/prisma/enums";

export type AccessResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string };

const ok = <T>(value: T): AccessResult<T> => ({ ok: true, value });
const fail = (error: string): AccessResult<never> => ({ ok: false, error });

export type OrgAccess = {
  userId: string;
  organizationId: string;
  role: Role;
};

export function canManageOrganization(role: Role): boolean {
  return role === "OWNER" || role === "ADMIN";
}

export function canEditIssues(role: Role): boolean {
  return canManageOrganization(role);
}

export function canChangeIssuePriority(role: Role): boolean {
  return canManageOrganization(role);
}

// Every member (including managers) can move an issue to a new status, so there is no
// canChangeIssueStatus() helper — status changes only require organization access.

/** Checks that `userId` belongs to the organization and returns their role. */
export async function getOrganizationAccess(
  userId: string,
  organizationId: string,
): Promise<OrgAccess | null> {
  const membership = await prisma.membership.findUnique({
    where: { userId_organizationId: { userId, organizationId } },
    select: { role: true },
  });
  if (!membership) return null;
  return { userId, organizationId, role: membership.role };
}

export async function requireOrganizationAccess(
  userId: string,
  organizationId: string,
): Promise<AccessResult<OrgAccess>> {
  const access = await getOrganizationAccess(userId, organizationId);
  return access ? ok(access) : fail("You don't have access to this organization.");
}

export async function requireOrganizationManager(
  userId: string,
  organizationId: string,
): Promise<AccessResult<OrgAccess>> {
  const access = await requireOrganizationAccess(userId, organizationId);
  if (!access.ok) return access;
  if (!canManageOrganization(access.value.role)) {
    return fail("You need an Owner or Admin role to do that.");
  }
  return access;
}

/** Loads a project and the caller's organization access in one place. */
export async function requireProjectAccess(userId: string, projectId: string) {
  const project = await prisma.project.findUnique({ where: { id: projectId } });
  if (!project) return fail("Project not found.");
  const access = await requireOrganizationAccess(userId, project.organizationId);
  if (!access.ok) return fail("You don't have access to this project.");
  return ok({ project, ...access.value });
}

/** Loads an issue (with project + organization id) and the caller's organization access. */
export async function requireIssueAccess(userId: string, issueId: string) {
  const issue = await prisma.issue.findUnique({
    where: { id: issueId },
    include: { project: { select: { id: true, name: true, organizationId: true, color: true } } },
  });
  if (!issue) return fail("Issue not found.");
  const access = await requireOrganizationAccess(userId, issue.project.organizationId);
  if (!access.ok) return fail("You don't have access to this issue.");
  return ok({ issue, ...access.value });
}
