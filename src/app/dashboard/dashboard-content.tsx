import "server-only";
import { requireUser } from "@/lib/auth";
import { getIncomingInvitations, getMyOrganizations, getOtherOrganizations } from "@/lib/queries";
import { DashboardView } from "./dashboard-view";

export async function DashboardContent() {
  const user = await requireUser("/dashboard");
  const [myOrgs, otherOrgs, invitations] = await Promise.all([
    getMyOrganizations(user.id),
    getOtherOrganizations(user.id),
    getIncomingInvitations(user.id),
  ]);

  return (
    <DashboardView
      user={user}
      myOrganizations={myOrgs}
      otherOrganizations={otherOrgs}
      invitations={invitations.map((invitation) => ({
        id: invitation.id,
        createdAt: invitation.createdAt.toISOString(),
        organization: invitation.organization,
        inviterUsername: invitation.inviter.username,
      }))}
    />
  );
}
