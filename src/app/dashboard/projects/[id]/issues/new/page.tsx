import { Suspense } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Shield } from "lucide-react";
import { getOrganizationAccess } from "@/lib/access";
import { requireUser } from "@/lib/auth";
import { getProjectOverview } from "@/lib/queries";
import { NewIssueForm } from "./new-issue-form";

type Props = { params: Promise<{ id: string }> };

function FormSkeleton() {
  return (
    <div className="mx-auto w-full max-w-3xl animate-pulse px-4 py-8 sm:px-6 sm:py-10" aria-hidden>
      <div className="h-4 w-40 rounded bg-white/[0.06]" />
      <div className="surface mt-4 h-[32rem]" />
    </div>
  );
}

async function NewIssueContent({ params }: Props) {
  const { id } = await params;
  const user = await requireUser(`/dashboard/projects/${id}/issues/new`);
  const project = await getProjectOverview(id);
  if (!project) notFound();

  const access = await getOrganizationAccess(user.id, project.organizationId);
  if (!access) notFound();

  const backLink = (
    <Link
      href={`/dashboard/projects/${id}`}
      className="inline-flex items-center gap-1.5 text-sm text-zinc-400 transition-colors hover:text-gold-300"
    >
      <ArrowLeft className="h-4 w-4" />
      {project.name}
    </Link>
  );

  if (access.role === "MANAGER") {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
        {backLink}
        <div className="surface mt-4 p-6 text-center">
          <Shield className="mx-auto h-8 w-8 text-gold-400" />
          <h1 className="mt-3 text-lg font-semibold text-zinc-50">Managers can&apos;t create issues</h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
            You can read issues and change their status. Ask an Owner or Admin to create new issues.
          </p>
          <Link href={`/dashboard/projects/${id}`} className="btn-outline mt-5">
            Back to project
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
      {backLink}
      <header className="mt-4">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-gold-400">New issue</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-50">{project.name}</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Add a title, markdown description and priority.
        </p>
      </header>
      <div className="surface mt-5 p-5 sm:p-6">
        <NewIssueForm projectId={project.id} projectName={project.name} />
      </div>
    </div>
  );
}

export default function NewIssuePage({ params }: Props) {
  return (
    <Suspense fallback={<FormSkeleton />}>
      <NewIssueContent params={params} />
    </Suspense>
  );
}
