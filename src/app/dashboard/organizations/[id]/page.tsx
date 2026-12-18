import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getOrganizationAccess } from "@/lib/access";
import { requireUser } from "@/lib/auth";
import { getOrganizationOverview } from "@/lib/queries";
import { OrganizationDashboard } from "./organization-dashboard";

type Props = { params: Promise<{ id: string }> };

function OrganizationSkeleton() {
  return (
    <div className="mx-auto w-full max-w-6xl animate-pulse px-4 py-8 sm:px-6 sm:py-10" aria-hidden>
      <div className="h-4 w-32 rounded bg-white/[0.06]" />
      <div className="surface mt-4 h-36" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="surface h-40 p-4" />
        ))}
      </div>
    </div>
  );
}

async function OrganizationContent({ params }: Props) {
  const { id } = await params;
  const user = await requireUser(`/dashboard/organizations/${id}`);
  const access = await getOrganizationAccess(user.id, id);
  if (!access) notFound();

  const overview = await getOrganizationOverview(id);
  if (!overview) notFound();

  const { organization, projects } = overview;

  return (
    <OrganizationDashboard
      organization={{
        id: organization.id,
        name: organization.name,
        createdAt: organization.createdAt.toISOString(),
        ownerUsername: organization.owner.username,
        memberCount: organization._count.memberships,
      }}
      role={access.role}
      currentUserId={user.id}
      projects={projects.map((project) => ({
        id: project.id,
        name: project.name,
        githubUrl: project.githubUrl,
        color: project.color,
        createdAt: project.createdAt.toISOString(),
        createdByUsername: project.createdByUsername,
        issueCount: project.issueCount,
        openCount: project.openCount,
        priorityCounts: project.priorityCounts,
      }))}
    />
  );
}

export default function OrganizationPage({ params }: Props) {
  return (
    <Suspense fallback={<OrganizationSkeleton />}>
      <OrganizationContent params={params} />
    </Suspense>
  );
}
