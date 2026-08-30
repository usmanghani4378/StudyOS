# Coding conventions

Enforced mechanically where possible (ESLint, Prettier, `tsc --strict`),
by review everywhere else. When code and this document disagree, fix the
code or fix the document — never let them drift.

## Commands

| Command             | Purpose                                  |
| ------------------- | ---------------------------------------- |
| `npm run dev`       | Dev server                               |
| `npm run build`     | Production build (runs type + lint gate) |
| `npm run build:check` | Verification build into `.next-check` (safe while `dev` runs) |
| `npm run typecheck` | `tsc --noEmit`                           |
| `npm run lint`      | ESLint across the repo                   |
| `npm run format`    | Prettier write                           |
| `npm run db:generate` | Regenerate SQL migrations from schema  |
| `npm run db:studio` | Drizzle Studio (inspect local data)      |

Run `typecheck` and `lint` before committing. Both are part of `build`.

**Never run `npm run build` while `npm run dev` is serving.** A production
build writes into the same `.next` directory the dev server is using and
corrupts its chunk manifests (surfacing as `Cannot find module './NNN.js'`
from `webpack-runtime.js`). To verify a production build while the dev
server is running, use `npm run build:check`, which isolates its output in
`.next-check`. If a dev server ever does get corrupted, stop it, delete
`.next`, and restart — no source files are affected.

## TypeScript

- Strict, plus `noUncheckedIndexedAccess`, `noImplicitOverride`,
  `forceConsistentCasingInFileNames`.
- **No `any`.** `unknown` + narrowing when a type is genuinely unknown.
- Export types colocated with their source (`schema.ts` exports row types).
- Prefer discriminated unions over boolean flags
  (`status: "planned" | "active" | "done"` — not `isActive`, `isDone`).
- No default exports except **page/layout/route files** (Next.js requires
  them). Everything else uses named exports.

## React / Next.js

- **Server components by default.** Add `"use client"` only for
  interaction (state, effects, event handlers, browser APIs).
- Client components stay small and receive data via props.
- `Link` for navigation; `redirect` for movements after mutations.
- Route files: `page.tsx`, `layout.tsx`, `route.ts` — never import a
  `page.tsx` from elsewhere.
- Each page exports `metadata` with a `title` (root layout applies the
  `— StudyOS` template).
- Server actions live in `actions.ts` beside the feature, are `"use server"`,
  and validate input with Zod before any DB call.

## Styling

- Tailwind utilities composed in components; `cn()` from `lib/utils` for
  conditional classes. No `styled-components`, no CSS modules, no inline
  `style` except truly dynamic values (e.g. a progress width).
- Only token utilities (`ink-*`, `accent-*`, `text-*`, `rounded-md`...).
  Arbitrary values (`w-[248px]`, `max-w-[68ch]`) are allowed for layout
  dimensions, never for colors.
- Component variants are expressed with `cn()` conditionals until more
  than two dimensions appear; then extract a `variants` map beside the
  component (a `Map`, not a library).

## Naming

| Thing                 | Convention                  | Example                      |
| --------------------- | --------------------------- | ---------------------------- |
| Files (components)    | kebab-case                  | `page-header.tsx`            |
| Files (lib)           | kebab-case                  | `app-config.ts`              |
| React components      | PascalCase, named export    | `export function Sidebar()`  |
| Hooks (future)        | `use` prefix, camelCase     | `useSessionTimer()`          |
| Variables/functions   | camelCase, verbs for funcs  | `readDatabaseStatus()`       |
| Types/unions          | PascalCase                  | `type TaskStatus = ...`      |
| Constants             | camelCase, singular object  | `export const app = {...}`   |
| DB tables/columns     | snake_case in SQL, camelCase in TS | `study_sessions.startedAt` |
| Booleans              | `is/has/should` only when genuinely boolean | `databaseOk`      |

- Read functions: `read*` (pure queries). Write functions: `create*`,
  `update*`, `delete*`. Domain operations: verb-first (`scheduleReview`).

## The service-layer pattern (established in Phase 1)

Every feature follows the same spine. Subjects is the reference
implementation:

```
src/lib/validation/subjects.ts   Zod schemas + normalizers (pure)
src/lib/services/subjects.ts     business rules, transactions, reads
src/lib/services/curriculum.ts   tree rules live in ONE place
src/lib/services/result.ts       ServiceResult<T> = ok | {error, field}
src/app/(app)/subjects/actions.ts  "use server": validate -> service -> revalidatePath
src/components/subjects/*        client UI; mutations via useAction()
src/lib/use-action.ts            pending + error + router.refresh()
```

Rules:

- Actions validate with Zod, then delegate. No queries in actions.
- Services return `ServiceResult`, never throw for expected failures.
- Client components update optimistically, then let refresh confirm.
- better-sqlite3 transactions are synchronous (`.run()` inside, no async).

## Database

- Schema changes start in `src/lib/db/schema.ts`, then
  `npm run db:generate`, then commit the generated SQL. Never hand-edit
  generated migration files — write a new one instead. (Exception, used
  once: ADR-015, when the generator emitted SQL that cannot run.)
- **Every migration must be applied to a fresh throwaway database before
  commit** — generation alone is not proof that it runs (ADR-015).
- Server actions shared across routes live in `src/lib/actions/`
  (e.g. `study.ts`); route-local actions stay in `actions.ts` beside the
  route.
- Enums are TypeScript unions over `text` columns. Rationale and the
  integrity tradeoff live in `docs/data-model.md`.
- IDs: UUID strings (`crypto.randomUUID()`). Timestamps: epoch ms.
- All writes go through service functions with Zod validation at the
  boundary. Route handlers never build queries inline.
- `topics.parent_id` is enforced in the service layer, not by an FK
  (SQLite/Drizzle limitation on self-references at create time).

## Git

- Branch: work happens on `arena/01a050d2-studyos` in this environment.
- Commits: imperative subject ≤ 72 chars (`Add subject service layer`),
  body when the "why" is not obvious.
- Generated artifacts (`data/`, `node_modules/`, `.next/`) are never
  committed. Migration SQL **is** committed.

## Definition of done (per feature, from Phase 1 onward)

1. Types in `schema.ts` + generated migration if the model changed.
2. Service functions with Zod validation; server actions wired.
3. UI uses only tokens; keyboard operable; honest empty/loading states.
4. `typecheck`, `lint`, `build` clean.
5. `docs/` updated if architecture, tokens, or the data model moved.
