"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { MailPlus, Send } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Alert } from "@/components/ui/alert";
import { api, getApiErrorMessage } from "@/lib/api-client";

/** Invite icon + popup: asks for a friend's username and sends an invite request. */
export function InviteButton({
  organizationId,
  organizationName,
  compact = false,
}: {
  organizationId: string;
  organizationName: string;
  compact?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [username, setUsername] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function close() {
    setOpen(false);
    setError(null);
    setSuccess(null);
    setUsername("");
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);
    try {
      const response = await api.post<{ message?: string }>(
        `/organizations/${organizationId}/invitations`,
        { username },
      );
      setSuccess(response.data.message ?? "Invitation sent.");
      setUsername("");
      router.refresh();
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not send the invitation."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Invite someone to ${organizationName}`}
        title="Invite a friend"
        className={
          compact
            ? "inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-gold-500/10 hover:text-gold-300"
            : "btn-outline h-9 px-3 py-1.5 text-xs"
        }
      >
        <MailPlus className="h-4 w-4" />
        {compact ? null : <span>Invite</span>}
      </button>

      <Modal
        open={open}
        onClose={close}
        title="Invite a friend"
        description={`Send an invitation to join ${organizationName}. They'll receive it on their dashboard.`}
      >
        <form onSubmit={onSubmit} className="space-y-4">
          {error ? <Alert>{error}</Alert> : null}
          {success ? <Alert tone="success">{success}</Alert> : null}
          <div>
            <label htmlFor={`invite-username-${organizationId}`} className="label">
              Friend&apos;s username
            </label>
            <input
              id={`invite-username-${organizationId}`}
              name="username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              required
              autoFocus
              autoComplete="off"
              className="input"
              placeholder="username"
            />
            <p className="mt-1 text-xs text-zinc-500">
              They must already have an account. Invited members join as Manager by default.
            </p>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={close} className="btn-ghost">
              Close
            </button>
            <button type="submit" disabled={loading || !username.trim()} className="btn-primary">
              <Send className="h-4 w-4" />
              {loading ? "Sending…" : "Send invite"}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
