# Design system

StudyOS is designed, not decorated. The visual language is **academic**:
paper neutrals, ink blue, hairline rules, tight radii, tabular numerals.
It should read like a well-set document that happens to be interactive.

## Principles

1. **Typography carries hierarchy.** Size, weight, and color do the work
   that decoration does elsewhere. If a layout needs a shadow to make
   sense, the hierarchy is wrong.
2. **Calm over urgency.** No red badge counts, no streak flames, no
   motivational copy. The product respects the student's attention.
3. **Surfaces are paper.** Panels are white with a 1px border on an ink-25
   canvas. Elevation exists only for overlays (one shadow token).
4. **One accent.** Ink blue (`accent-600`) marks interactivity and active
   state. Semantic colors report state and nothing else.
5. **Numbers are data, not theater.** Aligned tabular numerals, honest
   units, no giant meaningless statistics. Every number answers a question.
6. **Dense but breathable.** Desktop-first: 13–14px UI text, an 8px base
   rhythm inside panels, and one deliberate content measure (`max-w-[68ch]`).

## Tokens

All tokens live in `src/app/globals.css` under `@theme`. **Raw hex values,
ad-hoc radii, and ad-hoc shadows in components are forbidden** — extend the
token set instead. Tailwind v4 exposes each token as a utility
(`bg-ink-25`, `text-2xs`, `rounded-md`, ...).

### Color — ink (warm paper neutrals)

| Token     | Value     | Use                                    |
| --------- | --------- | -------------------------------------- |
| `ink-25`  | `#FAFAF9` | App canvas                             |
| `ink-50`  | `#F5F4F2` | Subtle fills, hover ground             |
| `ink-100` | `#EBEAE7` | Hover fills, row separators            |
| `ink-200` | `#DFDDDA` | Hairline borders (the default border)  |
| `ink-300` | `#C8C5C0` | Strong rules, disabled borders         |
| `ink-400` | `#A8A49E` | List markers, quiet glyphs             |
| `ink-500` | `#85817A` | Tertiary text, kickers (11px labels)   |
| `ink-600` | `#6B6761` | Secondary text (AA on ink-25 at 13px+) |
| `ink-700` | `#55524D` | Body emphasis, panel titles            |
| `ink-800` | `#3E3C39` | Purpose statements                     |
| `ink-900` | `#2A2926` | Primary text values                    |
| `ink-950` | `#1C1B19` | Headings, active nav                   |

### Color — accent (ink blue, the only interactive hue)

`accent-600` (`#3A5C8E`, 6.8:1 on white) is the interactive default;
`accent-700` for hover/pressed; `accent-100` for selection ground.
Accent marks: links, active nav marker + icon, focus ring, selection.

### Color — semantic (state only)

| Family    | Text/border | Ground    | Meaning                        |
| --------- | ----------- | --------- | ------------------------------ |
| success   | `600/700`   | `50/100`  | Confirmed, connected, on track |
| warning   | `600/700`   | `50/100`  | Due soon, at risk              |
| danger    | `600/700`   | `50/100`  | Overdue, failed, data error    |

Never use semantic color decoratively. Never color a number red without a
threshold that justifies it.

### Typography

- Sans: **Inter Variable** (UI). Mono: **JetBrains Mono Variable**
  (identifiers, paths, versions, timestamps, aligned data).
- Scale (line heights tuned per step in tokens):
  `2xs 11` kickers/meta · `xs 12` dense tables · `sm 14` **UI default** ·
  `base 15` reading · `lg 17` emphasis · `xl 20` page titles ·
  `2xl 24` document-level only.
- Headings: `tracking-tight` (built into h1–h4 base styles), weight 600.
- Kickers: 11px, uppercase, `tracking-[0.08em]`, `ink-500`.
- All aligned numerals use the `.tnum` utility — no exceptions in tables.

### Subject accents (fixed five)

`subject-slate #626C78` · `subject-blue #46689E` · `subject-green #55795C`
· `subject-plum #7C5F8A` · `subject-rust #A2663F`

Muted, academic, never combined. A subject's accent appears in exactly
three places: the index marker square, the active-row marker, and the
workspace coverage bar fill. Rows, text, and panels stay neutral.

### Declared progress (status colors)

Topic status reuses semantic tokens because it *is* state: not started =
`ink-300` dot, in progress = `warning-600`, covered = `success-600`.
Always a dot + label, never color alone.

### Motion

150ms ease-out, appear/disappear only (drawers, dialogs, popovers, drag
transform), plus a global `prefers-reduced-motion` kill switch in
`globals.css`. Hover never animates; nothing entrances.

### Radius and shadow

- Radius: `sm 4` controls inside panels · `md 6` **panels and controls
  default** · `lg 8` absolute maximum, rare.
- Shadow: `shadow-overlay` only for menus, popovers, dialogs. Panels never
  cast shadows.

### Spacing and layout

- Sidebar: fixed 248px. Content: `max-w-[960px]`, `px-8 py-10`.
- Panel padding: `p-6` standard, `px-5 py-3` rows.
- Vertical rhythm between page blocks: `space-y-6`.

## Composition varies by screen

Consistency lives in tokens, typography, and control behavior — not in
identical layouts. Today is an action list; Subjects is a split view with
a living outline; Focus will be full-screen minimal. The shell imposes
nothing; each screen earns its own composition.

## Iconography

- lucide-react, 16px in navigation and inline text, `strokeWidth={1.75}`,
  `aria-hidden` when decorative.
- Icons aid scanning; they never replace labels. No icon-only buttons
  without an accessible name. Never emoji, in any surface, including
  empty states and notifications.

## Interaction

- One focus treatment globally: 2px `accent-600` outline, 2px offset.
- Hover states change color (`hover:bg-ink-100`); nothing scales, lifts,
  or animates on hover.
- Motion budget: opacity/color transitions ≤ 150ms only. No entrance
  animations, no parallax, no confetti. (Reduced-motion respect is implied
  by near-zero motion, but any future animation must check
  `prefers-reduced-motion`.)

## Language

- Sentence case everywhere. No exclamation marks. No "Welcome back".
- Empty states state what will live here and what it depends on — they
  never fake data.
- Dates: `Saturday 30 August 2026` (long, local). Durations: `1 h 25 m`.
  Percentages: `68%` with `.tnum`.

## Explicitly banned

Gradient fills · glassmorphism · glow · blobs · decorative shadows ·
rounded > 8px · emoji · motivational copy · vanity statistics · badge
spray · rainbow charts · AI-illustration aesthetics · stock imagery ·
copied SaaS layouts · entrance animations.
