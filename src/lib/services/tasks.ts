/**
 * Task service — light by design. Tasks are planning currency; sessions
 * are evidence. A task links to a session via taskId and can be closed by
 * finishing its session (see finishSession).
 */

import { and, asc, desc, eq, inArray, isNotNull, lte, or, gte } from "drizzle-orm";

import { getDb } from "@/lib/db/client";
import { tasks, topics, subjects, type Task } from "@/lib/db/schema";
import { endOfDay, startOfDay } from "@/lib/dates";
import type { ServiceResult } from "./result";

export interface TaskView {
  task: Task;
  subject: { id: string; code: string; title: string } | null;
  topic: { id: string; title: string } | null;
  overdue: boolean;
  dueToday: boolean;
}

function toView(task: Task, today = new Date()): TaskView {
  const { db } = getDb();
  const subject = task.subjectId
    ? (db
        .select({ id: subjects.id, code: subjects.code, title: subjects.title })
        .from(subjects)
        .where(eq(subjects.id, task.subjectId))
        .get() ?? null)
    : null;
  const topic = task.topicId
    ? (db
        .select({ id: topics.id, title: topics.title })
        .from(topics)
        .where(eq(topics.id, task.topicId))
        .get() ?? null)
    : null;
  return {
    task,
    subject,
    topic,
    overdue: task.dueAt ? task.dueAt.getTime() < startOfDay(today).getTime() : false,
    dueToday: task.dueAt ? task.dueAt.getTime() <= endOfDay(today).getTime() : false,
  };
}

/** Open tasks that are due today or overdue, then undated open tasks. */
export function readTodayTasks(): {
  due: TaskView[];
  undated: TaskView[];
  completedToday: TaskView[];
} {
  const { db } = getDb();
  const now = new Date();

  const open = db
    .select()
    .from(tasks)
    .where(inArray(tasks.status, ["planned", "active"]))
    .orderBy(asc(tasks.dueAt), desc(tasks.createdAt))
    .all()
    .map((task) => toView(task, now));

  const completedToday = db
    .select()
    .from(tasks)
    .where(and(eq(tasks.status, "done"), gte(tasks.completedAt, startOfDay(now))))
    .orderBy(desc(tasks.completedAt))
    .limit(5)
    .all()
    .map((task) => toView(task, now));

  return {
    due: open.filter(
      (view) => view.task.dueAt !== null && view.task.dueAt.getTime() <= endOfDay(now).getTime(),
    ),
    undated: open.filter((view) => view.task.dueAt === null).slice(0, 5),
    completedToday,
  };
}

/** Open tasks due on (or before) a given day — planner side column. */
export function readTasksForDay(day: Date): TaskView[] {
  const { db } = getDb();
  return db
    .select()
    .from(tasks)
    .where(
      and(
        inArray(tasks.status, ["planned", "active"]),
        isNotNull(tasks.dueAt),
        lte(tasks.dueAt, endOfDay(day)),
        or(gte(tasks.dueAt, startOfDay(day)), eq(tasks.status, "planned")),
      ),
    )
    .orderBy(asc(tasks.dueAt))
    .all()
    .map((task) => toView(task, day));
}

export async function createTask(input: {
  title: string;
  subjectId?: string | null;
  topicId?: string | null;
  dueAt?: Date | null;
}): Promise<ServiceResult<{ id: string }>> {
  const { db } = getDb();
  const created = await db
    .insert(tasks)
    .values({
      title: input.title.trim(),
      subjectId: input.subjectId ?? null,
      topicId: input.topicId ?? null,
      dueAt: input.dueAt ?? null,
      kind: "study",
    })
    .returning({ id: tasks.id });
  const id = created[0]?.id;
  if (!id) return { ok: false, error: "The task could not be created" };
  return { ok: true, data: { id } };
}

export async function setTaskDone(id: string, done: boolean): Promise<ServiceResult> {
  const { db } = getDb();
  const task = db.select().from(tasks).where(eq(tasks.id, id)).get();
  if (!task) return { ok: false, error: "This task no longer exists" };
  await db
    .update(tasks)
    .set({
      status: done ? "done" : "planned",
      completedAt: done ? new Date() : null,
    })
    .where(eq(tasks.id, id));
  return { ok: true, data: undefined };
}
