# Design system

StudyOS is designed, not decorated. The visual language (2026 mandate,
ADR-021) is **Neominimalist**: a deep-charcoal canvas, flat surfaces
defined by solid 1px borders and distinct fills, one electric-blue
accent, and Geist typography. It should read like a precise instrument
— never a decorated SaaS template. (The prior light "Academic Ledger"
theme is preserved in git history at `8ff67f6`.)

## Principles

1. **Typography carries hierarchy.** Size, weight, and color do the work
   that decoration does elsewhere.
2. **Flat surfaces, borders, fills.** Elevation is indicated by border
   strength and background-fill contrast — never by shadow, blur, or
   gradient. Modules are enclosures reserved for genuinely important
   content and overlays.
3. **Calm over urgency.** No red badge counts, no streaks, no
   motivational copy.
4. **Ink acts; blue points.** Primary actions are ink-filled (near-white
   on dark). Electric blue marks links, active state, selection, and
   the single sanctioned Focus Finish control — never a default button.
5. **Numbers are data, not theater.** Mono (`.num`) + tabular numerals
   for times, durations, codes, measurements. Every number answers a
   question.
6. **Dense but breathable.** Desktop-first: 12–14px UI text, deliberate
   rhythm, one deliberate measure per surface.

## Tokens

All tokens live in `src/app/globals.css` under `@theme`. **Raw hex
values, ad-hoc radii, and ad-hoc shadows in components are forbidden.**

### Surfaces — flat fills and rules

| Token          | Value     | Use                                        |
| -------------- | --------- | ------------------------------------------ |
| `paper`        | `#0A0A0B` | App canvas — near-black charcoal           |
| `paper-deep`   | `#0D0D0F` | Shell chrome (sidebar) — one step sunken   |
| `paper-raised` | `#141417` | Modules, overlays, inputs — one fill up    |
| `rule`         | `#242429` | Hairline borders, section rules, dividers  |
| `rule-strong`  | `#3A3A42` | Control borders, overlay elevation borders |

**Zero shadows anywhere.** Overlays elevate by `rule-strong` borders
and their raised fill. (The `shadow-overlay` token is deleted.)

### Color — ink (text and quiet fills, inverted for dark)

`ink-25 #0C0C0E` · `ink-50 #17171B` (hover ground) · `ink-100 #1E1E23`
(hover fills) · `ink-200 #28282E` · `ink-300 #4A4A54` · `ink-400 #6E6E7A`
(quiet glyphs) · `ink-500 #8B8B97` (tertiary text) · `ink-600 #A6A6B0`
(secondary) · `ink-700 #C7C7CF` (body emphasis) · `ink-800 #E3E3E8` ·
`ink-900 #F2F2F4` (**primary text and primary-action fills**) ·
`ink-950 #FAFAFB`.

On dark ground, an ink-filled primary is a near-white button with
near-black text — the sharpest element on screen.

### Color — accent (electric blue: links, active, selection)

`50 #0E1B33` · `100 #152848` (selection ground) · `200 #24406E` ·
`300 #3B6FD4` · `400 #4F86F0` (input focus) · `500 #3D7BFD` (focus
ring) · `600 #2F6FEB` (fills: Focus Finish, active marker, now-line) ·
`700 #7FAAF9` (link text — bright on dark) · `800 #A3C4FB` (link
hover) · `900 #C9DBFD` · `950 #EAF1FE`.

Note: stops 700/800 are *brighter* than 600 — on dark ground the higher
stops serve as text. Not an interactive default, not a measurement
color (progress fills are ink).

### Color — semantic (state only)

success `50 #10261A / 100 #14301F / 600 #3BB26B / 700 #71C97F` ·
warning `50 #2A2110 / 100 #382D14 / 600 #C8951C / 700 #E0B443` ·
danger `50 #2C1313 / 100 #3A1818 / 600 #E5484D / 700 #F2A0A3`.
600 = fills/dots, 700 = text on dark ground. Never decorative.

### Subject accents (fixed five, lifted for dark ground)

`subject-slate #8E9BAE` · `subject-blue #6EA8F7` · `subject-green
#82C293` · `subject-plum #B99BCB` · `subject-rust #DBA379`. Appear
only as the index marker, the outline/sheet block spine — never large
fills, never combined.

### Typography

- **Geist Sans** (UI) and **Geist Mono** (data via `.num`), self-hosted
  through the `geist` package — no network fonts.
- Scale: `2xs 11` rare micro · `xs 12` `section-label`/dense data ·
  `sm 14` UI default · `base 15` reading · `lg 17` emphasis · `xl 20`
  page titles · `2xl 24` document · `3xl 30` display (Focus clock uses
  a display-level `clamp`).
- Labels: `.section-label` (12px, sentence case) is the default;
  `.kicker` (11px uppercase) is rare. Uppercase survives only for
  subject codes and CODE inputs.

### Radius

Maps to elevation: `0` lists/timetables/tables · `xs 2` controls ·
`sm 4` nested controls · `md 6` modules/popovers · `lg 8` dialogs
(maximum). Round belongs to status dots only.

## Structural vocabulary

`Section` (rule-separated, default) · `Module` (reserved enclosure) ·
`DataTable` · `.section-rule` · `.data-row` · `.timetable-row` ·
`.label-rail` · `.status-dot` · `.num` · `.section-label` · `.kicker` ·
`.hover-reveal` (row-scoped controls; always visible on touch).

## Buttons (`ui/button.tsx`)

`primary` ink-filled (rare, one per region) · `secondary` raised fill +
rule border (everyday) · `ghost` text-only · `danger` destructive
confirmations · `accent` Focus's Finish only · `IconButton` with
mandatory `label`. 2px radius, color-only hover. The page owns the
primary Start action; the shell carries a quiet secondary Start.

## Settings and state surfaces

- Settings are definition tables (section rule, label/value rows,
  shared 10rem label column, mono for versions/paths/counts).
- Empty states: editorial sentence + next action — never dashed boxes.
- Error states: what broke, data safety when true, one action; danger
  color for indicators/destructives only.
- Deferred areas state purpose/scope/questions and point at the roadmap.

## Content-width roles

Today `880px` · Planner full-bleed calendar + 260px due rail · Subjects
`880px` + 300px index · Focus `560px` · Tutor `720px` ·
Settings/Deferred `720px`.

## Tutor

A transcript, not a chat app: rule-separated turns with section-label
speakers (You / Tutor), no bubbles, no avatars. Answers are plain
paragraph text (whitespace-pre-wrap, unicode math) with mono fenced
code blocks on `paper-raised`. The composer is a bare textarea — Enter
asks, Shift+Enter breaks a line — sticky to the viewport floor on
`paper`, with a Stop control while streaming. Empty states offer real
first questions; unconfigured renders numbered setup steps.

## Calendar (Planner)

FullCalendar time-grid themed flat via the `.studyos-calendar` scope:
transparent page background, `rule` grid lines, ink toolbar buttons
(raised fill, `rule-strong` border, no native shadows), mono tabular
hour labels, 2px accent now-line, square-edged 1px-border events.
Planned blocks carry a subject-accent border on `paper-raised`;
running/paused use accent tints; completed/cancelled use ink evidence
greys. Only planned blocks are editable (drag, resize, click).

## Motion

Closed three-family budget (150ms ease-out; 500ms measurement widths;
1000ms linear ruler) — clock/tick, state cross-fades, completion
settle. The Focus pause ring (Framer Motion SVG stroke) joins the
1000ms linear family: it advances on the same 1s budget as the ruler
and freezes instantly under `prefers-reduced-motion`. Global kill
switch covers every animation and transition. Hover changes color
only.

## Iconography

lucide-react, 16px nav/inline, `strokeWidth={1.75}`, `aria-hidden` when
decorative, no icon-only controls without names. Never emoji.

## Interaction

One focus treatment globally (2px `accent-500` outline, 2px offset).
Hover changes color; nothing scales or lifts. Keyboard-first: every
control reachable and operable (Focus pause declares
`aria-keyshortcuts="Space"`; the Space handler ignores Ctrl/Cmd/Alt so
OS/IME shortcuts are never hijacked).

## Language

Sentence case everywhere; no exclamation marks; honest empty states;
dates `Saturday 30 August 2026`; durations `1 h 25 m`.

## Explicitly banned

Gradients · all box/drop shadows · glassmorphism/blur · glow · blobs ·
rounded > 8px · card-per-section layouts · emoji · motivational copy ·
vanity statistics · badge spray · AI-illustration aesthetics · stock
imagery · copied SaaS layouts · entrance animations · blue as the
default button color.
