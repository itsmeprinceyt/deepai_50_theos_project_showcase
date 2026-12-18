import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getOrganizationAccess } from "@/lib/access";
import { requireUser } from "@/lib/auth";
import { getProjectOverview } from "@/lib/queries";
import { ProjectDashboard } from "./project-dashboard";

type Props = { params: Promise<{ id: string }> };

function ProjectSkeleton() {
  return (
    <div className="mx-auto w-full max-w-5xl animate-pulse px-4 py-8 sm:px-6 sm:py-10" aria-hidden>
      <div className="h-4 w-40 rounded bg-white/[0.06]" />
      <div className="surface mt-4 h-32" />
      <div className="surface mt-6 h-14" />
      <div className="mt-4 space-y-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="surface h-28" />
        ))}
      </div>
    </div>
  );
}

async function ProjectContent({ params }: Props) {
  const { id } = await params;
  const user = await requireUser(`/dashboard/projects/${id}`);
  const project = await getProjectOverview(id);
  if (!project) notFound();

  const access = await getOrganizationAccess(user.id, project.organizationId);
  if (!access) notFound();

  return (
    <ProjectDashboard
      organization={{ id: project.organizationId, name: project.organization.name }}
      project={{
        id: project.id,
        name: project.name,
        githubUrl: project.githubUrl,
        color: project.color,
        createdAt: project.createdAt.toISOString(),
        createdByUsername: project.createdBy.username,
      }}
      role={access.role}
      issues={project.issues.map((issue) => ({
        id: issue.id,
        title: issue.title,
        description: issue.description,
        priority: issue.priority,
        status: issue.status,
        createdAt: issue.createdAt.toISOString(),
        updatedAt: issue.updatedAt.toISOString(),
        createdByUsername: issue.createdBy.username,
      }))}
    />
  );
}

export default function ProjectPage({ params }: Props) {
  return (
    <Suspense fallback={<ProjectSkeleton />}>
      <ProjectContent params={params} />
    </Suspense>
  );
}
