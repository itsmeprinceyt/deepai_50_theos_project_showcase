"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { IssueFields, type IssueDraft } from "@/components/issue-fields";
import { api, getApiErrorMessage, type ApiResponse } from "@/lib/api-client";

export function NewIssueForm({
  projectId,
  projectName,
}: {
  projectId: string;
  projectName: string;
}) {
  const router = useRouter();
  const [draft, setDraft] = useState<IssueDraft>({
    title: "",
    description: "",
    priority: "MEDIUM",
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!draft.title.trim()) {
      setError("Title is required.");
      return;
    }
    if (!draft.description.trim()) {
      setError("Description is required.");
      return;
    }
    setLoading(true);
    try {
      const response = await api.post<ApiResponse<{ id: string }>>(
        `/projects/${projectId}/issues`,
        draft,
      );
      const newId = response.data.data?.id;
      router.refresh();
      if (newId) {
        router.push(`/dashboard/projects/${projectId}/issues/${newId}`);
      } else {
        router.push(`/dashboard/projects/${projectId}`);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not create the issue."));
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      {error ? <Alert>{error}</Alert> : null}
      <IssueFields draft={draft} onChange={setDraft} idPrefix="new-issue" disabled={loading} />
      <div className="flex flex-wrap justify-end gap-2 border-t border-white/[0.06] pt-4">
        <Link href={`/dashboard/projects/${projectId}`} className="btn-ghost">
          Cancel
        </Link>
        <button type="submit" disabled={loading} className="btn-primary">
          <Plus className="h-4 w-4" />
          {loading ? "Creating…" : `Create issue in ${projectName}`}
        </button>
      </div>
    </form>
  );
}
