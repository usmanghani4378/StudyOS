/**
 * Subject service. Owns subjects and their ordering; curriculum nodes
 * live in curriculum.ts. All mutations are transactional and validated
 * by the caller (server actions) before reaching here.
 */

import { asc, eq, inArray } from "drizzle-orm";

import { getDb } from "@/lib/db/client";
import { subjects, topics, type Subject, type SubjectAccent } from "@/lib/db/schema";
import { normalizeSubjectCode } from "@/lib/validation/subjects";
import type { ServiceResult } from "./result";

export interface SubjectProgress {
  units: number;
  topics: number;
  subtopics: number;
  covered: number;
  inProgress: number;
  /** Topics + subtopics — the rollup denominator. */
  total: number;
}

export interface SubjectWithProgress {
  subject: Subject;
  progress: SubjectProgress;
}

function emptyProgress(): SubjectProgress {
  return { units: 0, topics: 0, subtopics: 0, covered: 0, inProgress: 0, total: 0 };
}

/** The subjects index: active and archived lists with honest rollups. */
export function listSubjectsWithProgress(): {
  active: SubjectWithProgress[];
  archived: SubjectWithProgress[];
} {
  const { db } = getDb();

  const allSubjects = db
    .select()
    .from(subjects)
    .orderBy(asc(subjects.position), asc(subjects.createdAt))
    .all();

  const allNodes = db
    .select({
      subjectId: topics.subjectId,
      kind: topics.kind,
      status: topics.status,
    })
    .from(topics)
    .all();

  const progressBySubject = new Map<string, SubjectProgress>();
  for (const node of allNodes) {
    const progress = progressBySubject.get(node.subjectId) ?? emptyProgress();
    if (node.kind === "unit") {
      progress.units += 1;
    } else if (node.kind === "topic") {
      progress.topics += 1;
    } else {
      progress.subtopics += 1;
    }
    if (node.kind !== "unit") {
      progress.total += 1;
      if (node.status === "covered") progress.covered += 1;
      if (node.status === "in_progress") progress.inProgress += 1;
    }
    progressBySubject.set(node.subjectId, progress);
  }

  const active: SubjectWithProgress[] = [];
  const archived: SubjectWithProgress[] = [];
  for (const subject of allSubjects) {
    const entry = { subject, progress: progressBySubject.get(subject.id) ?? emptyProgress() };
    if (subject.status === "archived") {
      archived.push(entry);
    } else {
      active.push(entry);
    }
  }

  return { active, archived };
}

export function getSubjectById(id: string): Subject | null {
  const { db } = getDb();
  return db.select().from(subjects).where(eq(subjects.id, id)).get() ?? null;
}

export async function createSubject(input: {
  code: string;
  title: string;
  accent: SubjectAccent;
}): Promise<ServiceResult<{ id: string }>> {
  const { db } = getDb();

  const code = normalizeSubjectCode(input.code);
  const existing = db.select().from(subjects).where(eq(subjects.code, code)).get();
  if (existing) {
    return { ok: false, error: `Code ${code} is already in use`, field: "code" };
  }

  const last = db
    .select({ position: subjects.position })
    .from(subjects)
    .orderBy(asc(subjects.position))
    .all()
    .at(-1);

  const created = await db
    .insert(subjects)
    .values({
      code,
      title: input.title.trim(),
      accent: input.accent,
      position: (last?.position ?? 0) + 1,
    })
    .returning({ id: subjects.id });

  const id = created[0]?.id;
  if (!id) return { ok: false, error: "The subject could not be created" };
  return { ok: true, data: { id } };
}

export async function updateSubject(
  id: string,
  changes: { code?: string; title?: string; accent?: SubjectAccent; notes?: string },
): Promise<ServiceResult> {
  const { db } = getDb();

  const subject = getSubjectById(id);
  if (!subject) return { ok: false, error: "This subject no longer exists" };

  const next: typeof changes = {};
  if (changes.code !== undefined) next.code = normalizeSubjectCode(changes.code);
  if (changes.title !== undefined) next.title = changes.title.trim();
  if (changes.accent !== undefined) next.accent = changes.accent;
  if (changes.notes !== undefined) next.notes = changes.notes.trim();

  if (next.code && next.code !== subject.code) {
    const clash = db.select().from(subjects).where(eq(subjects.code, next.code)).get();
    if (clash) {
      return { ok: false, error: `Code ${next.code} is already in use`, field: "code" };
    }
  }

  await db.update(subjects).set(next).where(eq(subjects.id, id));
  return { ok: true, data: undefined };
}

export async function setSubjectArchived(id: string, archived: boolean): Promise<ServiceResult> {
  const { db } = getDb();
  if (!getSubjectById(id)) return { ok: false, error: "This subject no longer exists" };
  await db
    .update(subjects)
    .set({ status: archived ? "archived" : "active" })
    .where(eq(subjects.id, id));
  return { ok: true, data: undefined };
}

/** Deleting a subject removes its curriculum with it (cascade). */
export async function deleteSubject(id: string): Promise<ServiceResult> {
  const { db } = getDb();
  const subject = getSubjectById(id);
  if (!subject) return { ok: false, error: "This subject no longer exists" };

  // better-sqlite3 transactions are synchronous by contract.
  db.transaction((tx) => {
    // review_state cascades through topics; sessions/tasks detach via
    // set-null as documented in docs/data-model.md.
    tx.delete(topics).where(eq(topics.subjectId, id)).run();
    tx.delete(subjects).where(eq(subjects.id, id)).run();
  });

  return { ok: true, data: undefined };
}

export async function reorderSubjects(orderedIds: string[]): Promise<ServiceResult> {
  const { db } = getDb();
  db.transaction((tx) => {
    for (const [index, id] of orderedIds.entries()) {
      tx.update(subjects)
        .set({ position: index + 1 })
        .where(eq(subjects.id, id))
        .run();
    }
  });
  return { ok: true, data: undefined };
}

/** Coverage counts for one subject, used by the workspace header. */
export function subjectNodeCounts(id: string): { nodes: number } {
  const { db } = getDb();
  const rows = db
    .select({ id: topics.id })
    .from(topics)
    .where(inArray(topics.subjectId, [id]))
    .all();
  return { nodes: rows.length };
}
