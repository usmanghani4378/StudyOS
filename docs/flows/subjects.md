# Flow — Subjects & Curriculum Tree (Phase 1)

Written before implementation, per the product-direction reset. This
document defines what Phase 1 must feel like; code is judged against it.

## Primary questions

| Surface            | Question                                  |
| ------------------ | ----------------------------------------- |
| Subjects index     | What am I studying, and where do I stand? |
| Subject workspace  | Where am I in this subject?               |
| Topic drawer       | What is this topic, in context?           |

If an element does not serve those questions it does not ship in Phase 1.

## The golden flow

```
Create subject → add units → add topics (+ subtopics)
  → organize (reorder, move, rename inline)
  → mark status as study progresses
  → open a topic → see academic context
  → (later phases) start studying from here
```

Every step must be reachable in one action from where the student already
is: creation happens inline where the thing will live (no modal round-trips
for routine structure work), and every mutation is confirmed by its
consequence on screen (rollups, coverage, ordering) without a page reload.

## Composition (screens differ on purpose)

- **Subjects index** — split view. Left: dense subject index (never a
  card grid, never colored tiles). Right: the selected subject's
  workspace, or guidance when nothing is selected.
- **Subject workspace** — an outline. Units as numbered group headers
  with rollups; topics and subtopics as rows. This is a document that
  happens to be alive, not an admin table.
- **Topic drawer** — contextual right drawer for one topic: status,
  syllabus reference, notes, location (move), and honest slots for the
  work later phases will record.

Consistency comes from tokens, typography, and control behavior — not from
repeating one layout.

## Interaction inventory

| Intent                 | Mechanism                                              |
| ---------------------- | ------------------------------------------------------ |
| Create subject         | Inline form in the index footer                        |
| Add unit / topic       | Quiet "+ Add …" row at the end of its group            |
| Rename (any node)      | Click the title → inline edit; Enter saves, Esc cancels|
| Open topic context     | Click the row marker (or menu) → drawer                |
| Set status             | Status chip → small menu of three states               |
| Reorder within a level | Drag handle; keyboard: focus handle, Space, arrows     |
| Move across levels     | "Location" control in the drawer                       |
| Edit subject           | Drawer from the workspace header (code, accent, notes) |
| Archive / delete       | Subject drawer, with consequences stated in a confirm  |
| Delete node            | Row menu, confirm states descendant count              |

## Status model (Phase 1's real progress data)

`not started → in progress → covered` — set by the student, rolled up
honestly:

- topic/subtopic rows show their own status;
- units show `4/9 covered · 2 in progress`;
- the subject header and index show whole-subject coverage.

This is *declared* progress. Later phases add *measured* progress
(sessions, reviews, practice) alongside it — never replacing it silently.

## State matrix

| State            | Treatment                                                              |
| ---------------- | ---------------------------------------------------------------------- |
| No subjects      | Index explains the 3-step setup; creation is one action away           |
| Subject, no units| Outline offers the first unit; no empty furniture elsewhere            |
| Unit, no topics  | Quiet "+ Add topic" row                                                |
| Topic, no work   | Drawer says "No study sessions, reviews, or practice recorded yet"     |
| Mutating         | The affected row quiets + spinner; controls disabled; no layout shift  |
| Invalid input    | Inline field error; form stays open with the user's text               |
| Action failure   | Inline error beside the trigger; retryable                             |
| Route failure    | Unknown subject id → not-found; render failure → retry panel           |
| Repeated use     | Add forms stay open on Enter+Shift? (No — Enter creates, form closes,  |
|                  | next "+ Add" is one click; Enter again reopens. Verify this feels fast)|

## Data consequences

Every write goes client → server action (Zod) → service (transaction) →
SQLite, then `revalidatePath`. Status, rename, move, reorder, and delete
each update: the outline, unit rollups, subject header coverage, and the
index pane — one action, all views consistent.

## Keyboard map (Phase 1 scope)

- `Enter` submits; `Esc` cancels — every inline form and drawer.
- Drag handles reorder with `Space` + arrow keys (dnd-kit keyboard sensor).
- Focus is visible everywhere (global focus ring); drawers trap and
  restore focus (Radix).
- The command palette (⌘K) is Phase 7; actions are already named exports
  so it can bind to them later.

## Reusable components identified

`Button` (variants), `Dialog`, `Drawer`, `Popover` (Radix, styled with
tokens only), `ConfirmDialog`, `InlineTextForm` (rename/create), 
`StatusControl`, `EmptyGuidance`. Feature-local: `SubjectIndex`,
`SubjectWorkspaceHeader`, `CurriculumOutline`, `OutlineRow`, `TopicDrawer`,
`SubjectDrawer`.

## Non-goals for Phase 1

No study sessions, no timers, no analytics, no review scheduling, no fake
versions of any of them. Those land with their phases; Phase 1 leaves
honest slots, not decorative placeholders.
