"use client";

import { useState } from "react";
import { Eye, PenLine } from "lucide-react";
import { Markdown } from "@/components/markdown";
import { PRIORITIES } from "@/lib/constants";

export type IssueDraft = {
  title: string;
  description: string;
  priority: string;
};

/** Shared title / markdown description (write + preview) / priority fields. */
export function IssueFields({
  draft,
  onChange,
  idPrefix,
  disabled = false,
}: {
  draft: IssueDraft;
  onChange: (next: IssueDraft) => void;
  idPrefix: string;
  disabled?: boolean;
}) {
  const [tab, setTab] = useState<"write" | "preview">("write");

  return (
    <div className="space-y-4">
      <div>
        <label htmlFor={`${idPrefix}-title`} className="label">
          Title
        </label>
        <input
          id={`${idPrefix}-title`}
          value={draft.title}
          onChange={(event) => onChange({ ...draft, title: event.target.value })}
          required
          autoFocus
          disabled={disabled}
          maxLength={160}
          className="input"
          placeholder="Short summary of the issue"
        />
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label htmlFor={`${idPrefix}-description`} className="label mb-0">
            Description
          </label>
          <div className="flex items-center gap-1 rounded-lg border border-white/10 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setTab("write")}
              aria-pressed={tab === "write"}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 transition-colors ${
                tab === "write"
                  ? "bg-gold-500/15 text-gold-200"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <PenLine className="h-3 w-3" />
              Write
            </button>
            <button
              type="button"
              onClick={() => setTab("preview")}
              aria-pressed={tab === "preview"}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 transition-colors ${
                tab === "preview"
                  ? "bg-gold-500/15 text-gold-200"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <Eye className="h-3 w-3" />
              Preview
            </button>
          </div>
        </div>

        {tab === "write" ? (
          <textarea
            id={`${idPrefix}-description`}
            value={draft.description}
            onChange={(event) => onChange({ ...draft, description: event.target.value })}
            required
            disabled={disabled}
            rows={9}
            maxLength={20000}
            className="input resize-y font-mono text-[13px] leading-relaxed"
            placeholder={"Describe the issue...\n\nSupports basic markdown: **bold**, *italic*, `code`, lists, links and > quotes."}
          />
        ) : (
          <div className="min-h-[13.5rem] rounded-lg border border-white/10 bg-ink-850 p-3">
            {draft.description.trim() ? (
              <Markdown>{draft.description}</Markdown>
            ) : (
              <p className="text-sm text-zinc-500">Nothing to preview yet.</p>
            )}
          </div>
        )}
        <p className="mt-1 text-xs text-zinc-500">
          Markdown supported: **bold**, *italic*, `code`, lists, links, headings and quotes.
        </p>
      </div>

      <div>
        <label htmlFor={`${idPrefix}-priority`} className="label">
          Priority
        </label>
        <select
          id={`${idPrefix}-priority`}
          value={draft.priority}
          onChange={(event) => onChange({ ...draft, priority: event.target.value })}
          disabled={disabled}
          className="input"
        >
          {PRIORITIES.map((priority) => (
            <option key={priority.id} value={priority.id}>
              {priority.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
