// Organization service: organizations, members/roles and invitations.
// Every function takes the authenticated userId from the API layer.

import "server-only";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import {
  requireOrganizationAccess,
  requireOrganizationManager,
} from "@/lib/access";
import { validateOrgName, validateRole, validateUsername } from "@/lib/validation";
import { actionError, actionOk, type ActionResult } from "@/lib/result";

const str = (value: unknown): string => (typeof value === "string" ? value : "");

function revalidateOrganization(organizationId: string) {
  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/organizations/${organizationId}`);
  revalidatePath(`/dashboard/organizations/${organizationId}/team`);
}

export async function createOrganization(
  userId: string,
  input: { name?: unknown },
): Promise<ActionResult<{ id: string }>> {
  const nameResult = validateOrgName(str(input.name));
  if (!nameResult.ok) return actionError(nameResult.error);

  const organization = await prisma.organization.create({
    data: {
      name: nameResult.value,
      ownerId: userId,
      memberships: { create: { userId, role: "OWNER" } },
    },
    select: { id: true },
  });

  revalidatePath("/dashboard");
  return actionOk(organization, "Organization created.");
}

export async function updateOrganization(
  userId: string,
  organizationId: string,
  input: { name?: unknown },
): Promise<ActionResult> {
  const access = await requireOrganizationManager(userId, organizationId);
  if (!access.ok) return actionError(access.error);
  const nameResult = validateOrgName(str(input.name));
  if (!nameResult.ok) return actionError(nameResult.error);

  await prisma.organization.update({
    where: { id: organizationId },
    data: { name: nameResult.value },
  });
  revalidateOrganization(organizationId);
  return actionOk(undefined, "Organization updated.");
}

export async function deleteOrganization(
  userId: string,
  organizationId: string,
): Promise<ActionResult> {
  const access = await requireOrganizationManager(userId, organizationId);
  if (!access.ok) return actionError(access.error);

  // Memberships, invitations, projects and issues cascade via the schema relations.
  await prisma.organization.delete({ where: { id: organizationId } });
  revalidatePath("/dashboard");
  return actionOk(undefined, "Organization deleted.");
}

export async function updateMemberRole(
  userId: string,
  organizationId: string,
  memberUserId: string,
  input: { role?: unknown },
): Promise<ActionResult> {
  const access = await requireOrganizationManager(userId, organizationId);
  if (!access.ok) return actionError(access.error);

  const roleResult = validateRole(str(input.role));
  if (!roleResult.ok) return actionError(roleResult.error);

  const target = await prisma.membership.findUnique({
    where: { userId_organizationId: { userId: memberUserId, organizationId } },
    select: { role: true },
  });
  if (!target) return actionError("Member not found.");
  if (target.role === "OWNER") return actionError("The owner's role cannot be changed.");

  await prisma.membership.update({
    where: { userId_organizationId: { userId: memberUserId, organizationId } },
    data: { role: roleResult.value as "ADMIN" | "MANAGER" },
  });
  revalidateOrganization(organizationId);
  return actionOk(undefined, "Role updated.");
}

export async function removeMember(
  userId: string,
  organizationId: string,
  memberUserId: string,
): Promise<ActionResult> {
  const access = await requireOrganizationManager(userId, organizationId);
  if (!access.ok) return actionError(access.error);

  const target = await prisma.membership.findUnique({
    where: { userId_organizationId: { userId: memberUserId, organizationId } },
    select: { role: true },
  });
  if (!target) return actionError("Member not found.");
  if (target.role === "OWNER") {
    return actionError("The owner cannot be removed from the organization.");
  }

  await prisma.membership.delete({
    where: { userId_organizationId: { userId: memberUserId, organizationId } },
  });
  revalidateOrganization(organizationId);
  return actionOk(undefined, "Member removed.");
}

export async function inviteToOrganization(
  userId: string,
  organizationId: string,
  input: { username?: unknown },
): Promise<ActionResult> {
  const access = await requireOrganizationManager(userId, organizationId);
  if (!access.ok) return actionError(access.error);

  const usernameResult = validateUsername(str(input.username));
  if (!usernameResult.ok) return actionError("Enter a valid username to invite.");

  const invitee = await prisma.user.findUnique({
    where: { usernameLower: usernameResult.value.toLowerCase() },
    select: { id: true, username: true },
  });
  if (!invitee) return actionError(`No user named "${usernameResult.value}" exists.`);
  if (invitee.id === userId) return actionError("You can't invite yourself.");

  const existingMember = await prisma.membership.findUnique({
    where: { userId_organizationId: { userId: invitee.id, organizationId } },
    select: { id: true },
  });
  if (existingMember) return actionError(`${invitee.username} is already a member.`);

  const pending = await prisma.invitation.findFirst({
    where: { organizationId, inviteeId: invitee.id, status: "PENDING" },
    select: { id: true },
  });
  if (pending) return actionError(`An invitation is already pending for ${invitee.username}.`);

  await prisma.invitation.create({
    data: { organizationId, inviterId: userId, inviteeId: invitee.id },
  });
  revalidateOrganization(organizationId);
  return actionOk(undefined, `Invitation sent to ${invitee.username}.`);
}

export async function revokeInvitation(
  userId: string,
  invitationId: string,
): Promise<ActionResult> {
  const invitation = await prisma.invitation.findUnique({
    where: { id: invitationId },
    select: { organizationId: true },
  });
  if (!invitation) return actionError("Invitation not found.");
  const access = await requireOrganizationManager(userId, invitation.organizationId);
  if (!access.ok) return actionError(access.error);

  await prisma.invitation.delete({ where: { id: invitationId } });
  revalidateOrganization(invitation.organizationId);
  return actionOk(undefined, "Invitation revoked.");
}

export async function acceptInvitation(
  userId: string,
  invitationId: string,
): Promise<ActionResult> {
  const invitation = await prisma.invitation.findUnique({
    where: { id: invitationId },
    select: { id: true, inviteeId: true, organizationId: true, status: true },
  });
  if (!invitation || invitation.inviteeId !== userId) return actionError("Invitation not found.");
  if (invitation.status !== "PENDING") return actionError("This invitation is no longer pending.");

  const organization = await prisma.organization.findUnique({
    where: { id: invitation.organizationId },
    select: { ownerId: true },
  });
  if (!organization) return actionError("This organization no longer exists.");
  if (organization.ownerId === userId) {
    await prisma.invitation.update({
      where: { id: invitationId },
      data: { status: "ACCEPTED", respondedAt: new Date() },
    });
    return actionOk(undefined, "You already own this organization.");
  }

  await prisma.$transaction([
    prisma.membership.upsert({
      where: {
        userId_organizationId: { userId, organizationId: invitation.organizationId },
      },
      create: { userId, organizationId: invitation.organizationId, role: "MANAGER" },
      update: {},
    }),
    prisma.invitation.update({
      where: { id: invitationId },
      data: { status: "ACCEPTED", respondedAt: new Date() },
    }),
    prisma.invitation.updateMany({
      where: {
        inviteeId: userId,
        organizationId: invitation.organizationId,
        status: "PENDING",
        id: { not: invitationId },
      },
      data: { status: "DECLINED", respondedAt: new Date() },
    }),
  ]);

  revalidateOrganization(invitation.organizationId);
  return actionOk(undefined, "Invitation accepted.");
}

export async function declineInvitation(
  userId: string,
  invitationId: string,
): Promise<ActionResult> {
  const invitation = await prisma.invitation.findUnique({
    where: { id: invitationId },
    select: { inviteeId: true, organizationId: true, status: true },
  });
  if (!invitation || invitation.inviteeId !== userId) return actionError("Invitation not found.");
  if (invitation.status !== "PENDING") return actionError("This invitation is no longer pending.");

  await prisma.invitation.update({
    where: { id: invitationId },
    data: { status: "DECLINED", respondedAt: new Date() },
  });
  revalidatePath("/dashboard");
  return actionOk(undefined, "Invitation declined.");
}

export async function leaveOrganization(
  userId: string,
  organizationId: string,
): Promise<ActionResult> {
  const access = await requireOrganizationAccess(userId, organizationId);
  if (!access.ok) return actionError(access.error);
  if (access.value.role === "OWNER") {
    return actionError("The owner can't leave — delete the organization instead.");
  }

  await prisma.membership.delete({
    where: { userId_organizationId: { userId, organizationId } },
  });
  revalidatePath("/dashboard");
  return actionOk(undefined, "You left the organization.");
}
