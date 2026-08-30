# Architecture

StudyOS is a **desktop-first, local-first academic operating system** for
students. It runs on the student's machine, stores everything in a single
local SQLite file, and is organized around one loop:

```
Plan → Study → Practice → Review → Measure → Improve
```

Every feature that is ever added must serve at least one of the six
questions the product exists to answer:

1. What should I study?
2. What should I do right now?
3. What have I actually completed?
4. What am I weak at?
5. What needs revision?
6. Am I on track for my goal?

If a proposed feature does not serve a question, it does not ship.

## Stack

| Layer      | Choice                                   | Why                                                        |
| ---------- | ---------------------------------------- | ---------------------------------------------------------- |
| Framework  | Next.js 15 (App Router) + React 19       | File-system routing, server components, first-class TS      |
| Language   | TypeScript (strict + `noUncheckedIndexedAccess`) | The domain is precise; the code should be too        |
| Styling    | Tailwind CSS v4, CSS-first tokens        | Design tokens live in `globals.css` as the single source    |
| Icons      | lucide-react (single icon system)        | Consistent stroke geometry; no emoji, ever                  |
| Database   | SQLite via better-sqlite3 + Drizzle ORM  | Local-first, zero services, typed schema, SQL migrations     |
| Fonts      | Inter Variable + JetBrains Mono Variable | Self-hosted from npm; no runtime network dependency          |
| Validation | Zod (from Phase 1 onward)                | Validate at every write boundary before it touches the DB    |

No UI component library (no shadcn/MUI/Ant). Primitives are authored
in-repo against the token system so the product never drifts toward a
template's defaults. See `decisions.md` ADR-006.

## Layering

```
src/
├── app/                      # Routing only: layouts, pages, route handlers
│   ├── (app)/                # The application shell (sidebar + main)
│   │   ├── layout.tsx        # Shell; dynamic rendering; reads DB status
│   │   └── <area>/page.tsx   # One folder per nav area
│   ├── api/health/route.ts   # Machine-readable status
│   ├── layout.tsx            # Root: fonts, metadata, globals.css
│   └── globals.css           # Design tokens (single source of truth)
├── components/
│   ├── shell/                # App chrome: sidebar, page header
│   ├── ui/                   # Token-bound primitives (Panel, ...)
│   └── common/               # Cross-feature composed components
└── lib/
    ├── app-config.ts         # Identity, version, stage
    ├── navigation.ts         # IA as data: sections, items, descriptions
    ├── utils.ts              # cn() and future shared helpers
    └── db/
        ├── schema.ts         # Drizzle schema = the domain model
        ├── client.ts         # Lazy singleton + auto-migration
        └── health.ts         # Real status reporting
```

**Dependency direction:** `app → components → lib`. Nothing in `lib`
imports from `components` or `app`. `components/ui` never imports from
`components/shell` or feature code. This is enforced by review, not tooling;
keep it true.

### Planned additions (not created yet — create when first needed)

- `src/lib/services/` — domain logic (scheduling, SRS math, stats) that
  composes multiple tables. Route handlers and server actions call
  services; services own transaction boundaries.
- `src/lib/validation/` — Zod schemas shared by server actions and forms.
- `src/components/<feature>/` — feature components beside their consumers.

## Rendering model

- **Server components by default.** Pages read data directly through the
  service layer and render on the server. No client-side data fetching
  library is in use; add TanStack Query only if a genuinely interactive
  cache need appears (it has not).
- **The `(app)` segment is `force-dynamic`.** This is a local, per-request
  application; every render reads live data. Static generation would serve
  stale truths, which is unacceptable for a measurement tool.
- **Client components only for interaction**: active-state tracking
  (sidebar), timers, forms, dialogs. They receive data via props, never
  fetch on their own unless there is no alternative.
- **Mutations go through server actions** (from Phase 1 onward), validated
  with Zod, delegated to services.

## Data flow (write path, from Phase 1)

```
UI (client component)
  → server action (Zod-validated input)
    → service function (business rules, transaction)
      → Drizzle (typed SQL)
        → SQLite file (data/studyos.db, WAL)
```

Read path: `page (server component) → service read fn → Drizzle → render`.
No object-cache layer; SQLite reads are microseconds locally.

## Migrations

- `drizzle/` holds generated SQL migrations; they are committed.
- `npm run db:generate` regenerates from schema changes.
- `getDb()` applies pending migrations lazily, once per process. This is a
  deliberate local-app tradeoff (ADR-004) — no separate migration step for
  a student to forget.

## Constraints that are architectural, not stylistic

- **No network.** The app must fully function offline. Fonts are bundled;
  there is no telemetry, no CDN, no auth service.
- **No accounts.** Identity is implicit (one local student). Multi-user is
  explicitly out of scope.
- **Data is deletable.** One file. Removing it removes everything. Any
  future sync/backup feature must preserve this property (explicit export
  before anything cloud-shaped).
