import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getOrganizationAccess } from "@/lib/access";
import { requireUser } from "@/lib/auth";
import { getOrganizationTeam } from "@/lib/queries";
import { prisma } from "@/lib/prisma";
import { TeamView } from "./team-view";

type Props = { params: Promise<{ id: string }> };

function TeamSkeleton() {
  return (
    <div className="mx-auto w-full max-w-4xl animate-pulse px-4 py-8 sm:px-6 sm:py-10" aria-hidden>
      <div className="h-4 w-32 rounded bg-white/[0.06]" />
      <div className="surface mt-4 h-28" />
      <div className="surface mt-6 h-64" />
    </div>
  );
}

async function TeamContent({ params }: Props) {
  const { id } = await params;
  const user = await requireUser(`/dashboard/organizations/${id}/team`);
  const access = await getOrganizationAccess(user.id, id);
  if (!access) notFound();

  const [team, organization] = await Promise.all([
    getOrganizationTeam(id),
    prisma.organization.findUnique({
      where: { id },
      select: { id: true, name: true, ownerId: true },
    }),
  ]);
  if (!organization) notFound();

  return (
    <TeamView
      organization={{
        id: organization.id,
        name: organization.name,
        ownerId: organization.ownerId,
      }}
      currentUserId={user.id}
      role={access.role}
      members={team.memberships.map((membership) => ({
        membershipId: membership.id,
        userId: membership.user.id,
        username: membership.user.username,
        role: membership.role,
        joinedAt: membership.joinedAt.toISOString(),
      }))}
      pendingInvitations={team.pendingInvitations.map((invitation) => ({
        id: invitation.id,
        createdAt: invitation.createdAt.toISOString(),
        inviteeUsername: invitation.invitee.username,
        inviterUsername: invitation.inviter.username,
      }))}
      sentInvitations={team.sentInvitations.map((invitation) => ({
        id: invitation.id,
        status: invitation.status,
        respondedAt: invitation.respondedAt ? invitation.respondedAt.toISOString() : null,
        inviteeUsername: invitation.invitee.username,
      }))}
    />
  );
}

export default function TeamPage({ params }: Props) {
  return (
    <Suspense fallback={<TeamSkeleton />}>
      <TeamContent params={params} />
    </Suspense>
  );
}
