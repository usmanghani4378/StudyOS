# Decision log

Architecture Decision Records, newest last. Each entry: context → decision
→ consequences. A decision may be revisited, but only with a new entry that
supersedes the old one — never by silently diverging.

---

## ADR-001 — Next.js App Router as the application framework

**Context.** Desktop-first local tool; needs routing, nested layouts,
server-side data access, and a first-class TypeScript story. The repo began
empty (initial commit contained only a README), so the stack was chosen
deliberately rather than inherited.

**Decision.** Next.js 15 with the App Router and React 19 server
components as the default rendering mode.

**Consequences.** File-system routing maps cleanly onto the product's
areas; server components read SQLite directly with no API hop. In return we
accept the framework's build-time complexity. Dev server runs webpack (not
Turbopack) for native-module (`better-sqlite3`) stability.

## ADR-002 — Tailwind CSS v4 with CSS-first tokens as the only styling system

**Context.** The product's personality depends on strict visual discipline.
Any path that permits ad-hoc values will eventually produce them.

**Decision.** One styling system: Tailwind v4 with every color, type step,
radius, and shadow defined as `@theme` tokens in `globals.css`. Raw hex or
ad-hoc shadows in components are forbidden by convention and review. No
component library, no CSS-in-JS, no CSS modules.

**Consequences.** The token file is the design system's single source of
truth and the first place a reviewer looks. Adding a value means adding a
token, which forces the "is this necessary" conversation. Dark theming, if
added later, layers a theme class over the same tokens.

## ADR-003 — Local-first SQLite; no backend, no accounts, no network

**Context.** Students' study data is personal; the product must work
offline (exams, libraries, flights); "operating system" implies it holds
real data, not a preview of it.

**Decision.** All data lives in one SQLite file (`data/studyos.db`,
gitignored), accessed through better-sqlite3 and Drizzle ORM. WAL
journaling; foreign keys on. No server beyond Next.js itself; no auth; no
telemetry; fonts self-hosted from npm.

**Consequences.** Zero setup, zero services, fully offline, trivially
backed up (copy one file). Multi-device sync is out of scope; any future
sync must be explicit export/import first. Cloud-shaped features require a
superseding ADR.

## ADR-004 — Drizzle migrations applied lazily at first connection

**Context.** A local app cannot rely on a deployment pipeline running
`migrate` before startup; a forgotten step means a broken app for the
person it exists for.

**Decision.** `getDb()` runs pending migrations exactly once per process,
lazily, at first use. Migrations are still generated, reviewed, and
committed (`drizzle/*.sql`).

**Consequences.** The app is always consistent with its committed schema.
Destructive migrations will surface on app start rather than deploy — so
migration review discipline (and future data-preserving rewrites) matters
more than in a deployed service. This is the right tradeoff for one local
user.

## ADR-005 — Self-hosted variable fonts from npm

**Context.** `next/font/google` downloads at build time and failed in this
environment (network blocked to fonts.googleapis.com); more importantly, a
local-first app should not have a hidden font CDN dependency.

**Decision.** `@fontsource-variable/inter` and
`@fontsource-variable/jetbrains-mono`, imported once in the root layout.

**Consequences.** Builds and runs fully offline; typography is guaranteed
identical everywhere. Font upgrades are npm upgrades, visible in the
lockfile.

## ADR-006 — Author UI primitives in-repo; no shadcn/MUI/Ant

**Context.** The product must not inherit a template's defaults; the ban
list (glassmorphism, big radii, badge spray) is precisely what component
kits encourage.

**Decision.** Primitives (`Panel`, later `Button`, `Field`, `Dialog`...) are
authored in `src/components/ui/` against the token set, starting with the
minimum needed and growing only on demand.

**Consequences.** Slightly more upfront work per primitive; in exchange,
every pixel is intentional and the bundle stays small. Radix-style
headless primitives may be adopted for accessibility-critical behavior
(dialogs, comboboxes) *without* their styling — a future ADR if used.

## ADR-007 — TypeScript 5.9 over 6.x

**Context.** TypeScript 6 introduced stricter side-effect-import checking
(TS2882) that Next 15.5's generated type declarations do not satisfy yet;
`next build` failed on `import "./globals.css"`.

**Decision.** Pin `typescript@~5.9.0` until Next's type plugin supports
TS 6. Re-evaluate on the next major Next upgrade.

**Consequences.** None functional; the pin is recorded in `package.json`
and revisited deliberately, not accidentally.

## ADR-008 — `force-dynamic` across the application segment

**Context.** A measurement tool must never show a stale number. Every page
eventually reads live local data; request cost is microseconds.

**Decision.** `export const dynamic = "force-dynamic"` in the `(app)`
layout; no partial prerendering.

**Consequences.** Every route is server-rendered per request — irrelevant
locally, and it keeps reasoning simple: what you see is what the file says.

## ADR-009 — Navigation as data; pages own their headers

**Context.** The IA (Study / Practice & review / Measure) *is* an
architectural decision and shouldn't be duplicated across shell and pages.

**Decision.** `src/lib/navigation.ts` is the single source: sections,
items, icons, and each area's one-sentence purpose. Pages declare
`<PageHeader item={xNav} />`. No global top bar — chrome stays minimal and
each route states its own intent.

**Consequences.** Adding an area touches one file plus a route folder, and
descriptions stay consistent between the sidebar, headers, and docs.

## ADR-010 — Radix primitives for dialogs, drawers, and popovers

**Context.** Phase 1 needs confirm dialogs, a detail drawer, and row
menus. Focus trapping, aria wiring, Esc/outside-click, and focus restore
are easy to get subtly wrong when hand-rolled; the product direction
explicitly allows accessible-dialog libraries where they create real
value.

**Decision.** `@radix-ui/react-dialog` and `@radix-ui/react-popover`,
unstyled, composed under our own `ui/` primitives (`Dialog`, `Drawer`,
`Popover`) that apply tokens only. No Radix styling system, no themes.

**Consequences.** Accessibility-critical behavior comes battle-tested;
every pixel remains ours. Future menus/comboboxes may adopt the same
pattern via their own ADR entry.

## ADR-011 — dnd-kit for reordering; typedRoutes disabled

**Decision (a).** `@dnd-kit/core` + `sortable` for outline reordering —
it ships the keyboard sensor (Space + arrows), pointer-distance
activation so clicks still work, and transform-based dragging.
Reordering is restricted to sibling groups; cross-group moves go through
the drawer's Location control, which states its consequence.

**Decision (b).** `typedRoutes` is disabled. Next 15.5's generated types
cannot accept dynamic hrefs (`/subjects/${id}` fails inference through
`SafeSlug`), which Phase 1 requires. Static hrefs lose compile-time
checking; routes are covered by the runtime smoke tests instead.
Revisit on the next major Next upgrade.

**Consequences.** Reordering is accessible and cheap; one known tradeoff
accepted below.

## ADR-012 — Zod at every write boundary

**Decision.** All server actions validate input with Zod schemas from
`src/lib/validation/` before calling services; normalizers (e.g. subject
code casing) live beside the schemas and are ALSO applied in the service
so the layer is safe regardless of caller.

**Consequences.** One shape of input validation, reusable messages, and
services that never see malformed data. Services still re-check domain
rules (uniqueness, hierarchy) because those are queries, not types.

## Known tradeoff — notFound() under dynamic layouts returns HTTP 200

`notFound()` in `/subjects/[id]` renders the correct not-found screen
but the response status stays 200, because the dynamic layout shell has
already streamed. Forcing a 404 would require restructuring around a
status code that nothing in a local, no-SEO application consumes. The
content is correct and honest; accepted and documented here.

## ADR-013 — One table for planned blocks and sessions

**Context.** The planner needs planned study blocks; the study engine
needs recorded sessions; planned-vs-actual must be derivable. Two tables
(planned + actual) would need linking, duplication rules, and orphan
handling.

**Decision.** `study_sessions.status` carries the whole lifecycle:
`planned → active ⇄ paused → completed | cancelled`. A planned block IS a
future session; starting it stamps `started_at` on the same row.

**Consequences.** Planned-vs-actual is one row by construction; there is
exactly one session engine and one start path; cancelling keeps evidence
without counting it. A block cannot be re-planned after starting —
reschedule-before-start or start-then-finish.

## ADR-014 — Timestamps are the timer; the server owns them

**Context.** `setInterval` counters corrupt under throttling, sleep, and
refresh — unacceptable for a product whose core record is study time.
Also, dates must be the student's local day.

**Decision.** Elapsed is always computed:
`(paused ? last_paused_at : ended_at ?? now) − started_at − paused_ms`.
Client clocks (Focus, Today, sidebar) are views re-rendered per second
from that formula (`src/lib/study/time.ts`, importable by client and
server). Lifecycle transitions are server actions writing timestamps.
Day boundaries use the server's local clock — correct for a local-first
app where server == the student's machine; a hosted deployment would need
an explicit timezone decision first.

**Consequences.** Refresh, navigation, background throttling, and sleep
cannot corrupt duration; the visible clocks can never disagree. Sub-second
precision is display-only. A session left running overnight keeps
counting — honest, and visible; the student cancels or finishes it.

## ADR-015 — Migration 0002 is hand-corrected

**Context.** drizzle-kit 0.31 generated a table rebuild whose
`INSERT … SELECT` referenced columns that do not exist in the pre-migration
table — it fails on every fresh database. (Its snapshot was correct; only
the SQL was wrong. The rebuild was genuinely required: `started_at` had to
relax NOT NULL for planned blocks.)

**Decision.** 0002's SQL is hand-written: the rebuild selects only
old-table columns; new columns take defaults; a backfill maps ended rows
to `status='completed'`. Verified by applying the full chain to both a
fresh database and the existing dev database.

**Consequences.** Convention updated: generated migrations must be
*applied to a fresh throwaway database* before commit — generation alone
is not proof. Hand-edits remain a last resort, documented in the commit.

## ADR-016 — Academic Ledger foundation (R1)

**Context.** The redesign audit (`docs/redesign/audit-and-plan.md`) found
the product read as a generic dashboard: 53 white box-surfaces, blue as the
default button color (up to 5 filled-blue controls per screen), kicker
overuse, and one-radius-everywhere geometry.

**Decision.** Adopt the Academic Ledger foundation, in `globals.css` and
`ui/` primitives only — no screen redesigns in R1:

- Two grounds: `paper` (warm canvas `#F7F5F0`) and `paper-raised`
  (`#FDFCF9`, modules/overlays/inputs). Two rules: `rule`, `rule-strong`.
- Blue (`accent`) marks links, active state, and selection — never buttons,
  never measurement fills (progress bars are ink).
- Buttons: `primary` = ink-900 filled (rare), `secondary` = paper-raised
  everyday control, `ghost`, `danger`, plus a labeled `IconButton`.
- Structural vocabulary over card stacks: `Section` (rule-separated,
  default), `Module` (reserved enclosure), `DataTable`, `.data-row`,
  `.timetable-row`, `.label-rail`, `.status-dot`, `.num`, `.section-label`
  (default) and `.kicker` (rare). `Panel`/`PanelHeader` are deprecated
  aliases.
- Radius maps to elevation: 0 for lists/timetables/tables, 2px controls,
  6px modules, 8px dialogs (maximum). Shadows for overlays only.
- Full type scale to `3xl`, mono formalized for data via `.num`.
- No new libraries.

**Consequences.** All existing screens received a mechanical token pass
(`bg-white`→`bg-paper-raised`, `border-ink-200/300`→`rule`/`rule-strong`,
canvas→`paper`, sidebar quick-start→ink primary, target bar→ink fill) so
nothing looks half-migrated; composition, spacing, and kicker cleanup
happen per screen in R2–R6. Screens must use the vocabulary — new code
may not reintroduce white boxes, blue buttons, or `Panel`.

## ADR-017 — Planner is a time map; drag stays a slot swap

**Context.** The planner rendered the day as a flat list and the week as
seven bordered cards; time had no geometry, and the R4 brief asked for a
spatial timetable without changing scheduling semantics.

**Decision.** The day is drawn as a sheet: a mono time gutter, hour rules
with half-hour whispers, blocks positioned and sized by actual time and
duration (64px per hour, 40px minimum for legibility, greedy lanes when
blocks overlap), and a now-line established from the server clock and
ticked once a minute inside itself. The week is one continuous ruler with
typographic day columns and 2px proportional marks.

Dragging is unchanged in contract: only the day's planned blocks join the
sortable set, and a drop exchanges two entries of the time-ordered id
list — the existing `reorderDayBlocks` reassigns the day's slots in list
order, so the dragged pair trade times and every other block keeps its
own. Precise time changes remain in the Edit dialog.

This also fixed a real bug: the old sortable set registered every block
(including completed), which the service rejects — reordering on a day
with a completed block always failed with "The day changed".

**Consequences.** `BlockRow` is deleted (planner-owned rendering now);
Today's timetable keeps its own row component until the two are unified
deliberately. Keyboard/precise rescheduling uses the Edit dialog; the
dnd keyboard sensor remains registered but the dialog is the guaranteed
path.

## ADR-018 — Subjects as index + academic outline

**Context.** Subjects rendered as boxed surfaces: a boxed index pane with
rounded selection pills, a workspace header with an accent-colored coverage
bar, and the whole syllabus inside one enclosing rounded container. R5
asked for the Academic Ledger language without touching any behavior.

**Decision.** Subjects is treated as an index plus a document workspace:

- The index is a typographic rail — one line per subject (mono code,
  title, covered/total fraction) separated by hairlines. Selection is ink
  strength plus the subject's own accent marker (2px bar / underline), not
  a filled pill; blue stays out of the index entirely.
- Subject identity is an open header: quiet mono code, dominant title,
  quiet counts, then a single 2px ink coverage rule with the fraction and
  percentage in mono — measurement is ink, never accent color.
- The outline is a document on paper: numbered units (`01`, `02`, mono),
  indented topics and subtopics, hairline separators, quiet `+ add` rows.
  No enclosing box; units are separated by rules, not cards.
- Empty states are editorial sentences with a next action — no dashed or
  filled placeholder boxes.
- Responsive: one component renders a vertical index pane at lg+ and a
  horizontal scrollable code+title rail below it; the workspace measure
  matches Today (880px).

All interaction logic is preserved unchanged: optimistic outline mirror,
per-sibling-group drag reorder with the localStorage collapse key, inline
rename, status popover, node/subject drawers, confirm dialogs, archive,
and the study launcher.

**Consequences.** `AddSubjectForm` became fully controlled (the index owns
its open state so pane and rail share one form). Drawers keep their R1
styling with sentence-case section labels. Subject accent color remains
reserved to the index marker and outline spine.

## ADR-019 — Settings, overlay, and state-surface language

**Context.** After R1–R5 the main screens shared the Academic Ledger,
but Settings still stacked boxed panels, `DeferredView` sat in a
deprecated `Panel`, page headers and several dialogs still used 11px
uppercase kickers, and error/404 surfaces predated the vocabulary.

**Decision.** R6 normalizes the system surfaces:

- Settings is a definition sheet: section rules + sentence-case labels,
  `label → value` rows with a shared 10rem label column (stacked on
  mobile), mono for versions/paths/counts, and in-place editing through
  the same quiet popover Today uses for the daily target. Measure: 720px.
- `Panel`/`PanelHeader` aliases are deleted; the surface vocabulary is
  `Section`/`Module`/`DataTable` only.
- `PageHeader`'s section marker, `DeferredView`'s labels, dialog field
  labels, and error/not-found/404 kickers are all sentence-case
  `section-label`s. Uppercase survives only for subject codes and a
  handful of genuinely micro-metadata spots.
- Overlay interiors: popover items and overlay close buttons use the
  2px control radius; dialog footers stay cancel-ghost / primary-ink /
  danger; the only filled-blue control remains Focus's Finish.
- Error surfaces state the failure, assert data safety when true, show
  the digest as quiet mono, and offer one action.
- Content-width roles are documented (Today 880, Planner 1060, Subjects
  880+300, Focus 560, Settings/Deferred 720).

**Consequences.** No behavior, schema, service, or action changes; all
submission semantics are preserved (the daily target still saves through
`setDailyTargetAction`). Dashed borders that remain (planner half-hour
whispers, cancelled blocks, swap targets) are semantic, not decorative.

## ADR-020 — R7 finishing rules: motion budget, keyboard guarantees, deliberate limits

**Context.** The redesign's final pass audited motion, accessibility,
and the remaining deferrals across all screens.

**Decision.**

- The motion system is closed at three families (clock/tick, state
  cross-fades, completion settle; 150ms ease-out, 500ms measurement
  widths, 1000ms linear ruler) — enumerated in `docs/design-system.md`.
  No motion library; the global `prefers-reduced-motion` kill switch
  covers every animation and transition, rulers and position eases
  included.
- Keyboard guarantees: Focus's Space shortcut ignores modifier keys
  (Ctrl/Cmd/Alt+Space belong to the OS and IMEs — input-source
  switching must never toggle a session); the shell's collapsed icon
  rail names every nav item via `sr-only` (visible labels are
  `aria-hidden` duplicates); precise keyboard rescheduling stays in the
  Planner's Edit dialog.
- Duplicate "Start studying" resolved by weight, not removal: the page
  owns the ink primary, the shell a quiet secondary — both live because
  they answer different questions ("start now" vs "start from
  anywhere").
- Deliberate limits, restated: no keyboard-drag geometry on the Planner
  sheet (ADR-017); the now-line hides outside the sheet's axis range
  rather than clamping to a meaningless edge; very tall planner days
  are not collapsed (needs a designed solution, not a patch).

**Consequences.** The dead `Panel`/`PanelHeader` aliases missed in the
R6 commit are deleted (zero consumers). No business, schema, or service
changes anywhere in R7.

## ADR-021 — Neominimalist dark mandate (supersedes the Academic Ledger surface style)

**Context.** The user formally overturned the light "Academic Ledger"
constraints (R1, ADR-016) and mandated a 2026 "Neominimalist" system:
deep-charcoal canvas, flat fills, 1px borders, a single electric-blue
accent, Geist typography — with a hard ban on gradients, all shadows,
emojis, and template layouts.

**Decision.**

- The token architecture is unchanged — only token *values* moved:
  `paper` #0A0A0B, new `paper-deep` #0D0D0F (shell chrome),
  `paper-raised` #141417, `rule` #242429 / `rule-strong` #3A3A42, the
  ink scale inverted (ink-900 is now near-white text and primary fills),
  accent retuned to electric blue with 700/800 as bright link-text
  stops, semantic 600/700 brightened for dark ground, subject accents
  lifted. One `@theme` block flipped the entire app — the payoff of R1.
- Zero shadows is absolute: the `shadow-overlay` token is deleted;
  overlays (dialog/drawer/popover) elevate by `rule-strong` borders and
  fill contrast.
- Typography: Inter/JetBrains Mono replaced by **Geist Sans + Geist Mono**
  (self-hosted via the `geist` package; no network fonts).
- Composition, vocabulary (Section/Module/DataTable), motion budget
  (ADR-020), and all business logic are untouched.
- Later phases of the mandate (FullCalendar planner, motion progress
  ring, opt-in WebAudio chime, Gemini streaming route) are tracked as
  separate increments; each gets its own review before implementation.

**Consequences.** Screens inherit the dark theme through semantic tokens
without per-screen rewrites. ARIA hardening continues (Focus pause now
declares `aria-keyshortcuts="Space"`). The light theme is recoverable
from git history (8ff67f6) if ever wanted again.


## ADR-022 · 2026-08-31 · Planner becomes a drag-and-drop time grid

**Status.** Accepted (Phase 2 of the 2026 mandate).

**Context.** The planner was a column of day sheets plus a week ruler:
reading the week meant scrolling, and rescheduling a block meant
opening the dialog and retyping a time. The mandate asked for a real
calendar surface mapped strictly onto the existing session engine.

**Decision.** Adopt `@fullcalendar/react` (timegrid + interaction,
pinned 6.1.21) in a `ssr:false` client wrapper, `PlannerCalendar`.

- *Drag* reschedules a planned block through the existing
  `updateBlockAction` `{id, scheduledAt}` — a direct datetime change,
  deliberately not a slot-swap; *resize* writes `plannedMinutes`
  clamped to 5–480. A rejected action reverts the visual move; the
  calendar then refetches the visible range via `readBlocksAction`.
- Only `planned` blocks are editable (enforced in the service, not the
  UI): active/paused/completed/cancelled render as read-only evidence.
- Slot select prefills the create dialog; block click opens the edit
  dialog. The URL `?date=` seeds `initialDate`; navigation afterward
  is client-side and range-refetched.
- `readWeekPlannedMinutes` and the week-ruler/day-sheet components
  are deleted; `readBlocksInRange` replaces them.
- Theming is CSS variables only, scoped under `.studyos-calendar`
  (globals.css): no FullCalendar default shadows or blue chrome.

Same increment: the Focus/Today running instrument gained a flat
circular progress ring (Framer Motion, ink stroke on a hairline track,
same 1s linear budget, reduced-motion freeze) shown only when a
planned duration exists; and session completion gained an opt-in
WebAudio chime (two sine partials, 180ms fade-in, ~1.25s decay,
preference in localStorage, zero assets/dependencies).

**Consequences.** The planner engine is untouched — every mutation is
an existing service action with existing guards, so the calendar is a
view, not a second source of truth. FullCalendar adds ~100kB to the
planner route only (dynamic import). The chime and ring ship dark-flat
and silent by default.


## ADR-023 · 2026-08-31 · The tutor: streaming Gemini behind an inert default

**Status.** Accepted (Phase 3, final increment of the 2026 mandate).

**Context.** The mandate authorized one AI surface: a streaming tutor
for the questions study materials cannot answer — physics derivations,
mathematics limits, Python behavior — on the student's own Google API
key. StudyOS is otherwise local-only; that posture had to survive.

**Decision.** Install `ai` + `@ai-sdk/react` + `@google/genai` and ship
`/tutor` over `POST /api/chat`.

- *Composition.* `@google/genai` (2.x) has no Vercel-AI-SDK provider
  bridge, so the route streams Google's chunks through the SDK's
  official `createUIMessageStream` / `createUIMessageStreamResponse`
  (`start` -> `text-delta*` -> `finish`) instead of a custom
  `LanguageModel` adapter or hand-rolled SSE. `useChat` consumes that
  protocol natively; only text parts exist.
- *Inert by default.* No `GEMINI_API_KEY` -> the route answers 503 and
  `/tutor` renders three setup steps instead of a composer. The key
  never reaches the client. Model defaults to `gemini-2.5-flash`,
  overridable via `GEMINI_MODEL`.
- *Local-first preserved.* Conversations live in page memory only — no
  table, no session, no persistence; leaving the page ends them. The
  route validates input (zod, text parts only, last 24 turns, 8k
  chars/part) and has no database access at all.
- *Voice.* A system prompt fixes the tutor as a board-exam coach
  (FBISE HSSC-II ICS): numbered steps before results, rules named,
  syllabus honesty, unicode math and fenced code only — the surface
  deliberately renders no markdown emphasis.
- *Privacy copy.* Settings and `/tutor` now state the one exception in
  plain words: tutor questions travel to Google's Gemini API under the
  student's key; everything else stays in the local SQLite file.

**Consequences.** The dependency budget grows by three packages, all
exercised (protocol, client hook, model transport). A future KaTeX
pass could render real math if the answers outgrow unicode; that needs
its own question first. The engine, schema, and services are
untouched.