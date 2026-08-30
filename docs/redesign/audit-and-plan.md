# UI audit and redesign plan — pre-implementation

Status: **proposed, awaiting approval.** No code changed for this document.
Scope: visual and interaction system only. No new features, no data-model
changes, no new routes.

---

## 1. Audit of the current UI

What exists today, honestly assessed:

**Shell.** 248px sidebar on an ink-25 canvas; nav groups with 11px uppercase
kickers; active item = gray fill + 3px blue marker + blue icon; bottom holds
a filled blue "Start studying" button and a status line.

**Today.** Header ("Today" + date, right: "0 m of 3 h target" + a 176px
3px progress bar + "Change target" link), then a vertical stack of
`rounded-md border bg-white` boxes in `space-y-6`: active-session panel
(2px blue left border, 20px mono clock, Pause + "Focus →" link), a
warning-tinted attention box, "Planned today" box of block rows, a 2-column
grid (Tasks | This week), and a "Studied today" box.

**Focus.** Same ink-25 canvas as the app; centered stack of subject code,
topic, objective, a 64px light mono clock, meta line, two buttons, cancel
link and a hint.

**Planner.** Header + day-nav buttons; a week strip of 7 equal bordered
cells (each with weekday, date, planned minutes, a 3px bar); the day is a
box of sortable rows + "Plan study time" row; a footer stats line; a due
tasks box on the right.

**Subjects.** 300px index pane (rows: 8px accent square, code, title,
fraction); workspace with title, code, counts, 176px coverage bar, buttons;
outline in a white box; Radix drawers.

**Settings.** Stacked panels of definition-list rows.

**Primitives.** Radix dialog/drawer/popover styled with tokens, one shadow
token, 150ms overlay animations, focus-visible ring, reduced-motion guard.

Measured patterns: 53 `bg-white` surfaces, 51 `rounded-sm`, 13
`rounded-full`, ~8–10 uppercase kickers per screen, three content widths
(960 / 1060 / 720px), and as many as five filled blue buttons visible at
once on Today.

## 2. The biggest problems (ranked)

1. **Everything is a white rounded box on gray — the canonical template
   layout.** Sections are expressed as containers (one box per section,
   equal weight) instead of as typographic structure. The card grid was
   avoided literally, but the card *mental model* survived.
2. **The running session — the most important element on Today — is a
   64px-tall row.** Studying state has no visual authority outside Focus;
   a "Focus →" text link competes with the Pause control.
3. **Blue filled buttons everywhere.** Sidebar, idle panel, every block
   row, dialogs. Accent-as-button-noise is the loudest SaaS signal we
   emit; blue currently means "button" instead of "interactive."
4. **No typographic identity.** Inter 13/14px + 11px uppercase kickers is
   correct but anonymous; the mono voice is underused for the product's
   most distinctive content (times, durations, codes, dates); no display
   moment except Focus's clock; kicker overuse flattens hierarchy.
5. **Planner is a list in a box, not a timeline.** No time axis, no "now"
   line, no spatial mapping; the week strip is a mini card grid of 7
   bordered cells.
6. **Progress is uniform 3px bars in 4+ places** (target, coverage, week
   summary, week strip) — the eye cannot rank what matters; 6px dots carry
   five different meanings across screens.
7. **State changes don't transition.** Idle→running and finishing→updated
   are server-refresh swaps; optimistic updates flicker. Motion exists
   only for overlays.
8. **Focus doesn't feel like a different room** — same canvas, controls,
   and type as the app, just sparse.
9. **Inconsistent measures and accidental responsiveness.** 960 vs 1060
   vs 720px widths; fixed 248px sidebar; nothing designed between
   900–1280px.
10. **Small template smells:** dashed empty-state boxes, mixed underline
    styles, "Change target" as a fussy 11px link, 28px icon targets.

## 3. Proposed design system — "academic ledger"

A print-derived instrument: paper field, ink structure, one blue ink for
action, data set like a timetable. Hierarchy from typography and rules,
not boxes.

- **Surfaces.** Canvas becomes warm paper (near-white). Sections are
  separated by hairline rules + whitespace. Enclosure reserved for three
  cases: overlays (the only elevated surfaces, shadow + 8px radius), the
  active-session instrument (one deliberate module), dense tables.
- **Typography.** Two voices: Inter for prose/UI; **JetBrains Mono for all
  data** (clocks, durations, ranges, codes, dates, counts) with tnum. One
  display register per screen: Today header readout, Focus clock at
  96–120px light, workspace title at 24px light. Kickers demoted: panel
  labels only; sections use 13px semibold sentence-case on a label rail.
- **Color discipline.** Ink ramp ≈95% of pixels. Blue = interactive only
  (links, hover, selection, active nav marker) + exactly **one** filled
  blue control in the product (Focus "Finish"). Primary buttons become
  ink-900 filled (black pen); secondary white/1px border; ghost; danger.
  Subject accents unchanged (marker, code, coverage fill). Semantic colors
  as text/dot only — no tinted boxes (the warning attention box becomes a
  dot + line).
- **Geometry maps to elevation.** Overlays 8px; instrument 6px; controls
  2–4px; lists/tables/timetable rows **0px (square)**. Dots stay round.
  Nothing pill-shaped except true dots.
- **The label rail.** A 120–140px left column for section labels on Today
  and Planner — a ledger margin that gives every screen a spine without
  cards.
- **Motion with meaning.** Three additions only: minute-tick hairline
  under the instrument clock; 200ms cross-fade/height between idle and
  running header; completed rows flash success-50 → fade 400ms. All
  reduced-motion safe. No entrance animations.
- **Numbers.** `.tnum` everywhere (already), "1 h 25 m" format kept.

## 4. Screen-by-screen strategy

**Today → a document with an instrument.** Top 96px: date + large mono
readout ("1 h 25 m / 3 h") with a full-width 2px progress rule beneath;
target editable by clicking the number (popover). When running, this header
is replaced by the **instrument**: full-width enclosed module, 32px mono
clock, subject/topic, Pause, "Open Focus" — the only boxed element. Below,
label rail: "Planned" as a timetable (64px mono time column + vertical
hairline spine, rule-separated rows, quiet Start controls, a "now" marker
when relevant); "Tasks" (checkbox rows, quick add, completed-today kept);
"This week" as a mono table with thin bars (bars live only here and in
coverage); "Studied today" as a 12px mono table. Attention items: one line
+ 6px warning dot + action link — no tinted box, no dashed boxes.

**Focus → a room.** Quieter, slightly deeper paper than the app; clock at
96–120px light mono; meta line in mono; Pause quiet; **Finish is the one
blue filled button**; cancel stays a small underlined link. When a planned
duration exists, a 240px thin ruler shows elapsed filling toward the
planned mark — information, not decoration. Space shortcut unchanged.

**Planner → a timetable sheet.** Week strip becomes a ruler: 7 columns
divided by hairlines (no cells), weekday + mono date + planned minutes;
selected day = ink-950 + 2px underline; today marked by a dot. Day view:
a mono hour axis (07–22) with blocks laid out spatially by time (CSS
grid rows), a "now" hairline, square block rows with a 3px subject-accent
edge, quiet Start. Drag along the axis reschedules start time (15-min
snap; keyboard ±15 min on the handle) — using the existing updateBlock
service; row-order drag is retired. Footer planned/completed/remaining in
mono. Due-tasks right rail kept, de-boxed.

**Subjects → an index and an outline (closest to right already).** Index:
mono code column, hairline rows, accent as an 8×2px marker bar, fraction
right-aligned mono. Workspace: display title (24px light + mono code),
one full-width 4px coverage rule under the header, counts in mono.
Outline: keep rows and interactions; replace the enclosing box with
top/bottom rules; square hover states. Drawers kept, restyled lightly.

**Settings.** De-boxed definition tables on paper; study target row kept.

**Dialogs.** Radix kept; 8px radius, labels as 12px medium sentence-case
(not uppercase), 2px control radius, Enter-to-start preserved.

**Responsive.** Desktop-first at 1280/1440; one content measure (1120px)
across screens; below 1024px the sidebar narrows to 232px and rails
collapse above labels; below 900px rails stack — deliberate, not accidental.

## 5. Component disposition

- **Redesign:** `Button` (tier system, ink primary, one blue in product),
  `Panel` → `Section` (rule-based) + `Module` (instrument) + `DataTable`,
  `ActiveSessionPanel` → `ActiveSessionModule`, `TargetProgress` →
  `TodayHeader`, `BlockRow` (timetable row), week strip → `WeekRuler`,
  `Sidebar`, `IconButton` (sizes), `StatusChip` (smaller, sharper),
  empty states (rule + text + action).
- **Reuse unchanged:** Radix underpinnings, `useElapsed` + time math,
  dnd-kit sensors, `InlineText`, `AddNodeForm`, all services/actions (zero
  data changes), `ConfirmDialog` behavior, drawers' behavior.
- **Remove:** box-per-section pattern on Today/Planner, dashed empty
  boxes, the competing "Focus →" link, warning-tinted attention box,
  blue left-border trim.

## 6. Libraries

**None.** The redesign is tokens, layout, and restraint; existing Radix +
dnd-kit + hand-rolled CSS cover every transition (cross-fades via the
grid-rows 0fr/1fr technique). Revisit `motion` only if layout transitions
prove janky in practice; `cmdk` remains Phase 7. Each addition would need
its ADR entry regardless.

## 7. Implementation sequence

| Step | Scope | Risk |
| ---- | ----- | ---- |
| R1 | Tokens + primitives: paper canvas, radius map, button tiers, Section/Module/DataTable, kicker demotion | low |
| R2 | Shell + Today: sidebar, header/instrument, timetable, rails | medium |
| R3 | Focus: room, clock scale, finish-blue, planned ruler | low |
| R4 | Planner: week ruler, hour axis, spatial blocks, snap rescheduling | **highest** |
| R5 | Subjects: index/workspace polish, outline de-boxing | low |
| R6 | Dialogs, Settings, empty states, responsive measure pass | medium |
| R7 | Motion pass, focus/a11y sweep, final visual QA | low |

R4 is sequenced late so a slip cannot block the rest; its fallback is the
current list layout with the new styling. Every step ends with gates green
and a live visual check. Nothing in this plan touches the data model,
services, or adds features.
