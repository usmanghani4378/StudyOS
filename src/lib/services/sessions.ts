/**
 * The study-session engine. ONE table, ONE lifecycle, every entry point
 * converges here (docs/flows/study-sessions.md):
 *
 *   planned --start--> active <--> paused --finish--> completed
 *      \                                   --> cancelled (also from planned)
 *
 * Timestamps are the source of truth for duration; the client only
 * displays a computed value. All time math is centralized in
 * elapsedMsOf() so Today, Focus, Subjects, and the planner can never
 * disagree about how long a session was.
 */

import { and, asc, desc, eq, gte, inArray, isNotNull, lt, lte, ne } from "drizzle-orm";

import { getDb } from "@/lib/db/client";
import {
  reviewState,
  studySessions,
  subjects,
  tasks,
  topics,
  type SessionDifficulty,
  type SessionStatus,
  type StudySession,
  type Subject,
} from "@/lib/db/schema";
import { addDays, endOfDay, startOfDay, startOfWeek } from "@/lib/dates";
import { elapsedMsOf, type ElapsedSource } from "@/lib/study/time";
import type { ServiceResult } from "./result";

/* ---- Core time math (pure, client-safe — see lib/study/time.ts) ---------- */

export { elapsedMsOf };
export type { ElapsedSource };

/** Completed duration; 0 unless the session is completed. */
export function completedDurationMs(session: StudySession): number {
  return session.status === "completed" ? elapsedMsOf(session) : 0;
}

/* ---- Read shapes ------------------------------------------------------------ */

export interface SessionView {
  session: StudySession;
  subject: { id: string; code: string; title: string; accent: Subject["accent"] } | null;
  topic: { id: string; title: string } | null;
  task: { id: string; title: string } | null;
  elapsedMs: number;
}

interface JoinedRow {
  session: StudySession;
  subject: { id: string; code: string; title: string; accent: Subject["accent"] } | null;
  topic: { id: string; title: string } | null;
  task: { id: string; title: string } | null;
}

function baseQuery() {
  const { db } = getDb();
  return db
    .select({
      session: studySessions,
      subject: {
        id: subjects.id,
        code: subjects.code,
        title: subjects.title,
        accent: subjects.accent,
      },
      topic: { id: topics.id, title: topics.title },
      task: { id: tasks.id, title: tasks.title },
    })
    .from(studySessions)
    .leftJoin(subjects, eq(studySessions.subjectId, subjects.id))
    .leftJoin(topics, eq(studySessions.topicId, topics.id))
    .leftJoin(tasks, eq(studySessions.taskId, tasks.id));
}

function toView(row: JoinedRow): SessionView {
  return {
    session: row.session,
    subject: row.subject?.id ? row.subject : null,
    topic: row.topic?.id ? row.topic : null,
    task: row.task?.id ? row.task : null,
    elapsedMs: elapsedMsOf(row.session),
  };
}

/** The single active or paused session, if any. */
export function getActiveSession(): SessionView | null {
  const row = baseQuery()
    .where(inArray(studySessions.status, ["active", "paused"]))
    .orderBy(desc(studySessions.startedAt))
    .get();
  return row ? toView(row) : null;
}

export interface StartOptions {
  subjects: { id: string; code: string; title: string }[];
  topics: { id: string; title: string; subjectId: string; unitTitle: string | null }[];
  tasks: { id: string; title: string; subjectId: string | null }[];
}

/** Everything the start dialog needs, in one read. */
export function readStartOptions(): StartOptions {
  const { db } = getDb();

  const subjectRows = db
    .select({ id: subjects.id, code: subjects.code, title: subjects.title })
    .from(subjects)
    .where(eq(subjects.status, "active"))
    .orderBy(asc(subjects.position))
    .all();

  const topicRows = db
    .select({
      id: topics.id,
      title: topics.title,
      subjectId: topics.subjectId,
      parentId: topics.parentId,
    })
    .from(topics)
    .where(ne(topics.kind, "unit"))
    .all();
  const unitTitles = new Map(
    db
      .select({ id: topics.id, title: topics.title })
      .from(topics)
      .where(eq(topics.kind, "unit"))
      .all()
      .map((unit) => [unit.id, unit.title]),
  );

  const taskRows = db
    .select({ id: tasks.id, title: tasks.title, subjectId: tasks.subjectId })
    .from(tasks)
    .where(inArray(tasks.status, ["planned", "active"]))
    .orderBy(asc(tasks.dueAt))
    .all();

  return {
    subjects: subjectRows,
    topics: topicRows.map((topic) => ({
      id: topic.id,
      title: topic.title,
      subjectId: topic.subjectId,
      unitTitle: topic.parentId ? (unitTitles.get(topic.parentId) ?? null) : null,
    })),
    tasks: taskRows,
  };
}

/* ---- Lifecycle mutations ------------------------------------------------------ */

export interface StartSessionInput {
  subjectId: string;
  topicId?: string | null;
  taskId?: string | null;
  plannedMinutes?: number | null;
  objective?: string | null;
  /** Start an existing planned block instead of creating a new row. */
  blockId?: string | null;
}

export async function startSession(
  input: StartSessionInput,
): Promise<ServiceResult<{ id: string }>> {
  const { db } = getDb();

  const active = getActiveSession();
  if (active) {
    return {
      ok: false,
      error: `A session is already running (${active.subject?.code ?? "study"}) — finish or cancel it first`,
    };
  }

  const subject = db.select().from(subjects).where(eq(subjects.id, input.subjectId)).get();
  if (!subject || subject.status !== "active") {
    return { ok: false, error: "Choose an active subject", field: "subjectId" };
  }

  if (input.topicId) {
    const topic = db.select().from(topics).where(eq(topics.id, input.topicId)).get();
    if (!topic || topic.subjectId !== input.subjectId || topic.kind === "unit") {
      return { ok: false, error: "That topic does not belong to this subject", field: "topicId" };
    }
  }

  if (input.taskId) {
    const task = db.select().from(tasks).where(eq(tasks.id, input.taskId)).get();
    if (!task || task.status === "done" || task.status === "dropped") {
      return { ok: false, error: "That task is already closed", field: "taskId" };
    }
  }

  const now = new Date();

  if (input.blockId) {
    const block = db.select().from(studySessions).where(eq(studySessions.id, input.blockId)).get();
    if (!block || block.status !== "planned") {
      return { ok: false, error: "That block is no longer startable" };
    }
    await db
      .update(studySessions)
      .set({
        status: "active",
        startedAt: now,
        lastPausedAt: null,
        topicId: input.topicId ?? block.topicId,
        taskId: input.taskId ?? block.taskId,
        objective: input.objective ?? block.objective,
      })
      .where(eq(studySessions.id, block.id));
    return { ok: true, data: { id: block.id } };
  }

  const created = await db
    .insert(studySessions)
    .values({
      subjectId: input.subjectId,
      topicId: input.topicId ?? null,
      taskId: input.taskId ?? null,
      status: "active",
      startedAt: now,
      plannedMinutes: input.plannedMinutes ?? null,
      objective: input.objective?.trim() || null,
    })
    .returning({ id: studySessions.id });

  const id = created[0]?.id;
  if (!id) return { ok: false, error: "The session could not be started" };
  return { ok: true, data: { id } };
}

export async function pauseSession(id: string): Promise<ServiceResult> {
  const { db } = getDb();
  const session = db.select().from(studySessions).where(eq(studySessions.id, id)).get();
  if (!session) return { ok: false, error: "This session no longer exists" };
  if (session.status !== "active") {
    return { ok: false, error: "Only a running session can be paused" };
  }
  await db
    .update(studySessions)
    .set({ status: "paused", lastPausedAt: new Date() })
    .where(eq(studySessions.id, id));
  return { ok: true, data: undefined };
}

export async function resumeSession(id: string): Promise<ServiceResult> {
  const { db } = getDb();
  const session = db.select().from(studySessions).where(eq(studySessions.id, id)).get();
  if (!session) return { ok: false, error: "This session no longer exists" };
  if (session.status !== "paused") {
    return { ok: false, error: "Only a paused session can be resumed" };
  }
  const now = new Date();
  const pausedFor = session.lastPausedAt ? now.getTime() - session.lastPausedAt.getTime() : 0;
  await db
    .update(studySessions)
    .set({
      status: "active",
      pausedMs: session.pausedMs + Math.max(0, pausedFor),
      lastPausedAt: null,
    })
    .where(eq(studySessions.id, id));
  return { ok: true, data: undefined };
}

export interface FinishReflection {
  notes?: string;
  understanding?: number | null;
  confidence?: number | null;
  difficulty?: SessionDifficulty | null;
  needsRevision?: boolean;
  mistake?: string;
  completeTask?: boolean;
}

export interface FinishResult {
  durationMs: number;
  taskCompleted: boolean;
}

export async function finishSession(
  id: string,
  reflection: FinishReflection = {},
): Promise<ServiceResult<FinishResult>> {
  const { db } = getDb();
  const session = db.select().from(studySessions).where(eq(studySessions.id, id)).get();
  if (!session) return { ok: false, error: "This session no longer exists" };
  if (session.status !== "active" && session.status !== "paused") {
    return { ok: false, error: "This session is not running" };
  }

  const now = new Date();

  // Fold the final pause into pausedMs so elapsedMsOf lands on `now`.
  let pausedMs = session.pausedMs;
  if (session.status === "paused" && session.lastPausedAt) {
    pausedMs += Math.max(0, now.getTime() - session.lastPausedAt.getTime());
  }

  await db
    .update(studySessions)
    .set({
      status: "completed",
      endedAt: now,
      pausedMs,
      lastPausedAt: null,
      notes: reflection.notes?.trim() || null,
      understanding: reflection.understanding ?? null,
      confidence: reflection.confidence ?? null,
      difficulty: reflection.difficulty ?? null,
      needsRevision: reflection.needsRevision ? true : null,
      mistake: reflection.mistake?.trim() || null,
    })
    .where(eq(studySessions.id, id));

  let taskCompleted = false;
  if (reflection.completeTask && session.taskId) {
    const task = db.select().from(tasks).where(eq(tasks.id, session.taskId)).get();
    if (task && task.status !== "done" && task.status !== "dropped") {
      await db.update(tasks).set({ status: "done", completedAt: now }).where(eq(tasks.id, task.id));
      taskCompleted = true;
    }
  }

  // "Needs revision" seeds the revision state for the topic (Phase 5 owns
  // the scheduler; the flag is honest evidence stored now).
  if (reflection.needsRevision && session.topicId) {
    await seedReviewState(session.topicId);
  }

  const durationMs = Math.max(
    0,
    now.getTime() - (session.startedAt?.getTime() ?? now.getTime()) - pausedMs,
  );

  return { ok: true, data: { durationMs, taskCompleted } };
}

async function seedReviewState(topicId: string): Promise<void> {
  const { db } = getDb();
  const existing = db.select().from(reviewState).where(eq(reviewState.topicId, topicId)).get();
  if (existing) return;
  await db.insert(reviewState).values({
    topicId,
    stage: "learning",
    // Revisit tomorrow: Phase 5 replaces this with real scheduling.
    dueAt: addDays(new Date(), 1),
  });
}

export async function cancelSession(id: string): Promise<ServiceResult> {
  const { db } = getDb();
  const session = db.select().from(studySessions).where(eq(studySessions.id, id)).get();
  if (!session) return { ok: false, error: "This session no longer exists" };
  if (session.status === "completed" || session.status === "cancelled") {
    return { ok: false, error: "This session is already closed" };
  }

  const now = new Date();
  let pausedMs = session.pausedMs;
  if (session.status === "paused" && session.lastPausedAt) {
    pausedMs += Math.max(0, now.getTime() - session.lastPausedAt.getTime());
  }

  await db
    .update(studySessions)
    .set({
      status: "cancelled",
      endedAt: session.startedAt ? now : null,
      pausedMs,
      lastPausedAt: null,
    })
    .where(eq(studySessions.id, id));
  return { ok: true, data: undefined };
}

/* ---- Planned blocks ------------------------------------------------------------ */

export async function createBlock(input: {
  subjectId: string;
  topicId?: string | null;
  taskId?: string | null;
  scheduledAt: Date;
  plannedMinutes: number | null;
  objective?: string | null;
}): Promise<ServiceResult<{ id: string }>> {
  const { db } = getDb();

  const subject = db.select().from(subjects).where(eq(subjects.id, input.subjectId)).get();
  if (!subject || subject.status !== "active") {
    return { ok: false, error: "Choose an active subject", field: "subjectId" };
  }
  if (input.topicId) {
    const topic = db.select().from(topics).where(eq(topics.id, input.topicId)).get();
    if (!topic || topic.subjectId !== input.subjectId || topic.kind === "unit") {
      return { ok: false, error: "That topic does not belong to this subject" };
    }
  }

  const created = await db
    .insert(studySessions)
    .values({
      subjectId: input.subjectId,
      topicId: input.topicId ?? null,
      taskId: input.taskId ?? null,
      status: "planned",
      scheduledAt: input.scheduledAt,
      plannedMinutes: input.plannedMinutes,
      objective: input.objective?.trim() || null,
    })
    .returning({ id: studySessions.id });

  const id = created[0]?.id;
  if (!id) return { ok: false, error: "The block could not be created" };
  return { ok: true, data: { id } };
}

export async function updateBlock(
  id: string,
  changes: {
    scheduledAt?: Date;
    plannedMinutes?: number | null;
    topicId?: string | null;
    objective?: string | null;
  },
): Promise<ServiceResult> {
  const { db } = getDb();
  const block = db.select().from(studySessions).where(eq(studySessions.id, id)).get();
  if (!block) return { ok: false, error: "This block no longer exists" };
  if (block.status !== "planned") {
    return { ok: false, error: "Only planned blocks can be edited" };
  }
  if (changes.topicId) {
    const topic = db.select().from(topics).where(eq(topics.id, changes.topicId)).get();
    if (!topic || topic.subjectId !== block.subjectId || topic.kind === "unit") {
      return { ok: false, error: "That topic does not belong to this subject" };
    }
  }
  await db.update(studySessions).set(changes).where(eq(studySessions.id, id));
  return { ok: true, data: undefined };
}

export async function deleteBlock(id: string): Promise<ServiceResult> {
  const { db } = getDb();
  const block = db.select().from(studySessions).where(eq(studySessions.id, id)).get();
  if (!block) return { ok: false, error: "This block no longer exists" };
  if (block.status !== "planned") {
    return {
      ok: false,
      error: "Only planned blocks can be deleted — completed sessions are evidence",
    };
  }
  await db.delete(studySessions).where(eq(studySessions.id, id));
  return { ok: true, data: undefined };
}

/**
 * Drag-to-reorder within a day: the day's existing time slots are kept and
 * re-assigned in the new order. Duration and context move with the block.
 */
export async function reorderDayBlocks(day: Date, orderedIds: string[]): Promise<ServiceResult> {
  const { db } = getDb();
  const dayStart = startOfDay(day);
  const dayEnd = endOfDay(day);

  const blocks = await db
    .select()
    .from(studySessions)
    .where(
      and(
        eq(studySessions.status, "planned"),
        gte(studySessions.scheduledAt, dayStart),
        lte(studySessions.scheduledAt, dayEnd),
      ),
    )
    .orderBy(asc(studySessions.scheduledAt));

  if (blocks.length !== orderedIds.length) {
    return { ok: false, error: "The day changed; refresh and try again" };
  }
  const byId = new Map(blocks.map((block) => [block.id, block]));
  for (const id of orderedIds) {
    if (!byId.has(id)) {
      return { ok: false, error: "The day changed; refresh and try again" };
    }
  }

  const slots = blocks.map((block) => block.scheduledAt!.getTime());
  db.transaction((tx) => {
    orderedIds.forEach((id, index) => {
      const slot = slots[index];
      if (slot !== undefined) {
        tx.update(studySessions)
          .set({ scheduledAt: new Date(slot) })
          .where(eq(studySessions.id, id))
          .run();
      }
    });
  });
  return { ok: true, data: undefined };
}

/* ---- Aggregates ----------------------------------------------------------------- */

export interface BlockView {
  id: string;
  status: SessionStatus;
  scheduledAt: Date;
  plannedMinutes: number | null;
  objective: string | null;
  subject: { id: string; code: string; title: string; accent: Subject["accent"] } | null;
  topic: { id: string; title: string } | null;
  task: { id: string; title: string } | null;
  /** For completed blocks: what actually happened. */
  actualMs: number | null;
}

function toBlockView(row: JoinedRow): BlockView {
  const { session } = row;
  return {
    id: session.id,
    status: session.status,
    scheduledAt: session.scheduledAt ?? new Date(),
    plannedMinutes: session.plannedMinutes,
    objective: session.objective,
    subject: row.subject?.id ? row.subject : null,
    topic: row.topic?.id ? row.topic : null,
    task: row.task?.id ? row.task : null,
    actualMs: session.status === "completed" ? elapsedMsOf(session) : null,
  };
}

/** Blocks for one local day, chronological — planned, running, done, cancelled. */
export function readDayBlocks(day: Date): BlockView[] {
  return baseQuery()
    .where(
      and(
        gte(studySessions.scheduledAt, startOfDay(day)),
        lte(studySessions.scheduledAt, endOfDay(day)),
      ),
    )
    .orderBy(asc(studySessions.scheduledAt))
    .all()
    .map(toBlockView);
}

/** Completed-study milliseconds per local day for one week (Monday-first). */
export function readWeekDailyMs(weekOf: Date): number[] {
  const { db } = getDb();
  const monday = startOfWeek(weekOf);
  const rows = db
    .select()
    .from(studySessions)
    .where(
      and(
        eq(studySessions.status, "completed"),
        gte(studySessions.startedAt, monday),
        lt(studySessions.startedAt, addDays(monday, 7)),
      ),
    )
    .all();
  const totals = Array.from({ length: 7 }, () => 0);
  for (const session of rows) {
    if (!session.startedAt) continue;
    const offset = Math.floor(
      (startOfDay(session.startedAt).getTime() - monday.getTime()) / 86_400_000,
    );
    if (offset >= 0 && offset < 7) {
      totals[offset] = (totals[offset] ?? 0) + elapsedMsOf(session);
    }
  }
  return totals;
}

/** Planned minutes per day for a week (Monday-first), for the week strip. */
export function readWeekPlannedMinutes(weekOf: Date): number[] {
  const { db } = getDb();
  const rows = db
    .select({
      scheduledAt: studySessions.scheduledAt,
      plannedMinutes: studySessions.plannedMinutes,
    })
    .from(studySessions)
    .where(
      and(
        eq(studySessions.status, "planned"),
        gte(studySessions.scheduledAt, startOfWeek(weekOf)),
        lt(studySessions.scheduledAt, addDays(startOfWeek(weekOf), 7)),
      ),
    )
    .all();
  const totals = Array.from({ length: 7 }, () => 0);
  const monday = startOfWeek(weekOf);
  for (const row of rows) {
    if (!row.scheduledAt) continue;
    const offset = Math.floor(
      (startOfDay(row.scheduledAt).getTime() - monday.getTime()) / 86_400_000,
    );
    if (offset >= 0 && offset < 7) {
      totals[offset] = (totals[offset] ?? 0) + (row.plannedMinutes ?? 0);
    }
  }
  return totals;
}

export interface TodayOverview {
  targetMinutes: number;
  active: SessionView | null;
  /** Completed sessions that started today (any completion state today). */
  todaySessions: SessionView[];
  todayMs: number;
  weekMs: number;
  bySubject: {
    subject: { id: string; code: string; title: string; accent: Subject["accent"] };
    ms: number;
  }[];
  blocksToday: BlockView[];
  nextBlock: BlockView | null;
  /** Planned blocks before today that were never started. */
  missedBlocks: BlockView[];
  revisionDueCount: number;
}

export function readTodayOverview(targetMinutes: number): TodayOverview {
  const { db } = getDb();
  const now = new Date();
  const dayStart = startOfDay(now);

  const completedToday = baseQuery()
    .where(and(eq(studySessions.status, "completed"), gte(studySessions.startedAt, dayStart)))
    .orderBy(desc(studySessions.startedAt))
    .all()
    .map(toView);

  const weekRows = baseQuery()
    .where(
      and(eq(studySessions.status, "completed"), gte(studySessions.startedAt, startOfWeek(now))),
    )
    .all()
    .map(toView);

  const bySubjectMap = new Map<
    string,
    { subject: NonNullable<SessionView["subject"]>; ms: number }
  >();
  let weekMs = 0;
  for (const view of weekRows) {
    weekMs += view.elapsedMs;
    if (view.subject) {
      const entry = bySubjectMap.get(view.subject.id) ?? { subject: view.subject, ms: 0 };
      entry.ms += view.elapsedMs;
      bySubjectMap.set(view.subject.id, entry);
    }
  }

  const blocksToday = readDayBlocks(now);
  const nextBlock =
    blocksToday.find(
      (block) => block.status === "planned" && block.scheduledAt.getTime() >= now.getTime(),
    ) ?? null;

  const missedRows = baseQuery()
    .where(
      and(
        eq(studySessions.status, "planned"),
        lt(studySessions.scheduledAt, dayStart),
        isNotNull(studySessions.scheduledAt),
      ),
    )
    .orderBy(asc(studySessions.scheduledAt))
    .limit(5)
    .all()
    .map(toBlockView);

  const revisionDue = db
    .select({ id: reviewState.id })
    .from(reviewState)
    .where(lte(reviewState.dueAt, now))
    .all();

  return {
    targetMinutes,
    active: getActiveSession(),
    todaySessions: completedToday,
    todayMs: completedToday.reduce((sum, view) => sum + view.elapsedMs, 0),
    weekMs,
    bySubject: [...bySubjectMap.values()].sort((a, b) => b.ms - a.ms),
    blocksToday,
    nextBlock,
    missedBlocks: missedRows,
    revisionDueCount: revisionDue.length,
  };
}

export interface SubjectStudyStats {
  totalMs: number;
  sessionsCount: number;
  lastAt: Date | null;
  byTopic: Map<string, { title: string; ms: number; count: number }>;
}

/** Study evidence for a subject, and per-topic breakdown. */
export function readSubjectStudyStats(subjectId: string): SubjectStudyStats {
  const rows = baseQuery()
    .where(and(eq(studySessions.status, "completed"), eq(studySessions.subjectId, subjectId)))
    .orderBy(desc(studySessions.startedAt))
    .all()
    .map(toView);

  const stats: SubjectStudyStats = {
    totalMs: 0,
    sessionsCount: rows.length,
    lastAt: rows[0]?.session.startedAt ?? null,
    byTopic: new Map(),
  };
  for (const view of rows) {
    stats.totalMs += view.elapsedMs;
    if (view.topic) {
      const entry = stats.byTopic.get(view.topic.id) ?? {
        title: view.topic.title,
        ms: 0,
        count: 0,
      };
      entry.ms += view.elapsedMs;
      entry.count += 1;
      stats.byTopic.set(view.topic.id, entry);
    }
  }
  return stats;
}

/** Recorded work for one topic — powers the node drawer's honest section. */
export function readTopicStudy(topicId: string): {
  sessionsCount: number;
  totalMs: number;
  lastAt: Date | null;
} {
  const { db } = getDb();
  const rows = db
    .select({ session: studySessions })
    .from(studySessions)
    .where(and(eq(studySessions.status, "completed"), eq(studySessions.topicId, topicId)))
    .all();
  let totalMs = 0;
  let lastAt: Date | null = null;
  for (const row of rows) {
    totalMs += elapsedMsOf(row.session);
    if (!lastAt || (row.session.startedAt && row.session.startedAt > lastAt)) {
      lastAt = row.session.startedAt;
    }
  }
  return { sessionsCount: rows.length, totalMs, lastAt };
}

/** Sessions list for the subject workspace (recent first). */
export function readSubjectSessions(subjectId: string, limit = 10): SessionView[] {
  return baseQuery()
    .where(and(eq(studySessions.subjectId, subjectId), ne(studySessions.status, "planned")))
    .orderBy(desc(studySessions.startedAt))
    .limit(limit)
    .all()
    .map(toView);
}
