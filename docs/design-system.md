# Design system

StudyOS is designed, not decorated. The visual language is the **Academic
Ledger**: a warm paper field, typography and hairline rules as the primary
hierarchy, ink-filled primary actions, and blue reserved for links, active
state, and selection. It should read like a well-set document that happens
to be interactive — never like a SaaS dashboard.

This file documents the R1 foundation (`globals.css` + `ui/` primitives).
Screens migrate onto it round by round (see `docs/redesign/audit-and-plan.md`).

## Principles

1. **Typography carries hierarchy.** Size, weight, and color do the work
   that decoration does elsewhere. If a layout needs a shadow to make
   sense, the hierarchy is wrong.
2. **The page is a document, not a card stack.** The default way to lay
   out a page is rule-separated `Section`s on the paper field. Enclosure
   (`Module`) is reserved for genuinely important modules and overlays.
3. **Calm over urgency.** No red badge counts, no streak flames, no
   motivational copy. The product respects the student's attention.
4. **Ink acts; blue points.** Primary actions are ink-filled. Blue
   (`accent`) marks links, active state, and selection — it is never the
   default color of a button or control.
5. **Numbers are data, not theater.** Aligned tabular numerals in mono
   (`.num`), honest units, no giant meaningless statistics. Every number
   answers a question.
6. **Dense but breathable.** Desktop-first: 12–14px UI text, deliberate
   rhythm, and one deliberate content measure.

## Tokens

All tokens live in `src/app/globals.css` under `@theme`. **Raw hex values,
ad-hoc radii, and ad-hoc shadows in components are forbidden** — extend the
token set instead. Tailwind v4 exposes each token as a utility
(`bg-paper`, `border-rule`, `text-2xs`, `rounded-xs`, ...).

### Surfaces — the paper system

| Token          | Value     | Use                                                |
| -------------- | --------- | -------------------------------------------------- |
| `paper`        | `#F7F5F0` | App canvas — warm near-white, never gray           |
| `paper-raised` | `#FDFCF9` | Enclosed modules, overlays, inputs                 |
| `rule`         | `#E3E0D9` | Hairline borders, section rules, dividers          |
| `rule-strong`  | `#C9C5BC` | Control borders, hover borders, strong dividers    |

Two grounds, two rules — nothing else. A module reads as raised because it
is brighter than the canvas and edged with `rule`, not because it floats.

### Color — ink (text and quiet fills)

| Token     | Value     | Use                                    |
| --------- | --------- | -------------------------------------- |
| `ink-50`  | `#F5F4F2` | Subtle fills, hover ground             |
| `ink-100` | `#EBEAE7` | Hover fills                            |
| `ink-200` | `#DFDDDA` | Legacy hairlines (migrating to `rule`) |
| `ink-300` | `#C8C5C0` | Legacy strong rules (→ `rule-strong`)  |
| `ink-400` | `#A8A49E` | List markers, quiet glyphs             |
| `ink-500` | `#85817A` | Tertiary text, micro labels            |
| `ink-600` | `#6B6761` | Secondary text (AA on paper at 13px+)  |
| `ink-700` | `#55524D` | Body emphasis                          |
| `ink-800` | `#3E3C39` | Purpose statements, button text        |
| `ink-900` | `#2A2926` | Headings, **primary action fill**      |
| `ink-950` | `#1C1B19` | Strongest text                         |

### Color — accent (ink blue: links, active, selection)

`accent-600` (`#3A5C8E`) marks: links, the active nav marker and icon,
text selection (`accent-100` ground), and the focus ring. It is **not** an
interactive default and **not** a measurement color — progress fills are
ink. One sanctioned exception, in place since R3: Focus Mode's Finish
button (`Button variant="accent"`) is the product's single filled-blue
control.

### Color — semantic (state only)

| Family    | Text/border | Ground    | Meaning                        |
| --------- | ----------- | --------- | ------------------------------ |
| success   | `600/700`   | `50/100`  | Confirmed, on track, target met |
| warning   | `600/700`   | `50/100`  | Due soon, at risk, in progress |
| danger    | `600/700`   | `50/100`  | Overdue, failed, destructive   |

Never use semantic color decoratively. Never color a number red without a
threshold that justifies it.

### Subject accents (fixed five)

`subject-slate #626C78` · `subject-blue #46689E` · `subject-green #55795C`
· `subject-plum #7C5F8A` · `subject-rust #A2663F`

Muted, academic, never combined. A subject's accent appears in exactly
three places: the index marker (the square, the selected bar, the rail
underline), the outline block spine, and the planner sheet's block spine.
Rows, text, and panels stay neutral — coverage and progress measurement
is always ink, never a subject accent.

### Typography

- Sans: **Inter Variable** (UI). Mono: **JetBrains Mono Variable** for
  data — times, durations, dates, codes, measurements, timer values —
  via the `.num` utility (mono + tabular numerals). `.tnum` keeps prose
  numerals aligned without switching family.
- Scale (line heights tuned per step in tokens):
  `2xs 11` micro labels (rare) · `xs 12` dense data, `section-label` ·
  `sm 14` **UI default** · `base 15` reading · `lg 17` emphasis ·
  `xl 20` page titles · `2xl 24` document-level · `3xl 30` display
  register — one per screen at most.
- Headings: `tracking-tight` (built into h1–h4 base styles), weight 600.
- Labels: the default label is `.section-label` — 12px medium, sentence
  case. `.kicker` (11px uppercase, tracked) is **rare**: module headers
  and dense metadata only. Screens still carrying screen-level kicker
  spam migrate in their redesign rounds.

### Radius, shadow, motion

- Radius maps to elevation: `0` list rows, tables, rails (square on
  purpose) · `xs 2` buttons, inputs, chips · `sm 4` nested controls ·
  `md 6` modules and popovers · `lg 8` dialogs — the absolute maximum.
  Round (`rounded-full`) belongs to status dots only.
- Shadow: `shadow-overlay` only for dialogs, drawers, popovers. Document
  surfaces use rules, never shadows.
- Motion: 150ms ease-out for state changes, plus the global
  `prefers-reduced-motion` kill switch (every animation and transition,
  including rulers and position eases). Hover changes color only. The
  whole motion system is three families:
  1. **Clock/tick** — Focus's elapsed clock and its planned-duration
     ruler (width interpolates with the 1s tick; 1000ms linear).
  2. **State cross-fades** — idle↔running↔paused swaps (opacity/color
     ≤150ms; the Focus room and Today instrument fade in on mount),
     500ms width eases on measurement rules (Today's target line,
     Subjects coverage), and the Planner sheet's blocks easing 150ms
     to their slot after a swap.
  3. **Completion settle** — the reflection replaces the room with one
     150ms fade; nothing bounces, scales, or slides in.

## Structural vocabulary (rules, not boxes)

Declared in `globals.css` and `ui/panel.tsx`:

| Class / component | Purpose                                                    |
| ----------------- | ---------------------------------------------------------- |
| `Section`         | Rule-separated region on the paper field — the default     |
| `Module`          | Enclosure for important content: raised, ruled, 6px        |
| `DataTable`       | Square dense rows divided by hairlines                     |
| `.section-rule`   | Hairline that separates sections                           |
| `.data-row`       | Dense flex row; siblings self-divide with a hairline       |
| `.timetable-row`  | Grid row: mono time cell against a hairline spine          |
| `.label-rail`     | Ledger spine: 8rem label column beside flowing content     |
| `.status-dot`     | 6px dot — the only round geometry                          |
| `.num`            | The data voice (mono + tabular)                            |
| `.section-label`  | 12px medium sentence-case label                            |
| `.kicker`         | 11px uppercase micro label — rare                          |

`Panel` / `PanelHeader` remain as deprecated aliases over `Module` until
every screen has migrated; do not use them in new code.

## Settings and state surfaces (R6)

- **Settings are definition tables**: section rule + `section-label`,
  then rows of `label → value (+ quiet control)`. Values carry the
  weight (`font-medium`); mono (`.num`) for versions, paths, counts.
  No card per setting; a Save action appears only where a value is
  being changed, as a small secondary control.
- **Empty states** are editorial sentences with the next action —
  `section-label` context line, one sentence of truth, one quiet
  action. Never dashed boxes or placeholder art.
- **Error states** say what broke, that data is safe (when true), and
  offer exactly one useful action. Danger color marks the indicator
  and destructive controls only — never a red panel.
- **Deferred areas** state purpose, scope, and the questions they will
  answer, then point at the roadmap — honest about being unbuilt,
  without faking content.

## Buttons (`ui/button.tsx`)

| Variant     | Treatment                                | Use                                    |
| ----------- | ---------------------------------------- | -------------------------------------- |
| `primary`   | ink-900 filled, paper text               | The strongest action; rare             |
| `secondary` | paper-raised, rule border                | The everyday control                   |
| `ghost`     | text-only, hover ink-100 ground          | Tertiary actions in dense rows         |
| `danger`    | danger-600 filled                        | Destructive; always confirmed          |
| `accent`    | accent-600 filled                        | Focus's Finish only — nowhere else     |
| `IconButton`| quiet icon square, mandatory `label`     | Named utility actions                  |

Hierarchy rules: one ink-filled primary per region. **The page owns the
primary Start action; the shell carries a quiet secondary Start** for
when the student is elsewhere in the app — different weight, different
context, so they never compete. No two identical filled buttons side by
side. All buttons: 2px radius, color-only hover.

## Content-width roles

Widths are deliberate, not uniform:

| Surface   | Measure      | Why                                            |
| --------- | ------------ | ---------------------------------------------- |
| Today     | `880px`      | Ledger column: one reading line of sections    |
| Planner   | `1060px`     | Spatial sheet + due rail need horizontal room  |
| Subjects  | `880px` + 300px index pane | Document workspace beside its index |
| Focus     | `560px`      | Isolated room; one instrument, nothing beside  |
| Settings  | `720px`      | Definition measure: label, value, control      |
| Deferred  | `720px`      | Same readable measure as Settings              |

## Composition varies by screen

Consistency lives in tokens, typography, and control behavior — not in
identical layouts. Today is an action list; Subjects is a split view with
a living outline; Focus is a full-screen room. The shell imposes nothing;
each screen earns its own composition.

## Iconography

- lucide-react, 16px in navigation and inline text, `strokeWidth={1.75}`,
  `aria-hidden` when decorative.
- Icons aid scanning; they never replace labels. No icon-only buttons
  without an accessible name. Never emoji, in any surface, including
  empty states and notifications.

## Interaction

- One focus treatment globally: 2px `accent-600` outline, 2px offset.
- Hover states change color; nothing scales, lifts, or animates on hover.
- Row-scoped controls (Start buttons, drag handles, row menus) use the
  `.hover-reveal` class: hidden until row hover/focus on pointer devices,
  always visible on touch (`hover: none`).
- Keyboard-first: every control reachable and operable by keyboard.

## Language

- Sentence case everywhere. No exclamation marks. No "Welcome back".
- Empty states state what will live here, what it depends on, and offer
  the next action — they never fake data.
- Dates: `Saturday 30 August 2026` (long, local). Durations: `1 h 25 m`.
  Percentages: `68%` with `.tnum`.

## Explicitly banned

Gradient fills · glassmorphism · glow · blobs · decorative shadows ·
rounded > 8px · card-per-section layouts · emoji · motivational copy ·
vanity statistics · badge spray · rainbow charts · AI-illustration
aesthetics · stock imagery · copied SaaS layouts · entrance animations ·
blue as the default button color.
