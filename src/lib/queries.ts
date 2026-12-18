// Read-only data queries used by Server Components.
// Components/pages should call these instead of writing Prisma queries inline, so a query
// is written once and reused everywhere.

import "server-only";
import { prisma } from "@/lib/prisma";

export type OrgSummary = {
  id: string;
  name: string;
  role: "OWNER" | "ADMIN" | "MANAGER";
  isCreator: boolean;
  ownerUsername: string;
  memberCount: number;
  projectCount: number;
  openIssueCount: number;
};

const summarySelect = {
  id: true,
  name: true,
  ownerId: true,
  owner: { select: { username: true } },
  _count: { select: { memberships: true, projects: true } },
} as const;

/** Organizations the user created (grouped as "My Organizations"). */
export async function getMyOrganizations(userId: string): Promise<OrgSummary[]> {
  const orgs = await prisma.organization.findMany({
    where: { ownerId: userId },
    orderBy: { createdAt: "desc" },
    select: summarySelect,
  });
  const openCounts = await countOpenIssues(orgs.map((o) => o.id));
  return orgs.map((o) => ({
    id: o.id,
    name: o.name,
    role: "OWNER",
    isCreator: true,
    ownerUsername: o.owner.username,
    memberCount: o._count.memberships,
    projectCount: o._count.projects,
    openIssueCount: openCounts[o.id] ?? 0,
  }));
}

/** Organizations the user joined via an accepted invitation (grouped as "Other Organizations"). */
export async function getOtherOrganizations(userId: string): Promise<OrgSummary[]> {
  const memberships = await prisma.membership.findMany({
    where: { userId, organization: { ownerId: { not: userId } } },
    orderBy: { joinedAt: "desc" },
    select: { role: true, organization: { select: summarySelect } },
  });
  const openCounts = await countOpenIssues(memberships.map((m) => m.organization.id));
  return memberships.map((m) => ({
    id: m.organization.id,
    name: m.organization.name,
    role: m.role,
    isCreator: false,
    ownerUsername: m.organization.owner.username,
    memberCount: m.organization._count.memberships,
    projectCount: m.organization._count.projects,
    openIssueCount: openCounts[m.organization.id] ?? 0,
  }));
}

/** Open (not closed) issue count per organization id. */
async function countOpenIssues(organizationIds: string[]) {
  if (organizationIds.length === 0) return {} as Record<string, number>;
  const projects = await prisma.project.findMany({
    where: { organizationId: { in: organizationIds } },
    select: {
      organizationId: true,
      _count: { select: { issues: { where: { status: { not: "CLOSED" } } } } },
    },
  });
  const totals: Record<string, number> = {};
  for (const project of projects) {
    totals[project.organizationId] =
      (totals[project.organizationId] ?? 0) + project._count.issues;
  }
  return totals;
}

/** Organization header info + projects for the organization dashboard. */
export async function getOrganizationOverview(organizationId: string) {
  const organization = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: {
      id: true,
      name: true,
      createdAt: true,
      ownerId: true,
      owner: { select: { id: true, username: true } },
      _count: { select: { memberships: true } },
    },
  });
  if (!organization) return null;

  const projects = await prisma.project.findMany({
    where: { organizationId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      githubUrl: true,
      color: true,
      createdAt: true,
      createdBy: { select: { username: true } },
      issues: { select: { priority: true, status: true } },
    },
  });

  return {
    organization,
    projects: projects.map((project) => {
      const priorityCounts: Record<string, number> = {};
      let openCount = 0;
      for (const issue of project.issues) {
        priorityCounts[issue.priority] = (priorityCounts[issue.priority] ?? 0) + 1;
        if (issue.status !== "CLOSED") openCount += 1;
      }
      return {
        id: project.id,
        name: project.name,
        githubUrl: project.githubUrl,
        color: project.color,
        createdAt: project.createdAt,
        createdByUsername: project.createdBy.username,
        issueCount: project.issues.length,
        openCount,
        priorityCounts,
      };
    }),
  };
}

/** Members + pending invitations + sent invitations for the team manager. */
export async function getOrganizationTeam(organizationId: string) {
  const [memberships, pendingInvitations, sentInvitations] = await Promise.all([
    prisma.membership.findMany({
      where: { organizationId },
      orderBy: { joinedAt: "asc" },
      select: {
        id: true,
        role: true,
        joinedAt: true,
        user: { select: { id: true, username: true } },
      },
    }),
    prisma.invitation.findMany({
      where: { organizationId, status: "PENDING" },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        createdAt: true,
        invitee: { select: { username: true } },
        inviter: { select: { username: true } },
      },
    }),
    prisma.invitation.findMany({
      where: { organizationId, status: { not: "PENDING" } },
      orderBy: { respondedAt: "desc" },
      take: 10,
      select: {
        id: true,
        status: true,
        respondedAt: true,
        invitee: { select: { username: true } },
      },
    }),
  ]);
  return { memberships, pendingInvitations, sentInvitations };
}

/** Pending invitations addressed to the user. */
export async function getIncomingInvitations(userId: string) {
  return prisma.invitation.findMany({
    where: { inviteeId: userId, status: "PENDING", organization: { ownerId: { not: userId } } },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      createdAt: true,
      organization: { select: { id: true, name: true, owner: { select: { username: true } } } },
      inviter: { select: { username: true } },
    },
  });
}

/** Project header + issue list for the project dashboard. */
export async function getProjectOverview(projectId: string) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: {
      id: true,
      name: true,
      githubUrl: true,
      color: true,
      createdAt: true,
      organizationId: true,
      organization: { select: { id: true, name: true } },
      createdBy: { select: { username: true } },
      issues: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          title: true,
          description: true,
          priority: true,
          status: true,
          createdAt: true,
          updatedAt: true,
          createdBy: { select: { username: true } },
        },
      },
    },
  });
  return project;
}

/** One issue with its project/organization breadcrumb info. */
export async function getIssueDetail(issueId: string) {
  return prisma.issue.findUnique({
    where: { id: issueId },
    select: {
      id: true,
      title: true,
      description: true,
      priority: true,
      status: true,
      createdAt: true,
      updatedAt: true,
      createdBy: { select: { username: true } },
      project: {
        select: {
          id: true,
          name: true,
          color: true,
          organizationId: true,
          organization: { select: { id: true, name: true } },
        },
      },
    },
  });
}

export async function getPendingInvitationCount(userId: string) {
  return prisma.invitation.count({
    where: { inviteeId: userId, status: "PENDING", organization: { ownerId: { not: userId } } },
  });
}

/** Profile page data: account info + activity counters. */
export async function getProfileData(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, username: true, createdAt: true },
  });
  if (!user) return null;

  const [ownedCount, joinedCount, projectsCreated, issuesCreated, pendingInvites] =
    await Promise.all([
      prisma.organization.count({ where: { ownerId: userId } }),
      prisma.membership.count({ where: { userId, organization: { ownerId: { not: userId } } } }),
      prisma.project.count({ where: { createdById: userId } }),
      prisma.issue.count({ where: { createdById: userId } }),
      prisma.invitation.count({
        where: { inviteeId: userId, status: "PENDING", organization: { ownerId: { not: userId } } },
      }),
    ]);

  return {
    user: {
      id: user.id,
      username: user.username,
      createdAt: user.createdAt.toISOString(),
    },
    stats: {
      ownedCount,
      joinedCount,
      projectsCreated,
      issuesCreated,
      pendingInvites,
    },
  };
}
