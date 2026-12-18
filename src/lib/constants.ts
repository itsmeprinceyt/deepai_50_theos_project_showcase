// Shared, presentation-agnostic constants.
// Keep this file free of server-only imports so both client and server code can use it.

export const PROJECT_COLORS = [
  { id: "gold", label: "Gold", hex: "#D4AF37" },
  { id: "amber", label: "Amber", hex: "#E0A526" },
  { id: "copper", label: "Copper", hex: "#B87333" },
  { id: "crimson", label: "Crimson", hex: "#C0392B" },
  { id: "rose", label: "Rose", hex: "#D96C8A" },
  { id: "violet", label: "Violet", hex: "#8B5CF6" },
  { id: "indigo", label: "Indigo", hex: "#4F6BED" },
  { id: "sky", label: "Sky", hex: "#3B9AE1" },
  { id: "teal", label: "Teal", hex: "#14B8A6" },
  { id: "emerald", label: "Emerald", hex: "#2E9E6B" },
  { id: "lime", label: "Lime", hex: "#84CC16" },
  { id: "slate", label: "Slate", hex: "#7C8A9E" },
] as const;

export type ProjectColorId = (typeof PROJECT_COLORS)[number]["id"];
export const DEFAULT_PROJECT_COLOR: ProjectColorId = "gold";

export function resolveProjectColor(color: string): string {
  return PROJECT_COLORS.find((c) => c.id === color)?.hex ?? PROJECT_COLORS[0].hex;
}

export const PRIORITIES = [
  { id: "NOT_IMPORTANT", label: "Not Important", weight: 0, tone: "text-zinc-400 border-zinc-700 bg-zinc-800/40" },
  { id: "LOW", label: "Low Priority", weight: 1, tone: "text-sky-300 border-sky-900 bg-sky-950/40" },
  { id: "MEDIUM", label: "Medium Priority", weight: 2, tone: "text-amber-200 border-amber-800 bg-amber-950/40" },
  { id: "HIGH", label: "High Priority", weight: 3, tone: "text-orange-300 border-orange-800 bg-orange-950/40" },
  { id: "URGENT", label: "Urgent Priority", weight: 4, tone: "text-red-300 border-red-800 bg-red-950/40" },
] as const;

export type PriorityId = (typeof PRIORITIES)[number]["id"];

export function priorityMeta(id: string) {
  return PRIORITIES.find((p) => p.id === id) ?? PRIORITIES[2];
}

export const ISSUE_STATUSES = [
  { id: "OPEN", label: "New", tone: "text-gold-300 border-gold-700/60 bg-gold-500/10" },
  { id: "IN_PROGRESS", label: "In Progress", tone: "text-sky-300 border-sky-800 bg-sky-950/40" },
  { id: "RESOLVED", label: "Resolved", tone: "text-emerald-300 border-emerald-800 bg-emerald-950/40" },
  { id: "CLOSED", label: "Closed", tone: "text-zinc-400 border-zinc-700 bg-zinc-800/40" },
] as const;

export type IssueStatusId = (typeof ISSUE_STATUSES)[number]["id"];

export function statusMeta(id: string) {
  return ISSUE_STATUSES.find((s) => s.id === id) ?? ISSUE_STATUSES[0];
}

export const ROLES = [
  { id: "OWNER", label: "Owner" },
  { id: "ADMIN", label: "Admin" },
  { id: "MANAGER", label: "Manager" },
] as const;

export type RoleId = (typeof ROLES)[number]["id"];

export function roleLabel(id: string): string {
  return ROLES.find((r) => r.id === id)?.label ?? id;
}

export const LIMITS = {
  usernameMin: 3,
  usernameMax: 24,
  passwordMin: 8,
  orgNameMax: 60,
  projectNameMax: 80,
  issueTitleMax: 160,
  issueDescriptionMax: 20000,
} as const;
