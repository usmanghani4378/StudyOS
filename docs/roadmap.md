# Roadmap

Phase 0 (foundation) is complete. Each later phase ships one loop stage,
in dependency order — never two stages at once. Every phase ends with
`typecheck`, `lint`, and `build` clean, docs updated, and no placeholder
left behind in shipped surfaces.

## Phase 0 — Foundation (complete)

- [x] Audit: repository contained only a README; greenfield start.
- [x] Stack: Next.js 15 App Router, React 19, TS strict, Tailwind v4
      tokens, lucide-react, Drizzle + SQLite (local-first).
- [x] Design tokens: ink + accent + semantic palettes, type scale,
      radii, one overlay shadow (docs/design-system.md).
- [x] App shell: sidebar IA, per-page headers, designed deferred views.
- [x] Data model: 7 tables, 1 generated migration, lazy auto-migrate.
- [x] System surfaces: `/settings` (real DB status), `/api/health`.
- [x] Conventions + decision log + this roadmap.

## Phase 1 — Subjects & curriculum workspace (complete)

Shipped: split-view subjects index (no card grid); the subject workspace
as a unit → topic → subtopic outline with inline rename, inline creation
(Enter keeps the form open for rapid syllabus entry), drag and keyboard
reordering, moving across groups, declared status with live rollups at
row/unit/subject/index levels, per-node detail drawer with honest
"recorded work" empty state, subject settings (code/accent/notes/archive/
delete with consequence confirms), syllabus notes, loading skeleton, and
error boundary. Established the service-layer pattern (see
conventions.md); flow documented first in docs/flows/subjects.md.
Schema additions: `topics.kind/status/notes`, `subjects.position`.

Deferred within Phase 1 (deliberate): manual reordering of the subject
index itself (`position` column is ready; interaction unbuilt), and
per-node keyboard shortcuts beyond dnd (⌘K palette is Phase 7).

## Phase 2 — Plan

Semesters (dates + enrolled subjects); task breakdown linked to topics;
deadline view; goals. Answers "What should I study?" and stores the
baseline "on track" is measured against.

## Phase 3 — Study & Today

Session recording (start/pause/stop, timer); the Today queue assembling
plan + due reviews + practice priorities; day target. `/today` becomes
the real home surface.

## Phase 4 — Practice

Practice sources (sets/past papers); scored attempts per topic;
`practice_items` for per-question granularity; accuracy and timing per
topic. Weak-topic detection begins here.

## Phase 5 — Review

Spaced repetition on `review_state`: due queue, recall grading, simplified
SM-2 scheduling with lapse handling (formula specified in data-model.md
before implementation).

## Phase 6 — Insights

Time distribution; coverage and mastery against the syllabus; accuracy
trends; goal pacing. Charts: quiet line/bar, single-hue, tabular labels —
never rainbow. Every chart answers a listed question or is cut.

## Phase 7 — Polish

Dark theme (tokens already centralized); command palette (⌘K); keyboard
shortcuts; export/import of the SQLite file; backup reminder; reduced
motion audit; accessibility pass (focus order, aria, contrast).

## Standing rules across phases

- No feature without its question (the six questions, `architecture.md`).
- No fake data in any shipped surface.
- No new dependency without an ADR entry.
- No token bypass; extend tokens deliberately.
