import { Flag, Shield, UserCog, Users } from "lucide-react";
import { priorityMeta, statusMeta, roleLabel } from "@/lib/constants";

export function PriorityBadge({ priority }: { priority: string }) {
  const meta = priorityMeta(priority);
  return (
    <span className={`chip ${meta.tone}`}>
      <Flag className="h-3 w-3" />
      {meta.label}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const meta = statusMeta(status);
  return <span className={`chip ${meta.tone}`}>{meta.label}</span>;
}

export function RoleBadge({ role }: { role: string }) {
  const icon =
    role === "OWNER" ? (
      <Shield className="h-3 w-3" />
    ) : role === "ADMIN" ? (
      <UserCog className="h-3 w-3" />
    ) : (
      <Users className="h-3 w-3" />
    );
  const tone =
    role === "OWNER"
      ? "border-gold-600/60 bg-gold-500/10 text-gold-300"
      : role === "ADMIN"
        ? "border-violet-800 bg-violet-950/40 text-violet-300"
        : "border-white/10 bg-white/[0.04] text-zinc-300";
  return (
    <span className={`chip ${tone}`}>
      {icon}
      {roleLabel(role)}
    </span>
  );
}
