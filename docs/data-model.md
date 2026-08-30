# Data model

Seven tables, defined in `src/lib/db/schema.ts`. The model is the loop:

```
subjects ─┬─ topics ─┬─ review_state        (Review)
          │          ├─ practice_attempts   (Practice)
          │          └─ study_sessions      (Study)
          └─ tasks (Plan) ── goals          (Plan / Measure)
```

## Tables

### `subjects`
The curriculum root. `code` (unique, normalized to uppercase, e.g.
`MATH-201`), `title`, `accent` (fixed palette key: `slate | blue | green |
plum | rust` — never a free hex value), `status` (`active | archived`),
`notes`, and `position` for index ordering.

### `topics`
Units of mastery, nested one level via `parent_id` (null = top-level).
`subject_id` cascades on delete. `syllabus_ref` holds references like
`§3.2 Eigenvalues`; `position` orders siblings. **Every measurement in the
product resolves to a topic** — that is what makes "what am I weak at" a
query rather than an opinion.

### `tasks`
Planned work: `kind` (`study | practice | review | admin`), `status`
(`planned | active | done | dropped`), `priority` (`low | normal | high`),
optional `due_at` and `completed_at`, optional links to subject/topic.
Soft lifecycle (`dropped`) instead of deletion — the plan's history is
evidence.

### `study_sessions`
One row per planned block AND per recorded session — the same record at
different lifecycle stages (`status`: planned → active ⇄ paused →
completed | cancelled). Starting a block stamps `started_at` on its own
row, so planned-vs-actual is always one record.

Duration truth is timestamps: elapsed = (paused ? last_paused_at :
ended_at ?? now) − started_at − paused_ms. `paused_ms` accumulates on
resume; nothing is accumulated client-side. Completion reflection
(`notes`, `understanding` 1–5, `confidence` 1–5, `difficulty`,
`needs_revision`, `mistake`) is captured once at finish and makes the
session permanent evidence. `objective` is Focus Mode's headline.
`scheduled_at` + `planned_minutes` define a planner block's slot.

### `app_settings`
Key-value preferences (e.g. `dailyTargetMinutes`). No user table —
StudyOS is single-student, local-first.

### `review_state`
Spaced repetition, **one row per topic** (unique on `topic_id`). Simplified
SM-2: `ease` (multiplier, default 2.5), `interval_days`, `repetitions`,
`lapses`, `due_at`, `last_reviewed_at`, and a coarse `stage`
(`new | learning | review | lapsed`) for queue filtering. The exact
grading scale and interval formula are decided in Phase 5 — the columns
are intentionally sufficient but not richer than that.

### `practice_attempts`
One scored attempt: `total_items`, `correct_items`, optional
`duration_seconds`, `source` (e.g. `Past paper — June 2023`), `taken_at`.
Per-question items are Phase 4 scope and will land in a separate
`practice_items` table rather than fattening this one.

### `goals`
`title`, `description`, `target_date`, `status`
(`active | achieved | retired`). The "am I on track?" anchor. Metric
attachment (e.g. target mastery %, target hours) is deferred to Phase 2/6
when the questions it answers are built.

## Conventions and tradeoffs

- **Timestamps** are epoch milliseconds (`timestamp_ms` mode). No timezone
  columns; dates that are truly calendar-dates (a deadline day) are stored
  as end-of-day timestamps and documented at the service boundary.
- **Enums are TEXT + TypeScript unions**, not SQLite CHECK constraints.
  Rationale: Drizzle keeps unions in the type system where the compiler
  enforces them; the database is single-writer (one local student), so the
  classic multi-writer CHECK argument does not apply. CHECKs can be added
  to migrations later without schema churn if the tradeoff changes.
- **`topics.parent_id` has an index but no FK.** SQLite cannot express a
  self-referencing FK at table-creation time through Drizzle's generator.
  Integrity (parent belongs to the same subject, correct level, no cycles)
  is enforced in the service layer — `src/lib/services/curriculum.ts` is
  the single place those rules live. Revisit if Drizzle gains
  self-reference support.
- **Declared vs measured progress.** `topics.status` is what the student
  marks; sessions/reviews/practice (later phases) are what the system
  measures. Both are kept, never merged silently.
- **Transactions are synchronous.** better-sqlite3 transaction callbacks
  must not be async; drizzle mutations inside them use `.run()`.
- **Deletion policy:** deleting a subject cascades its topics and review
  state; tasks/sessions/attempts keep their row with a null subject
  (`set null`) because recorded work is history and survives re-labeling.
- **No soft-delete except where a lifecycle exists** (`status` columns on
  subjects, tasks, goals, sessions are lifecycles, not tombstones).
- **One session at a time** is enforced in the service layer — parallel
  sessions would corrupt the meaning of "studying now".
- **Cancelled sessions keep their row but count nowhere** — totals read
  `status = 'completed'` only.

## Derived (computed, never stored)

- Session duration (`ended_at − started_at`).
- Topic mastery — a weighted function of practice accuracy, review stage,
  and coverage; owned by an Insights service, versioned explicitly.
- Daily/weekly aggregates — computed on read; SQLite is fast enough
  locally. Introduce summary tables only with measured evidence.
