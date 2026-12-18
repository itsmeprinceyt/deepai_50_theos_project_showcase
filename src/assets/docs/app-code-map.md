# App Code Map

Use this map to find where each behaviour lives and where to make a change. **Do not duplicate**
logic in pages/components: reuse the modules below. If a helper is missing, add it to the
appropriate `src/lib` module and import it everywhere.

## "Where do I change…?"

| I want to change… | Edit this |
| --- | --- |
| Colours, priority labels/order, status labels, roles, field length limits | `src/lib/constants.ts` |
| Validation rules and error messages for any field | `src/lib/validation.ts` |
| Who can do what (Owner/Admin/Manager rules) | `src/lib/access.ts` |
| What data a page reads | `src/lib/queries.ts` |
| What a write does (DB changes, cascade behaviour, revalidation) | `src/services/<domain>.ts` |
| HTTP endpoint URL/method/status codes | `src/app/api/**/route.ts` (thin wrappers) |
| Auth provider, session duration, login lookup | `src/auth.ts` |
| Server-side "who is logged in" | `src/lib/auth.ts` |
| Optimistic route redirects | `src/proxy.ts` |
| Axios instance, API error extraction | `src/lib/api-client.ts` |
| Route-handler auth/JSON response helpers | `src/lib/api-server.ts` |
| Theme tokens and shared CSS classes | `src/app/globals.css` |
| Navbar / footer | `src/components/navbar.tsx`, `src/components/footer.tsx` |
| Modal, alert, badges, empty state, markdown renderer | `src/components/ui/modal.tsx`, `src/components/ui/alert.tsx`, `src/components/badges.tsx`, `src/components/empty-state.tsx`, `src/components/markdown.tsx` |
| Project create/edit modal (shared by org + project dashboards) | `src/components/project-form-modal.tsx` |
| Issue title/description/preview/priority fields (shared by new + edit issue) | `src/components/issue-fields.tsx` |
| Invite icon + popup (used on dashboard, org, team pages) | `src/components/organization/invite-button.tsx` |
| Page UI for a route | co-located `*-view.tsx`, `*-dashboard.tsx`, `*-form.tsx` next to `page.tsx` |
| Date formatting | `src/lib/format.ts` |
| `next` redirect sanitizing | `src/lib/redirect.ts` |
| Database schema/models/cascades | `prisma/schema.prisma` (then see `database-guide.md`) |
| Dev server clean script | `scripts/dev-clean.mjs` |

## Core modules in `src/lib`

| File | Responsibility | Server-only? |
| --- | --- | :---: |
| `constants.ts` | `PROJECT_COLORS` (+ `resolveProjectColor`), `PRIORITIES` (+ `priorityMeta`), `ISSUE_STATUSES` (+ `statusMeta`), `ROLES` (+ `roleLabel`), `LIMITS`. Pure data, safe on client and server. | no |
| `validation.ts` | `validateUsername`, `validatePassword`, `validateOrgName`, `validateProjectName`, `validateGithubUrl`, `validateProjectColor`, `validateIssueTitle`, `validateIssueDescription`, `validatePriority`, `validateStatus`, `validateRole`. Returns `{ ok, value }` or `{ ok: false, error }`. | no (imports constants only) |
| `access.ts` | `canManageOrganization`, `canEditIssues`, `canChangeIssuePriority`, `getOrganizationAccess`, `requireOrganizationAccess`, `requireOrganizationManager`, `requireProjectAccess`, `requireIssueAccess`. All membership/role checks go through here. | yes |
| `queries.ts` | Server Component read queries: `getMyOrganizations`, `getOtherOrganizations`, `getOrganizationOverview`, `getOrganizationTeam`, `getIncomingInvitations`, `getProjectOverview`, `getIssueDetail`, `getPendingInvitationCount`, `getProfileData`. | yes |
| `auth.ts` | `getCurrentUser` (React `cache` + `await io()`), `requireUser(nextPath?)`, `getSignedInUserId()`. Re-exports `sanitizeNextPath`. Never trust a client-supplied user id. | yes |
| `prisma.ts` | Cached `PrismaClient` singleton using the SQLite adapter. | yes |
| `db-adapter.ts` | `AppSqliteAdapterFactory` driver adapter on top of `better-sqlite3@13`. | yes |
| `api-client.ts` | `api` axios instance (`baseURL: "/api"`), `ApiResponse<T>`, `getApiErrorMessage`. Used in every Client Component that writes data. | browser |
| `api-server.ts` | `getApiUser`, `readJson`, `apiResult`, `apiError`. Used in every route handler. | yes |
| `result.ts` | `ActionResult<T>`, `actionOk(data?, message?)`, `actionError(error)`. Shared return type of all services. | no |
| `format.ts` | `formatDate`, `formatDateTime` (UTC, deterministic to avoid hydration mismatches). | no |
| `redirect.ts` | `sanitizeNextPath` — only allows same-origin absolute paths. | no |
| `session-token.ts` | `hasSessionToken` checking Auth.js cookie names (`authjs.session-token`, `__Secure-authjs.session-token`). | no |

## Services (`src/services`, server-only, called only by API routes)

| Service function | Rules enforced | Revalidates |
| --- | --- | --- |
| `auth.ts`: `registerUser` | username format + case-insensitive uniqueness, password ≥ 8, confirm match, bcrypt hash | — |
| `organizations.ts`: `createOrganization` | signed in; creator becomes `OWNER` membership | `/dashboard` |
| `organizations.ts`: `updateOrganization` | Owner/Admin | dashboard, org, team |
| `organizations.ts`: `deleteOrganization` | Owner/Admin; cascade deletes memberships/invitations/projects/issues | `/dashboard` |
| `organizations.ts`: `updateMemberRole` | Owner/Admin; target exists; cannot change Owner; role must be Manager/Admin | dashboard, org, team |
| `organizations.ts`: `removeMember` | Owner/Admin; target exists; cannot remove Owner | dashboard, org, team |
| `organizations.ts`: `inviteToOrganization` | Owner/Admin; user must exist; cannot invite self; not already a member; no pending invite | org, team, dashboard |
| `organizations.ts`: `revokeInvitation` | Owner/Admin of invitation's org | org, team, dashboard |
| `organizations.ts`: `acceptInvitation` | invitee only, status must be PENDING; upsert membership as `MANAGER`; decline other pending invites for same org; transaction | org, team, dashboard |
| `organizations.ts`: `declineInvitation` | invitee only, status must be PENDING | `/dashboard` |
| `organizations.ts`: `leaveOrganization` | any member except Owner | `/dashboard` |
| `projects.ts`: `createProject` | Owner/Admin; validates name, GitHub URL (`github.com/owner/repo`), colour | dashboard, org |
| `projects.ts`: `updateProject` | Owner/Admin; validates fields | dashboard, org, project |
| `projects.ts`: `deleteProject` | Owner/Admin; issues cascade | dashboard, org |
| `issues.ts`: `createIssue` | Owner/Admin; validates title/description/priority | project, org, dashboard |
| `issues.ts`: `updateIssue` | Owner/Admin; validates fields | project, issue, org, dashboard |
| `issues.ts`: `updateIssueStatus` | **any member**; validates status | project, issue, org, dashboard |
| `issues.ts`: `deleteIssue` | Owner/Admin | project, org, dashboard |

## API routes (`src/app/api`)

Every handler follows the same pattern (see any file for the template):

```ts
const user = await getApiUser();           // 401 if no session
if (!user) return apiError("You need to sign in.", 401);
const body = await readJson(request);      // safe JSON parse
const result = await someService(user.id, id, body);
return apiResult(result);                  // maps ActionResult to 200/201 or error status
```

| Route file | Methods |
| --- | --- |
| `api/auth/[...nextauth]/route.ts` | Auth.js `GET`/`POST` |
| `api/auth/register/route.ts` | `POST` |
| `api/auth/login/route.ts` | `POST` |
| `api/auth/logout/route.ts` | `POST` |
| `api/organizations/route.ts` | `POST` |
| `api/organizations/[id]/route.ts` | `PATCH`, `DELETE` |
| `api/organizations/[id]/invitations/route.ts` | `POST` |
| `api/organizations/[id]/leave/route.ts` | `POST` |
| `api/organizations/[id]/members/[userId]/route.ts` | `PATCH`, `DELETE` |
| `api/organizations/[id]/projects/route.ts` | `POST` |
| `api/projects/[id]/route.ts` | `PATCH`, `DELETE` |
| `api/projects/[id]/issues/route.ts` | `POST` |
| `api/issues/[id]/route.ts` | `PATCH`, `DELETE` |
| `api/issues/[id]/status/route.ts` | `PATCH` |
| `api/invitations/[id]/route.ts` | `DELETE` (revoke) |
| `api/invitations/[id]/accept/route.ts` | `POST` |
| `api/invitations/[id]/decline/route.ts` | `POST` |

Route handlers contain **no business logic** — they only authenticate, parse and delegate to a
service.

## Pages → components map

| URL | Server page | Client component | Data source |
| --- | --- | --- | --- |
| `/` | `app/page.tsx` | static server component | — |
| `/login` | `app/login/page.tsx` | `app/login/login-form.tsx` | `getSignedInUserId()` |
| `/register` | `app/register/page.tsx` | `app/register/register-form.tsx` | `getSignedInUserId()` |
| `/dashboard` | `app/dashboard/page.tsx` + `dashboard-content.tsx` | `app/dashboard/dashboard-view.tsx` | `getMyOrganizations`, `getOtherOrganizations`, `getIncomingInvitations` |
| `/dashboard/organizations/[id]` | `.../[id]/page.tsx` | `.../[id]/organization-dashboard.tsx` | `requireOrganizationAccess`, `getOrganizationOverview` |
| `/dashboard/organizations/[id]/team` | `.../team/page.tsx` | `.../team/team-view.tsx` | `requireOrganizationAccess`, `getOrganizationTeam` |
| `/dashboard/projects/[id]` | `.../projects/[id]/page.tsx` | `.../projects/[id]/project-dashboard.tsx` | `requireProjectAccess`, `getProjectOverview` |
| `/dashboard/projects/[id]/issues/new` | `.../issues/new/page.tsx` | `.../issues/new/new-issue-form.tsx` | `requireProjectAccess` |
| `/dashboard/projects/[id]/issues/[issueId]` | `.../issues/[issueId]/page.tsx` | `.../issues/[issueId]/issue-detail-view.tsx` | `requireIssueAccess`, `getIssueDetail` |
| `/profile` | `app/profile/page.tsx` | `app/profile/profile-view.tsx` | `requireUser`, `getProfileData` |

Shared client components: `navbar`, `footer`, `ui/modal`, `ui/alert`, `badges`, `empty-state`,
`markdown`, `project-form-modal`, `issue-fields`, `organization/invite-button`.

## Rules to avoid duplicated functions

1. **Never write role checks in components or services directly.** Call
   `requireOrganizationAccess` / `requireOrganizationManager` / `requireProjectAccess` /
   `requireIssueAccess` (or `canManageOrganization` for UI visibility) from `src/lib/access.ts`.
   The UI hiding a button is a convenience only — the service check is the real guard.
2. **Never inline field validation.** Reuse `src/lib/validation.ts` so client-visible error text
   and server checks stay identical. Length limits live in `LIMITS` (`src/lib/constants.ts`).
3. **Never hard-code priority/status/role/colour lists.** Import `PRIORITIES`,
   `ISSUE_STATUSES`, `ROLES`, `PROJECT_COLORS`, `priorityMeta`, `statusMeta`, `roleLabel`,
   `resolveProjectColor` from `src/lib/constants.ts`.
4. **Never add Prisma reads directly in page components.** Add a named query to
   `src/lib/queries.ts` (the team page header is the only direct read; prefer
   `getOrganizationOverview`). Write logic belongs in `src/services/*.ts`.
5. **Never call `fetch("/api/...")` or raw `axios` in components.** Use the shared `api`
   instance and `getApiErrorMessage` from `src/lib/api-client.ts`.
6. **Never add a new API route with business logic.** Create a service function returning
   `ActionResult<T>` and make the route a thin `getApiUser` → `readJson` → service → `apiResult`
   wrapper.
7. **Never trust a `userId` from the request body/query.** Always resolve it server-side with
   `getApiUser()` (API routes) or `requireUser()` (pages).
8. **Never duplicate reusable UI.** Use/extend the shared components (e.g. issue fields are
   shared by create and edit; the project form is shared by organization and project pages;
   invite modal is shared by dashboard, organization and team pages).
9. **Revalidate every affected surface after a write** in the service (`revalidatePath`), then
   call `router.refresh()` in the client after the axios call succeeds.
10. **Dates** must go through `formatDate`/`formatDateTime` (`src/lib/format.ts`) to keep server
    and client output identical.

## Authorization matrix (source of truth: `src/lib/access.ts` + services)

| Action | Owner | Admin | Manager | Non-member |
| --- | :-: | :-: | :-: | :-: |
| View organization, projects, issues | ✅ | ✅ | ✅ | ❌ |
| View team manager | ✅ | ✅ | ❌ (restricted view) | ❌ |
| Change issue status | ✅ | ✅ | ✅ | ❌ |
| Create/edit/delete issue | ✅ | ✅ | ❌ | ❌ |
| Create/edit/delete project | ✅ | ✅ | ❌ | ❌ |
| Rename/delete organization | ✅ | ✅ | ❌ | ❌ |
| Invite / revoke invitation | ✅ | ✅ | ❌ | ❌ |
| Change member role / remove member | ✅ | ✅ | ❌ | ❌ |
| Change/remove the Owner | ❌ | ❌ | ❌ | ❌ |
| Leave organization | ❌ | ✅ | ✅ | ❌ |

Invitations: only the invitee can accept/decline their own pending invitation; accepting adds
them as `MANAGER` and moves the organization to "Other Organizations".

## Adding a new feature (checklist)

1. Schema change? Edit `prisma/schema.prisma`, run `npm run db:migrate -- --name ...`.
2. New field/enum? Update `src/lib/constants.ts` and `src/lib/validation.ts` first.
3. New read? Add a function to `src/lib/queries.ts`.
4. New write? Add a service function in the matching `src/services/*.ts`, using
   `require*Access` from `access.ts` and validators from `validation.ts`, and `revalidatePath`.
5. Expose it via a thin route handler in `src/app/api/.../route.ts`.
6. Call it from the Client Component with `api.<method>(...)`, catch with
   `getApiErrorMessage`, then `router.refresh()`.
7. Build UI from the shared components/classes (`surface`, `btn-*`, `input`, `Modal`, `Alert`).
8. Run `npx tsc --noEmit`, `npm run lint`, `npm run build`.
