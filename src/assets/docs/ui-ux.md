# Theos — UI / UX Guide

Theos is a project showcase and issue tracker. The interface should feel premium and focused: a
near-black canvas, a single light-gold accent, generous spacing, subtle motion and almost no
shadows.

## Design principles

1. **Black + light gold only.** Neutral zinc/ink tones for surfaces and text, gold for primary
   actions, links, focus states and active highlights. Project colours and priority/status tones
   are the only other colours and they are used in small amounts (dots, chips, badges).
2. **One viewport landing page.** The home page fits on one screen and contains only the brand,
   headline, supporting copy, a single primary **Get Started** button (→ `/login`) and three
   compact feature cards.
3. **Function first.** Every task can be completed without hunting: primary actions sit in the
   page header, destructive actions are guarded by a confirmation modal, empty states explain the
   next step.
4. **Minimal motion.** Only the modal open/close transition uses `motion` (`AnimatePresence`
   fade + 4px rise). Hover transitions are CSS colour/border changes. No bouncing, parallax or
   large shadows.
5. **Flat surfaces.** Depth comes from 1px translucent borders (`white/6–10`) and slightly lighter
   fills (`bg-white/[0.02–0.04]`), not drop shadows.
6. **Responsive by default.** Layouts use `px-4 sm:px-6`, grids collapse from 3 → 2 → 1 columns,
   headers stack with `flex-col sm:flex-row`, lists become stacked cards on phones. Tap targets
   are at least 32–36px.

## Theme tokens (`src/app/globals.css`)

| Token | Use |
| --- | --- |
| `ink-950` … `ink-600` | Page background (`#060606`-ish), cards, inputs |
| `gold-50` … `gold-900` | Brand accent, primary buttons, links, borders, focus rings |
| `surface` | Card/panel: rounded-xl, 1px white/8 border, ink fill |
| `btn-primary` | Gold filled button, dark text |
| `btn-outline`, `btn-ghost`, `btn-danger` | Secondary, tertiary and destructive actions |
| `input`, `label` | Form controls with gold focus ring |
| `chip` | Small rounded label used for counts, priorities, statuses |
| `link-gold` | Inline gold text link |
| `markdown` | Typography for rendered issue descriptions |

Fonts are Geist Sans and Geist Mono (loaded via `next/font` in `src/app/layout.tsx`).

## Shell

- **Navbar** (`src/components/navbar.tsx`): fixed-height bar with a Home icon link on the left
  (`/`) and a Profile icon link on the right (`/profile`). Accessible labels are always present.
- **Footer** (`src/components/footer.tsx`): static bar with brand on the left and Home /
  Dashboard / © Theos on the right.
- **Page container**: `mx-auto w-full max-w-{3xl,4xl,5xl,6xl} px-4 py-8 sm:px-6 sm:py-10`.

## Pages and flows

### Landing — `/`
- One-viewport hero: small gold wordmark, two-line headline with gold second line, supporting
  paragraph, gold **Get Started** button → `/login`, and three feature cards (Organizations &
  teams, Projects with your repos, Issues with priorities).
- Signed-in status is not checked here, keeping the page fully static.

### Login — `/login`
- Centered card with title, username/password fields, inline error alert, gold submit button.
- Bottom line: "No account? Create one" → `/register`. Preserves `?next=` when redirected from a
  protected page.
- If already signed in, the page redirects to `/dashboard`.
- Successful login redirects to the sanitized `next` path or `/dashboard`.
- Network/validation errors appear in the card's alert; buttons show pending labels
  ("Signing in…").

### Register — `/register`
- Username (3–24 letters/numbers/underscore), password (min 8), confirm password.
- Inline alert for duplicate username or mismatch. On success the account is created and the
  user is signed in automatically, then sent to `/dashboard`.
- Link back to `/login`; already signed-in visitors are redirected to `/dashboard`.

### Dashboard — `/dashboard`
- Greeting header with `@username` and a **New Organization** button.
- **Invitations** panel (only when pending): shows inviter, organization and date with **Accept**
  / **Decline** buttons. Accepting joins as Manager; the organization moves to "Other
  Organizations".
- **My Organizations**: organizations the user created (owner), shown as cards with project /
  member / open-issue counts, an invite icon and Owner badge. A "New Organization" button opens a
  name modal.
- **Other Organizations**: organizations joined through invitations, with role badge. Admins see
  the invite icon too; Managers do not.
- Empty states explain how to create the first organization or how invitations appear.

### Organization dashboard — `/dashboard/organizations/[id]`
- Header: organization name, invite icon (mail-plus) immediately beside the name for
  Owner/Admin, role badge, owner + member count + created date. Owner/Admin also get **Team**,
  **Edit** (rename modal) and **Delete** (confirmation modal). Managers see a read-only notice.
- Stat row: Projects, Issues, Open issues.
- **Projects** grid: every project card shows colour dot, name, GitHub link, open/total issue
  count, top priority chips, creator and date. Owner/Admin see inline edit and delete icons;
  everyone can open the project.
- Create/Edit project modal: name, GitHub repository URL (must be `github.com/owner/repo`),
  predefined colour swatches (12 colours, keyboard/ARIA radio group).
- Deleting the organization warns that every project and issue inside is permanently deleted.
- Managers get a read-only view (no create/edit/delete/invite controls). Opening
  `/dashboard/organizations/[id]/team` as a Manager shows a restricted panel with a "Leave
  organization" option.

### Team manager — `/dashboard/organizations/[id]/team`
- Accessible to Owner/Admin. Header with organization name, **Invite** button and **Leave** for
  non-owners.
- Members list: avatar initial, `@username`, join date, role badge for the Owner, role select
  (Manager / Admin) for other members, and a remove icon (not shown for yourself or the Owner).
- Pending invitations: invitee, inviter, date and **Revoke**.
- Recent responses: up to 10 accepted/declined invitations with date.
- Confirmation modals for removing a member and leaving. Role rules are summarized under the
  member list.

### Project dashboard — `/dashboard/projects/[id]`
- Header: breadcrumb back to the organization, colour dot, project name, role badge, creator,
  created date, GitHub link. Owner/Admin get **Edit** and **Delete**. Managers see a notice that
  they can only change issue status.
- **Active priorities**: five chips (Not Important, Low, Medium, High, Urgent) counting issues
  whose status is `OPEN` or `IN_PROGRESS`.
- **Issues** section: header + **New Issue** button (Owner/Admin).
  - Search bar above the list filters on title **and** description (case-insensitive).
  - Status filter (All statuses / New / In Progress / Resolved / Closed).
  - Sort select: Priority urgent first (default), Priority low first, Newest first, Oldest first.
  - Each issue row shows title link, priority badge, description excerpt, creator/updated date,
    inline status select (available to **all** members) and "View details →".
  - Empty states distinguish "no issues yet" from "no issues match your filters".

### New issue — `/dashboard/projects/[id]/issues/new`
- Shared issue fields: title, markdown description with **Write / Preview** tabs, priority select.
- Owner/Admin submit; on success they are taken to the new issue's detail page.
- Managers who open the URL directly see a permission panel with a link back to the project.

### Issue detail — `/dashboard/projects/[id]/issues/[issueId]`
- Breadcrumbs (organization / project / issue), title, priority badge, role badge, creator and
  timestamps, status select (all members can change it).
- Markdown description rendered with `react-markdown` (no raw HTML).
- Owner/Admin get **Edit** (modal with shared issue fields) and **Delete** (confirmation modal).
- Role hint text explains who can edit fields.

### Profile — `/profile`
- Account card (avatar initial, `@username`, join date, pending invitation count), four stat
  cards (owned orgs, joined orgs, projects created, issues created), **Go to dashboard** and
  **Sign out** (calls the API then returns to `/`).

### Error pages
- `src/app/not-found.tsx`: friendly 404 with a link home / to the dashboard.
- `src/app/error.tsx`: client error boundary with a **Try again** button and home link.

## Feedback and states

- **Forms** disable submit while pending and change the label (`Saving…`, `Creating…`,
  `Sending…`, `Signing in…`). Errors appear in the shared `Alert` component at the top of the
  form/modal and use `role="alert"`.
- **Modals** close on backdrop click and Escape, lock body scroll, set `role="dialog"` and
  `aria-modal`, and animate subtly with `motion`.
- **Toast-free**: success is shown by the refreshed UI (or a success alert inside the invite
  modal and inline modal close).
- **Badges**: priority (5 tones), status (4 tones), role (Owner gold, Admin violet, Manager
  neutral) all come from `src/components/badges.tsx`.

## Accessibility checklist

- Every icon-only button has `aria-label` / `title`.
- Inputs have explicit `<label htmlFor>` (or a visually hidden label for selects).
- Colour is never the only signal: badges and chips always include text.
- Focus rings use the gold accent; interactive elements are real `button`/`Link`/`a` elements.
- Status changes and search/sort/filter are keyboard operable native controls.
