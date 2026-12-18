# Project Structure

Theos is a Next.js 16 (App Router) application. Reads happen in Server Components through a
small query module; every write and auth action happens through REST route handlers under
`/api`, called from Client Components with **axios**.

## Top-level layout

```
.
├─ prisma/
│  ├─ schema.prisma            # SQLite data model (source of truth)
│  ├─ migrations/              # Prisma migration history
│  └─ dev.db                   # local SQLite database (git-ignored)
├─ prisma.config.ts            # Prisma CLI config (schema + migration paths + datasource URL)
├─ next.config.ts              # Cache Components, partial prefetching, no trailing slash, no dev indicator
├─ scripts/
│  └─ dev-clean.mjs            # `npm run dev:clean`: kill port 3000, delete .next, start `next dev`
├─ public/
│  └─ icon.svg                 # only public asset (default boilerplate assets removed)
├─ src/
│  ├─ auth.ts                  # Auth.js (NextAuth v5) config: Credentials provider + JWT callbacks
│  ├─ proxy.ts                 # optimistic cookie-based route guard (replaces middleware.ts)
│  ├─ app/
│  │  ├─ layout.tsx            # shell: Navbar + <main> + Footer
│  │  ├─ page.tsx              # one-viewport landing hero
│  │  ├─ globals.css           # Tailwind v4 theme tokens + component classes
│  │  ├─ icon.svg              # favicon (app router)
│  │  ├─ error.tsx             # error boundary
│  │  ├─ not-found.tsx         # 404 page
│  │  ├─ login/                # /login page + login-form client component
│  │  ├─ register/             # /register page + register-form client component
│  │  ├─ dashboard/
│  │  │  ├─ page.tsx           # Suspense wrapper -> dashboard-content.tsx -> dashboard-view.tsx
│  │  │  ├─ organizations/[id]/
│  │  │  │  ├─ page.tsx        # Suspense -> organization-dashboard.tsx
│  │  │  │  └─ team/
│  │  │  │     ├─ page.tsx     # Suspense -> team-view.tsx
│  │  │  │     └─ team-view.tsx
│  │  │  └─ projects/[id]/
│  │  │     ├─ page.tsx        # Suspense -> project-dashboard.tsx
│  │  │     ├─ project-dashboard.tsx
│  │  │     └─ issues/
│  │  │        ├─ new/         # page.tsx + new-issue-form.tsx
│  │  │        └─ [issueId]/   # page.tsx + issue-detail-view.tsx
│  │  ├─ profile/              # /profile page + profile-view.tsx
│  │  └─ api/                  # REST route handlers (see table below)
│  ├─ components/              # reusable UI (navbar, footer, modals, badges, issue fields, ...)
│  ├─ services/                # write logic: auth, organizations, projects, issues
│  ├─ lib/                     # framework-agnostic helpers + server data access
│  │  ├─ access.ts             # role checks (RBAC) — single source of truth
│  │  ├─ api-client.ts         # axios instance (`baseURL: "/api"`) + error helper
│  │  ├─ api-server.ts         # route-handler helpers (auth, JSON body, JSON responses)
│  │  ├─ auth.ts               # getCurrentUser / requireUser / getSignedInUserId (server)
│  │  ├─ constants.ts          # colours, priorities, statuses, roles, limits (client + server)
│  │  ├─ validation.ts         # field validators + normalizers
│  │  ├─ queries.ts            # read-only Prisma queries for Server Components
│  │  ├─ prisma.ts             # cached PrismaClient using the custom SQLite adapter factory
│  │  ├─ db-adapter.ts         # Prisma driver adapter port over top-level better-sqlite3
│  │  ├─ format.ts             # UTC date formatting
│  │  ├─ result.ts             # ActionResult<T> helpers (actionOk / actionError)
│  │  ├─ redirect.ts           # sanitizeNextPath (prevents open redirects)
│  │  └─ session-token.ts      # Auth.js session cookie name detection (used by proxy.ts)
│  ├─ generated/prisma/        # generated Prisma client (do not edit)
│  └─ assets/
│     ├─ TODO/project-execution.md
│     └─ docs/                 # this documentation
├─ .env / .env.example         # DATABASE_URL (+ AUTH_SECRET for production)
└─ package.json
```

## Request flows

### Reading a page (Server Component)
1. `src/proxy.ts` runs first for `/dashboard*`, `/profile`, `/login`, `/register`. It only checks
   whether the Auth.js session cookie exists and redirects optimistically.
2. The page Server Component is wrapped in `<Suspense>` and renders a dynamic child.
3. The child calls `requireUser()` from `src/lib/auth.ts`. That verifies the JWT session through
   Auth.js and loads the user from SQLite. `await io()` marks the session read as request-time
   work so Cache Components never attempts it during prerendering.
4. The child loads data via a function in `src/lib/queries.ts`, and for resource pages calls
   `requireOrganizationAccess` / `requireProjectAccess` from `src/lib/access.ts` before showing
   anything. Missing resources or missing access render `notFound()`.
5. The server component passes plain serializable props to a Client Component (`*-view.tsx` /
   `*-dashboard.tsx` / `*-form.tsx`).

### Writing data (Client → API → Service → DB)
1. A Client Component calls the shared axios instance:
   `api.post("/organizations", { name })` → `POST /api/organizations`.
2. The route handler in `src/app/api/**/route.ts`:
   - reads JSON with `readJson` and resolves the user with `getApiUser()` (`src/lib/api-server.ts`),
   - validates shape via the service (which uses `src/lib/validation.ts`),
   - returns `apiResult(result)` with `200`/`201` or `apiError(...)` with `400/401/403/404/409`.
3. The service in `src/services/*.ts`:
   - checks permissions with `src/lib/access.ts`,
   - validates/normalizes input with `src/lib/validation.ts`,
   - writes via `src/lib/prisma.ts`,
   - calls `revalidatePath(...)` for each affected page,
   - returns `ActionResult<T>` (`{ ok, data?, message?, error? }`).
4. The client handles errors with `getApiErrorMessage(error)` (reads `error` from the axios
   response) and calls `router.refresh()` so the Server Components re-run and show fresh data.

### Authentication
- `src/auth.ts` configures Auth.js with a Credentials provider (username lookup by
  `usernameLower`, bcrypt password comparison), JWT session strategy and 30-day max age.
- `POST /api/auth/register` (`src/services/auth.ts`) checks unique username (case-insensitive)
  and creates the user. The register form then posts to `/api/auth/login`, which invokes
  `signIn("credentials", { redirect: false })`.
- `POST /api/auth/logout` invokes `signOut({ redirect: false })`, clearing the session cookie.
- Auth.js's own endpoints remain at `/api/auth/[...nextauth]`.
- `AUTH_SECRET` is required in production; development falls back to a clearly-marked insecure
  value so `npm run dev` works out of the box.

## API routes

All routes return `{ ok: true, data?, message? }` or `{ ok: false, error }`.

| Method & path | Body | Service | Who |
| --- | --- | --- | --- |
| `POST /api/auth/register` | `{ username, password, confirmPassword }` | `registerUser` | guest |
| `POST /api/auth/login` | `{ username, password }` | Auth.js `signIn` | guest |
| `POST /api/auth/logout` | — | Auth.js `signOut` | signed in |
| `POST /api/organizations` | `{ name }` | `createOrganization` | signed in |
| `PATCH /api/organizations/[id]` | `{ name }` | `updateOrganization` | Owner/Admin |
| `DELETE /api/organizations/[id]` | — | `deleteOrganization` | Owner/Admin |
| `POST /api/organizations/[id]/invitations` | `{ username }` | `inviteToOrganization` | Owner/Admin |
| `POST /api/organizations/[id]/leave` | — | `leaveOrganization` | non-owner member |
| `PATCH /api/organizations/[id]/members/[userId]` | `{ role }` | `updateMemberRole` | Owner/Admin |
| `DELETE /api/organizations/[id]/members/[userId]` | — | `removeMember` | Owner/Admin |
| `POST /api/organizations/[id]/projects` | `{ name, githubUrl, color }` | `createProject` | Owner/Admin |
| `PATCH /api/projects/[id]` | `{ name, githubUrl, color }` | `updateProject` | Owner/Admin |
| `DELETE /api/projects/[id]` | — | `deleteProject` | Owner/Admin |
| `POST /api/projects/[id]/issues` | `{ title, description, priority }` | `createIssue` | Owner/Admin |
| `PATCH /api/issues/[id]` | `{ title, description, priority }` | `updateIssue` | Owner/Admin |
| `DELETE /api/issues/[id]` | — | `deleteIssue` | Owner/Admin |
| `PATCH /api/issues/[id]/status` | `{ status }` | `updateIssueStatus` | any member |
| `DELETE /api/invitations/[id]` | — | `revokeInvitation` | Owner/Admin |
| `POST /api/invitations/[id]/accept` | — | `acceptInvitation` | invited user |
| `POST /api/invitations/[id]/decline` | — | `declineInvitation` | invited user |

## Roles

| Capability | Owner | Admin | Manager |
| --- | :-: | :-: | :-: |
| Read organization, projects, issues, team? | yes | yes | read projects/issues (team page restricted) |
| Change issue status | yes | yes | yes |
| Create/edit/delete projects and issues | yes | yes | no |
| Rename/delete organization, invite/revoke, manage roles/remove members | yes | yes | no |
| Change or remove the Owner | no (Owner is fixed) | no | no |
| Leave organization | no (delete instead) | yes | yes |

Rules live in `src/lib/access.ts` (`requireOrganizationManager`, `requireOrganizationAccess`,
`requireProjectAccess`, `requireIssueAccess`); services enforce them for every write.

## Configuration and scripts

| File / script | Purpose |
| --- | --- |
| `npm run dev` | Next dev server (Turbopack) on port 3000 |
| `npm run dev:clean` | Kills anything on port 3000, deletes `.next`, starts `next dev` |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` | ESLint (flat config, Next rules) |
| `npm run db:migrate` | `prisma migrate dev` (create/apply migration) |
| `npm run db:generate` | Regenerate `src/generated/prisma` |
| `npm run db:reset` | Drop, recreate and migrate the local database |
| `npm run db:studio` | Prisma Studio |
| `postinstall` | Runs `prisma generate` automatically after installs |
| `.env` | `DATABASE_URL="file:./prisma/dev.db"`; add `AUTH_SECRET` in production |

### Why a custom SQLite adapter?
`@prisma/adapter-better-sqlite3` depends on `better-sqlite3@12`, whose native binding is not
available on this machine. The project installs `better-sqlite3@13.2.0` at the top level
(prebuilt binaries work) and `src/lib/db-adapter.ts` ports the adapter logic to use it. The
Prisma client (`src/lib/prisma.ts`) is instantiated with `new PrismaClient({ adapter:
new AppSqliteAdapterFactory(...) })`. Keep `better-sqlite3` pinned at `13.2.0` and do not
switch to the official adapter unless native builds are available.

### Next.js specifics
- `cacheComponents: true` and `partialPrefetching: true` are enabled. Any runtime read (`auth()`,
  cookies, DB via synchronous driver) must be inside a `<Suspense>` boundary or marked with
  `await io()`. This is why dashboard pages have a Suspense wrapper and `getCurrentUser()` calls
  `await io()`.
- `/login` and `/register` export `const instant = false` because they read the session to
  redirect already-signed-in users.
- `trailingSlash: false` and `devIndicators: false` are set in `next.config.ts`.
- Route handler params are async: `{ params }: { params: Promise<{ id: string }> }`.
- `proxy.ts` is the Next 16 replacement for `middleware.ts`.
