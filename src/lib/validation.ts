// Small hand-written validators shared by services / API routes (server-side checks are the source of truth).
// Every validator returns a trimmed/normalized value or an error string.

import { LIMITS, PROJECT_COLORS, PRIORITIES, ISSUE_STATUSES, ROLES } from "./constants";

export type FieldResult<T> = { ok: true; value: T } | { ok: false; error: string };

const USERNAME_RE = /^[a-zA-Z0-9_]+$/;

export function isValidUsername(value: string): boolean {
  return (
    value.length >= LIMITS.usernameMin &&
    value.length <= LIMITS.usernameMax &&
    USERNAME_RE.test(value)
  );
}

export function validateUsername(raw: string): FieldResult<string> {
  const value = raw.trim();
  if (!value) return { ok: false, error: "Username is required." };
  if (!isValidUsername(value)) {
    return {
      ok: false,
      error: `Username must be ${LIMITS.usernameMin}-${LIMITS.usernameMax} characters (letters, numbers, underscore).`,
    };
  }
  return { ok: true, value };
}

export function validatePassword(raw: string): FieldResult<string> {
  if (raw.length < LIMITS.passwordMin) {
    return { ok: false, error: `Password must be at least ${LIMITS.passwordMin} characters.` };
  }
  if (raw.length > 200) return { ok: false, error: "Password is too long." };
  return { ok: true, value: raw };
}

function validateName(raw: string, label: string, max: number): FieldResult<string> {
  const value = raw.trim().replace(/\s+/g, " ");
  if (!value) return { ok: false, error: `${label} is required.` };
  if (value.length > max) return { ok: false, error: `${label} must be at most ${max} characters.` };
  return { ok: true, value };
}

export function validateOrgName(raw: string) {
  return validateName(raw, "Organization name", LIMITS.orgNameMax);
}

export function validateProjectName(raw: string) {
  return validateName(raw, "Project name", LIMITS.projectNameMax);
}

export function validateGithubUrl(raw: string): FieldResult<string> {
  const value = raw.trim();
  if (!value) return { ok: false, error: "GitHub repository link is required." };
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return { ok: false, error: "Enter a valid URL (e.g. https://github.com/user/repo)." };
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    return { ok: false, error: "Repository link must start with https://" };
  }
  if (!/(^|\.)github\.com$/i.test(url.hostname)) {
    return { ok: false, error: "Repository link must point to github.com." };
  }
  if (url.pathname.split("/").filter(Boolean).length < 2) {
    return { ok: false, error: "Link must point to a repository, e.g. https://github.com/user/repo." };
  }
  return { ok: true, value: url.toString().replace(/\/+$/, "") };
}

export function validateProjectColor(raw: string): FieldResult<string> {
  if (PROJECT_COLORS.some((c) => c.id === raw)) return { ok: true, value: raw };
  return { ok: false, error: "Choose one of the available project colors." };
}

export function validateIssueTitle(raw: string) {
  return validateName(raw, "Issue title", LIMITS.issueTitleMax);
}

export function validateIssueDescription(raw: string): FieldResult<string> {
  const value = raw.replace(/\r\n/g, "\n").trim();
  if (!value) return { ok: false, error: "Description is required." };
  if (value.length > LIMITS.issueDescriptionMax) {
    return { ok: false, error: "Description is too long." };
  }
  return { ok: true, value };
}

export function validatePriority(raw: string): FieldResult<string> {
  if (PRIORITIES.some((p) => p.id === raw)) return { ok: true, value: raw };
  return { ok: false, error: "Choose a valid priority." };
}

export function validateStatus(raw: string): FieldResult<string> {
  if (ISSUE_STATUSES.some((s) => s.id === raw)) return { ok: true, value: raw };
  return { ok: false, error: "Choose a valid status." };
}

export function validateRole(raw: string): FieldResult<string> {
  if (ROLES.some((r) => r.id === raw && r.id !== "OWNER")) return { ok: true, value: raw };
  return { ok: false, error: "Role must be Manager or Admin." };
}
