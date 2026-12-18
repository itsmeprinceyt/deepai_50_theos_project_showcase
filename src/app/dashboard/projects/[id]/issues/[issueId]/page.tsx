import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getOrganizationAccess } from "@/lib/access";
import { requireUser } from "@/lib/auth";
import { getIssueDetail } from "@/lib/queries";
import { IssueDetailView } from "./issue-detail-view";

type Props = { params: Promise<{ id: string; issueId: string }> };

function IssueSkeleton() {
  return (
    <div className="mx-auto w-full max-w-3xl animate-pulse px-4 py-8 sm:px-6 sm:py-10" aria-hidden>
      <div className="h-4 w-44 rounded bg-white/[0.06]" />
      <div className="surface mt-4 h-32" />
      <div className="surface mt-4 h-64" />
    </div>
  );
}

async function IssueContent({ params }: Props) {
  const { id, issueId } = await params;
  const user = await requireUser(`/dashboard/projects/${id}/issues/${issueId}`);
  const issue = await getIssueDetail(issueId);
  if (!issue || issue.project.id !== id) notFound();

  const access = await getOrganizationAccess(user.id, issue.project.organizationId);
  if (!access) notFound();

  return (
    <IssueDetailView
      issue={{
        id: issue.id,
        title: issue.title,
        description: issue.description,
        priority: issue.priority,
        status: issue.status,
        createdAt: issue.createdAt.toISOString(),
        updatedAt: issue.updatedAt.toISOString(),
        createdByUsername: issue.createdBy.username,
      }}
      project={{
        id: issue.project.id,
        name: issue.project.name,
        color: issue.project.color,
      }}
      organization={{
        id: issue.project.organization.id,
        name: issue.project.organization.name,
      }}
      role={access.role}
    />
  );
}

export default function IssuePage({ params }: Props) {
  return (
    <Suspense fallback={<IssueSkeleton />}>
      <IssueContent params={params} />
    </Suspense>
  );
}
