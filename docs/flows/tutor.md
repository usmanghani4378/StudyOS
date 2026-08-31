# Flow — Tutor (Phase 3 of the 2026 mandate)

Written before implementation. The tutor is the one place StudyOS talks
to the outside: a streaming Gemini surface for the moments the syllabus
materials cannot answer — a derivation that will not resolve, a limit
that behaves strangely, a Python result that makes no sense.

## Primary questions

| Surface          | Question                                        |
| ---------------- | ----------------------------------------------- |
| Tutor            | What am I stuck on?                             |
| Tutor (empty)    | How do I ask a good question?                   |
| Tutor (inert)    | Why is this off, and what turns it on?          |

## Shape

```
/tutor (server component)
  ├─ configured? ── no ──→ TutorSetup: honest steps + privacy line
  └─ yes ──→ TutorPanel (client, useChat)
                 ├─ POST /api/chat  (DefaultChatTransport)
                 └─ streams text parts as they arrive
```

- One conversation per page load, in memory. Nothing is written to
  SQLite, no session, no account: leaving the page ends it. This is
  deliberate — the tutor is a whiteboard, not a record.
- The engine (planner, sessions, subjects) is untouched. The tutor has
  no database access at all.

## Server route (`src/app/api/chat/route.ts`)

- Inert by default: without `GEMINI_API_KEY` the route answers `503`
  with a plain message, and the page renders setup steps instead of a
  composer. No key ever reaches the client.
- Body is validated (zod): `messages` with text parts only, capped at
  the last 24 turns and 8,000 characters per message. Non-text parts
  are dropped.
- `@google/genai` streams `generateContentStream`; chunks are piped
  into the official AI SDK UI-message stream (`createUIMessageStream`)
  as `start` → `text-start` → `text-delta*` → `text-end` → `finish`,
  served by `createUIMessageStreamResponse`. No hand-rolled SSE.
- Model: `GEMINI_MODEL` env override, default `gemini-2.5-flash`
  (stable; preview model ids churn).

## Tutor voice (system prompt)

Exam coach for FBISE HSSC-II (ICS): step-by-step derivations before
results, board-style marking conventions, honest "this is beyond the
syllabus" over bluffing. Plain text and unicode math — the surface
renders no markdown emphasis — with fenced blocks for code only.

## Privacy

Everything else in StudyOS stays local. The tutor sends exactly what
is typed (plus the running conversation) to Google's Gemini API and
receives the stream back; it is opt-in by configuration. Settings and
the tutor surface both state this in plain words.

## Deliberately not built (yet)

Math rendering (KaTeX), conversation history, tutor context from the
subjects database, streaming into Focus Mode. Each needs its own
question before it earns a dependency or a schema change.
