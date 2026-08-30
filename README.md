# StudyOS

A desktop-first, local-first academic operating system for students.

StudyOS exists to answer six questions, and nothing else:

1. What should I study?
2. What should I do right now?
3. What have I actually completed?
4. What am I weak at?
5. What needs revision?
6. Am I on track for my goal?

The product loop: **Plan → Study → Practice → Review → Measure → Improve.**

All data stays on the machine in a single SQLite file. No accounts, no
network, no telemetry.

## Status

**Phase 0 — Foundation (complete).** Stack, design tokens, app shell,
data model, conventions, and documentation are established. Product
features begin at Phase 1 (Subjects). See `docs/roadmap.md`.

## Stack

- Next.js 15 (App Router) · React 19 · TypeScript (strict)
- Tailwind CSS v4 with CSS-first design tokens
- lucide-react for iconography
- SQLite (better-sqlite3) + Drizzle ORM with generated migrations
- Inter Variable + JetBrains Mono Variable, self-hosted

## Getting started

```bash
npm install
npm run dev        # http://localhost:3000
```

The database is created and migrated automatically at `data/studyos.db`
on first use. Configure the location with `DATABASE_PATH` (see
`.env.example`).

## Commands

| Command               | Purpose                       |
| --------------------- | ----------------------------- |
| `npm run dev`         | Dev server                    |
| `npm run build`       | Production build (type + lint)|
| `npm run typecheck`   | Type check                    |
| `npm run lint`        | Lint                          |
| `npm run db:generate` | Regenerate migrations         |
| `npm run db:studio`   | Inspect the local database    |

## Documentation

| Document                 | Contents                                    |
| ------------------------ | ------------------------------------------- |
| `docs/architecture.md`   | Stack, layering, rendering, constraints     |
| `docs/design-system.md`  | Tokens, typography, interaction, bans       |
| `docs/conventions.md`    | Coding, naming, DB, and git conventions     |
| `docs/data-model.md`     | Tables, relationships, tradeoffs            |
| `docs/decisions.md`      | ADR log with rationale                      |
| `docs/roadmap.md`        | Phased implementation plan                  |
