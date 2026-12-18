# Theos — Project Showcase

A black-and-gold workspace for showcasing projects and tracking issues. Create organizations,
invite friends by username, manage roles (Owner / Admin / Manager), attach GitHub repositories
to projects, and write markdown issues with priorities and statuses.

Built with Next.js 16 (App Router, Cache Components), React 19, Tailwind CSS v4, Prisma 7 +
SQLite, Auth.js v5 (credentials), axios, lucide-react, motion and react-markdown.

## Quick start

```bash
npm install
cp .env.example .env        # DATABASE_URL="file:./prisma/dev.db"
npm run db:migrate          # create prisma/dev.db (already migrated in this repo)
npm run dev                 # http://localhost:3000
```

If port 3000 is stuck or `.next` is stale:

```bash
npm run dev:clean           # kills port 3000, removes .next, starts next dev
```

Production requires `AUTH_SECRET` (a random 32+ character string) in the environment.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start Next.js dev server |
| `npm run dev:clean` | Stop the server on port 3000, delete `.next`, run `next dev` |
| `npm run build` / `npm start` | Production build / serve |
| `npm run lint` | ESLint |
| `npm run db:migrate` | Create + apply a Prisma migration |
| `npm run db:generate` | Regenerate the Prisma client |
| `npm run db:reset` | Reset the local SQLite database |
| `npm run db:studio` | Open Prisma Studio |

## Documentation

- [UI / UX guide](src/assets/docs/ui-ux.md)
- [Project structure](src/assets/docs/project-structure.md)
- [Database guide](src/assets/docs/database-guide.md)
- [App code map](src/assets/docs/app-code-map.md)
