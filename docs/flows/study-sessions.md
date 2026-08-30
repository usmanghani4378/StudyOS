# Flow — Planning + Study Sessions (Step 3)

Written before implementation. This is the phase where StudyOS stops
being organization and becomes the reason it exists: decide → start →
study → finish → record → update academic progress.

## Primary questions

| Surface     | Question                                       |
| ----------- | ---------------------------------------------- |
| Today       | What should I do right now?                    |
| Focus       | What am I studying, and for how long?          |
| Planner     | When will I do the work?                       |
| Completion  | What did this session actually produce?        |

## The one engine

Every entry point converges on a single session engine:

```
Today ─────────┐
Task ──────────┤
Topic ─────────┼─→ StartSession (service) ─→ ONE active row ─→ /focus
Subject ───────┤        (prefilled context)     (server truth)
Planner block ─┘
```

There is one `study_sessions` table and one lifecycle:

```
planned ──start──→ active ⇄ paused ──finish──→ completed
   │                                   
   └──────────── cancel ──────────────→ cancelled
```

A planned block and a recorded session are the **same row** at different
stages — planned-vs-actual therefore lives on one record, and starting a
block never duplicates data.

## Timer truth

Timestamps are the source of truth, never tick counters:

- `startedAt`, and `pausedMs` accumulated from `lastPausedAt` on resume.
- Elapsed is always *computed*: `(paused ? lastPausedAt : now) − startedAt − pausedMs`.
- The UI clock is a display of that formula, re-rendered per second.
  Refresh, navigation, throttling, and sleep cannot corrupt it because
  nothing is accumulated client-side.
- Pause/resume/finish are server actions; the database holds the state.

## Session start flow

`StartSessionDialog` — one dialog, prefill by context:

- from a **topic**: subject + topic set, task list filtered
- from a **task**: task + its subject/topic
- from **Today / global**: empty, student picks
- from a **planner block**: no dialog — context is known, start directly

Fields: subject (required), topic, task, planned duration (25/50/90/none),
objective (one line, becomes Focus Mode's headline). Enter starts.

## Focus Mode

A separate route outside the app shell. Kicker: subject code. Topic.
Objective. The elapsed time in large tabular mono type — typography is
the design. Pause/Resume, Finish, Cancel (quiet, confirmed). Space toggles
pause. Nothing else. Finishing opens the completion panel *in place*.

## Completion flow

Actual duration (shown, not entered) · what was accomplished ·
understanding 1–5 · confidence 1–5 · difficulty · needs revision? ·
optional mistake/question · mark linked task complete. Save makes the
session permanent evidence and returns to Today.

## Data consequences (all real, all derived)

Completing a session updates — by writing one row, nothing else:

- Today's study time (sum of completed sessions overlapping today)
- Subject and topic study time (joins)
- Weekly totals and per-subject bars
- Task completion (when chosen in the completion flow)
- Topic "recorded work" in Subjects (sessions, time, last studied)
- Revision seed (`review_state` row when "needs revision" is set —
  Phase 5 grows the scheduler on top of it)
- Planner planned-vs-actual (planned minutes vs computed duration)

No aggregates are stored; every number shown is computed from sessions.

## Today composition (no card grid)

1. Date line + today's target progress (thin bar, mono numbers)
2. Active session panel (live clock) or Start studying + next-up block
3. Planned today — a timeline list (mono times, hairline rules)
4. Two columns: Tasks (due/overdue, quick add, Start/Complete) beside
   This week (compact per-subject bars)

## Planner composition

Day-focused: week strip (7 days, planned minutes per day) above a day
timeline. Blocks are rows: `14:00–14:50 · Physics · First law · Start`.
Drag (or Space+arrows) reorders the day by swapping time slots; precise
times edit in the block dialog. Not a calendar grid, not a Google clone.

## Empty states

- No sessions ever → "No study sessions yet." + Start studying
- Nothing planned today → "Your day is open." + Plan study time
- No subjects → "Add your first subject." (links to Subjects)

## Non-goals here

Revision scheduling UI, analytics beyond compact study-time summaries,
AI planning, practice. Those are later phases; this phase leaves honest
slots, not placeholders.
