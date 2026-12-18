"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Check, FolderPlus, Save } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Alert } from "@/components/ui/alert";
import { api, getApiErrorMessage } from "@/lib/api-client";
import {
  DEFAULT_PROJECT_COLOR,
  PROJECT_COLORS,
  resolveProjectColor,
  type ProjectColorId,
} from "@/lib/constants";

export type ProjectFormValues = {
  id: string;
  name: string;
  githubUrl: string;
  color: string;
};

type Props = {
  open: boolean;
  onClose: () => void;
  mode: "create" | "edit";
  organizationId: string;
  project?: ProjectFormValues;
};

function initialColor(color?: string): ProjectColorId {
  return PROJECT_COLORS.find((option) => option.id === color)?.id ?? DEFAULT_PROJECT_COLOR;
}

/**
 * Create / edit project dialog (name + GitHub repo link + predefined color).
 * The modal body is remounted every time it opens, so form state always starts
 * from the `project` prop instead of syncing with an effect.
 */
export function ProjectFormModal(props: Props) {
  return (
    <Modal
      open={props.open}
      onClose={props.onClose}
      title={props.mode === "create" ? "New project" : "Edit project"}
      description={
        props.mode === "create"
          ? "Add a project to this organization."
          : "Update the project details."
      }
    >
      <ProjectFormBody {...props} />
    </Modal>
  );
}

function ProjectFormBody({ onClose, mode, organizationId, project }: Props) {
  const router = useRouter();
  const [name, setName] = useState(project?.name ?? "");
  const [githubUrl, setGithubUrl] = useState(project?.githubUrl ?? "");
  const [color, setColor] = useState<ProjectColorId>(initialColor(project?.color));
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === "create") {
        await api.post(`/organizations/${organizationId}/projects`, { name, githubUrl, color });
      } else if (project) {
        await api.patch(`/projects/${project.id}`, { name, githubUrl, color });
      }
      onClose();
      router.refresh();
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not save the project."));
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {error ? <Alert>{error}</Alert> : null}
      <div>
        <label htmlFor="project-name" className="label">
          Project name
        </label>
        <input
          id="project-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
          autoFocus
          maxLength={80}
          className="input"
          placeholder="e.g. Marketing Website"
        />
      </div>
      <div>
        <label htmlFor="project-github" className="label">
          GitHub repository link
        </label>
        <input
          id="project-github"
          type="url"
          value={githubUrl}
          onChange={(event) => setGithubUrl(event.target.value)}
          required
          className="input"
          placeholder="https://github.com/username/repository"
        />
      </div>
      <div>
        <span className="label">Color</span>
        <div className="grid grid-cols-6 gap-2" role="radiogroup" aria-label="Project color">
          {PROJECT_COLORS.map((option) => {
            const selected = color === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={selected}
                aria-label={option.label}
                title={option.label}
                onClick={() => setColor(option.id)}
                className={`flex h-9 items-center justify-center rounded-lg border transition-transform hover:scale-105 ${
                  selected ? "border-gold-300 ring-2 ring-gold-400/40" : "border-white/10"
                }`}
                style={{ backgroundColor: option.hex }}
              >
                {selected ? <Check className="h-4 w-4 text-black/80" /> : null}
              </button>
            );
          })}
        </div>
        <p className="mt-2 flex items-center gap-2 text-xs text-zinc-500">
          <span
            className="inline-block h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: resolveProjectColor(color) }}
          />
          Selected: {PROJECT_COLORS.find((c) => c.id === color)?.label}
        </p>
      </div>
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onClose} className="btn-ghost">
          Cancel
        </button>
        <button type="submit" disabled={loading} className="btn-primary">
          {mode === "create" ? (
            <FolderPlus className="h-4 w-4" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          {loading ? "Saving…" : mode === "create" ? "Create project" : "Save changes"}
        </button>
      </div>
    </form>
  );
}
