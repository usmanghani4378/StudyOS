/**
 * Curriculum service: the unit → topic → subtopic tree for one subject,
 * plus every mutation the outline supports. Hierarchy rules are enforced
 * here, in one place:
 *
 *   unit      no parent
 *   topic     parent must be a unit in the same subject
 *   subtopic  parent must be a topic in the same subject
 *
 * Reordering happens within one sibling group; moving across groups is an
 * explicit reparent that re-validates the rules above. Positions are
 * sequential within a group (1..n) and re-normalized after mutations.
 */

import { and, asc, eq, inArray, isNull, max } from "drizzle-orm";

import { getDb } from "@/lib/db/client";
import { topics, type CurriculumKind, type Subject, type TopicStatus } from "@/lib/db/schema";
import type { ServiceResult } from "./result";

/* ---- Read shapes --------------------------------------------------------- */

export interface OutlineLeaf {
  id: string;
  kind: "topic" | "subtopic";
  title: string;
  syllabusRef: string | null;
  status: TopicStatus;
  notes: string | null;
}

export interface OutlineTopic extends OutlineLeaf {
  subtopics: OutlineLeaf[];
}

export interface OutlineUnit {
  id: string;
  title: string;
  syllabusRef: string | null;
  notes: string | null;
  topics: OutlineTopic[];
  /** Rollups over descendant topics + subtopics. */
  total: number;
  covered: number;
  inProgress: number;
}

export interface WorkspaceTotals {
  units: number;
  topics: number;
  subtopics: number;
  /** Topics + subtopics — the coverage denominator. */
  total: number;
  covered: number;
  inProgress: number;
}

export interface SubjectWorkspace {
  subject: Subject;
  units: OutlineUnit[];
  totals: WorkspaceTotals;
}

/* ---- Tree assembly ------------------------------------------------------- */

export function getSubjectWorkspace(subject: Subject): SubjectWorkspace {
  const { db } = getDb();

  const nodes = db
    .select()
    .from(topics)
    .where(eq(topics.subjectId, subject.id))
    .orderBy(asc(topics.position), asc(topics.createdAt))
    .all();

  const byParent = new Map<string | null, typeof nodes>();
  for (const node of nodes) {
    const group = byParent.get(node.parentId) ?? [];
    group.push(node);
    byParent.set(node.parentId, group);
  }

  const totals: WorkspaceTotals = {
    units: 0,
    topics: 0,
    subtopics: 0,
    total: 0,
    covered: 0,
    inProgress: 0,
  };

  const units: OutlineUnit[] = (byParent.get(null) ?? [])
    .filter((node) => node.kind === "unit")
    .map((unit) => {
      const unitTopics: OutlineTopic[] = (byParent.get(unit.id) ?? []).map((topic) => {
        const subtopics: OutlineLeaf[] = (byParent.get(topic.id) ?? []).map((leaf) => ({
          id: leaf.id,
          kind: "subtopic" as const,
          title: leaf.title,
          syllabusRef: leaf.syllabusRef,
          status: leaf.status,
          notes: leaf.notes,
        }));

        const coveredLeaves = subtopics.filter((leaf) => leaf.status === "covered").length;
        const activeLeaves = subtopics.filter((leaf) => leaf.status === "in_progress").length;

        totals.topics += 1;
        totals.subtopics += subtopics.length;
        totals.total += 1 + subtopics.length;
        if (topic.status === "covered") totals.covered += 1;
        if (topic.status === "in_progress") totals.inProgress += 1;
        totals.covered += coveredLeaves;
        totals.inProgress += activeLeaves;

        return {
          id: topic.id,
          kind: "topic" as const,
          title: topic.title,
          syllabusRef: topic.syllabusRef,
          status: topic.status,
          notes: topic.notes,
          subtopics,
        };
      });

      totals.units += 1;

      const covered =
        unitTopics.reduce((sum, t) => sum + (t.status === "covered" ? 1 : 0), 0) +
        unitTopics.reduce(
          (sum, t) => sum + t.subtopics.filter((s) => s.status === "covered").length,
          0,
        );
      const inProgress =
        unitTopics.reduce((sum, t) => sum + (t.status === "in_progress" ? 1 : 0), 0) +
        unitTopics.reduce(
          (sum, t) => sum + t.subtopics.filter((s) => s.status === "in_progress").length,
          0,
        );

      return {
        id: unit.id,
        title: unit.title,
        syllabusRef: unit.syllabusRef,
        notes: unit.notes,
        topics: unitTopics,
        total: unitTopics.reduce((sum, t) => sum + 1 + t.subtopics.length, 0),
        covered,
        inProgress,
      };
    });

  return { subject, units, totals };
}

/* ---- Helpers -------------------------------------------------------------- */

interface NodeRow {
  id: string;
  subjectId: string;
  parentId: string | null;
  kind: CurriculumKind;
  title: string;
}

function findNode(id: string): NodeRow | null {
  const { db } = getDb();
  return (
    db
      .select({
        id: topics.id,
        subjectId: topics.subjectId,
        parentId: topics.parentId,
        kind: topics.kind,
        title: topics.title,
      })
      .from(topics)
      .where(eq(topics.id, id))
      .get() ?? null
  );
}

function expectedParentKind(kind: CurriculumKind): "none" | "unit" | "topic" {
  switch (kind) {
    case "unit":
      return "none";
    case "topic":
      return "unit";
    case "subtopic":
      return "topic";
  }
}

/** The where-clause for one sibling group (null parent = units). */
function siblingScope(subjectId: string, parentId: string | null) {
  return and(
    eq(topics.subjectId, subjectId),
    parentId ? eq(topics.parentId, parentId) : isNull(topics.parentId),
  );
}

/** Children index for the whole subject, used by cycle + subtree walks. */
function childrenIndex(subjectId: string): Map<string, string[]> {
  const { db } = getDb();
  const rows = db
    .select({ id: topics.id, parentId: topics.parentId })
    .from(topics)
    .where(eq(topics.subjectId, subjectId))
    .all();
  const index = new Map<string, string[]>();
  for (const row of rows) {
    if (row.parentId) {
      const list = index.get(row.parentId) ?? [];
      list.push(row.id);
      index.set(row.parentId, list);
    }
  }
  return index;
}

/* ---- Mutations ------------------------------------------------------------ */

export async function createNode(input: {
  subjectId: string;
  parentId: string | null;
  kind: CurriculumKind;
  title: string;
}): Promise<ServiceResult<{ id: string }>> {
  const { db } = getDb();

  const parentKind = expectedParentKind(input.kind);
  if (parentKind === "none" && input.parentId) {
    return { ok: false, error: "Units sit at the top level" };
  }
  if (parentKind !== "none") {
    if (!input.parentId) {
      return { ok: false, error: "Choose a parent first" };
    }
    const parent = findNode(input.parentId);
    if (!parent || parent.subjectId !== input.subjectId) {
      return { ok: false, error: "The parent no longer exists" };
    }
    if (parent.kind !== parentKind) {
      const label = parentKind === "unit" ? "a unit" : "a topic";
      return { ok: false, error: `This belongs under ${label}` };
    }
  }

  const last = db
    .select({ max: max(topics.position) })
    .from(topics)
    .where(siblingScope(input.subjectId, input.parentId))
    .get();

  const created = await db
    .insert(topics)
    .values({
      subjectId: input.subjectId,
      parentId: input.parentId,
      kind: input.kind,
      title: input.title,
      position: (last?.max ?? 0) + 1,
    })
    .returning({ id: topics.id });

  const id = created[0]?.id;
  if (!id) return { ok: false, error: "The item could not be created" };
  return { ok: true, data: { id } };
}

/** Reassign sequential positions (1..n) inside one sibling group. */
async function normalizePositions(subjectId: string, parentId: string | null) {
  const { db } = getDb();
  db.transaction((tx) => {
    const siblings = tx
      .select({ id: topics.id })
      .from(topics)
      .where(siblingScope(subjectId, parentId))
      .orderBy(asc(topics.position), asc(topics.createdAt))
      .all();
    for (const [index, row] of siblings.entries()) {
      tx.update(topics)
        .set({ position: index + 1 })
        .where(eq(topics.id, row.id))
        .run();
    }
  });
}

export async function updateNode(
  id: string,
  changes: {
    title?: string;
    syllabusRef?: string;
    notes?: string;
    status?: TopicStatus;
  },
): Promise<ServiceResult> {
  const { db } = getDb();
  const node = findNode(id);
  if (!node) return { ok: false, error: "This item no longer exists" };

  if (changes.status && node.kind === "unit") {
    return { ok: false, error: "A unit's progress comes from its topics" };
  }

  await db.update(topics).set(changes).where(eq(topics.id, id));
  return { ok: true, data: undefined };
}

export async function moveNode(id: string, newParentId: string | null): Promise<ServiceResult> {
  const { db } = getDb();
  const node = findNode(id);
  if (!node) return { ok: false, error: "This item no longer exists" };

  const parentKind = expectedParentKind(node.kind);
  if (parentKind === "none") {
    return { ok: false, error: "Units cannot be nested" };
  }
  if (!newParentId) {
    return { ok: false, error: "Choose where to move it" };
  }
  const parent = findNode(newParentId);
  if (!parent || parent.subjectId !== node.subjectId) {
    return { ok: false, error: "The target no longer exists" };
  }
  if (parent.kind !== parentKind) {
    const label = parentKind === "unit" ? "a unit" : "a topic";
    return { ok: false, error: `This can only sit under ${label}` };
  }

  // A node may not become its own descendant.
  const childrenOf = childrenIndex(node.subjectId);
  const forbidden = new Set<string>([id]);
  const walk = [id];
  while (walk.length > 0) {
    const current = walk.pop()!;
    for (const child of childrenOf.get(current) ?? []) {
      if (!forbidden.has(child)) {
        forbidden.add(child);
        walk.push(child);
      }
    }
  }
  if (forbidden.has(newParentId)) {
    return { ok: false, error: "An item cannot be moved inside itself" };
  }

  const oldParentId = node.parentId;
  await db.update(topics).set({ parentId: newParentId }).where(eq(topics.id, id));
  await normalizePositions(node.subjectId, oldParentId);

  // The moved node joins the end of its new sibling group.
  const last = db
    .select({ max: max(topics.position) })
    .from(topics)
    .where(siblingScope(node.subjectId, newParentId))
    .get();
  await db
    .update(topics)
    .set({ position: (last?.max ?? 0) + 1 })
    .where(eq(topics.id, id));
  await normalizePositions(node.subjectId, newParentId);

  return { ok: true, data: undefined };
}

export async function reorderSiblings(
  subjectId: string,
  parentId: string | null,
  orderedIds: string[],
): Promise<ServiceResult> {
  const { db } = getDb();

  const rows = db
    .select({ id: topics.id, parentId: topics.parentId })
    .from(topics)
    .where(and(eq(topics.subjectId, subjectId), inArray(topics.id, orderedIds)))
    .all();

  if (rows.length !== orderedIds.length) {
    return { ok: false, error: "The outline changed; refresh and try again" };
  }
  for (const row of rows) {
    if (row.parentId !== parentId) {
      return { ok: false, error: "Items can only be reordered within their own group" };
    }
  }

  db.transaction((tx) => {
    for (const [index, id] of orderedIds.entries()) {
      tx.update(topics)
        .set({ position: index + 1 })
        .where(eq(topics.id, id))
        .run();
    }
  });
  return { ok: true, data: undefined };
}

export interface NodeDescription {
  kind: CurriculumKind;
  title: string;
  descendantTopics: number;
}

/** Used by delete confirms to state consequences honestly. */
export function describeNode(id: string): NodeDescription | null {
  const node = findNode(id);
  if (!node) return null;

  const childrenOf = childrenIndex(node.subjectId);
  let descendantTopics = 0;
  const kindOf = new Map<string, CurriculumKind>();
  const { db } = getDb();
  const kindRows = db
    .select({ id: topics.id, kind: topics.kind })
    .from(topics)
    .where(eq(topics.subjectId, node.subjectId))
    .all();
  for (const row of kindRows) {
    kindOf.set(row.id, row.kind);
  }

  const walk = [...(childrenOf.get(id) ?? [])];
  while (walk.length > 0) {
    const current = walk.pop()!;
    if (kindOf.get(current) !== "unit") descendantTopics += 1;
    walk.push(...(childrenOf.get(current) ?? []));
  }

  return { kind: node.kind, title: node.title, descendantTopics };
}

/** Deletes a node and its whole subtree; returns the topics removed. */
export async function deleteNode(id: string): Promise<ServiceResult<{ removed: number }>> {
  const { db } = getDb();
  const node = findNode(id);
  if (!node) return { ok: false, error: "This item no longer exists" };

  const childrenOf = childrenIndex(node.subjectId);
  const toDelete: string[] = [id];
  const walk = [id];
  let removed = node.kind === "unit" ? 0 : 1;
  while (walk.length > 0) {
    const current = walk.pop()!;
    for (const child of childrenOf.get(current) ?? []) {
      toDelete.push(child);
      removed += 1;
      walk.push(child);
    }
  }

  db.transaction((tx) => {
    tx.delete(topics).where(inArray(topics.id, toDelete)).run();
  });

  await normalizePositions(node.subjectId, node.parentId);
  return { ok: true, data: { removed } };
}
