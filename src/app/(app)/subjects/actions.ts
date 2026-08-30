"use server";

/**
 * Server actions for the Subjects feature. Every action validates with
 * Zod first, delegates to the service layer, and revalidates the routes
 * that depend on the data. Client components call these through
 * useAction(); none of them build queries themselves.
 */

import { revalidatePath } from "next/cache";
import type { z } from "zod";

import {
  createNodeSchema,
  createSubjectSchema,
  moveNodeSchema,
  reorderNodesSchema,
  reorderSubjectsSchema,
  updateNodeSchema,
  updateSubjectSchema,
} from "@/lib/validation/subjects";
import * as curriculum from "@/lib/services/curriculum";
import * as subjects from "@/lib/services/subjects";
import type { ActionResult } from "@/lib/services/result";

function firstMessage(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Check the entered values";
}

function invalidate(subjectId?: string) {
  revalidatePath("/subjects");
  if (subjectId) {
    revalidatePath(`/subjects/${subjectId}`);
  }
}

/* ---- Subjects ------------------------------------------------------------ */

export async function createSubjectAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  const parsed = createSubjectSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstMessage(parsed.error) };

  const result = await subjects.createSubject(parsed.data);
  if (result.ok) invalidate();
  return result;
}

export async function updateSubjectAction(input: unknown): Promise<ActionResult> {
  const parsed = updateSubjectSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstMessage(parsed.error) };

  const { id, ...changes } = parsed.data;
  const result = await subjects.updateSubject(id, changes);
  if (result.ok) invalidate(id);
  return result;
}

export async function setSubjectArchivedAction(
  id: string,
  archived: boolean,
): Promise<ActionResult> {
  const result = await subjects.setSubjectArchived(id, archived);
  if (result.ok) {
    invalidate(id);
    if (archived) revalidatePath("/subjects");
  }
  return result;
}

export async function deleteSubjectAction(id: string): Promise<ActionResult> {
  const result = await subjects.deleteSubject(id);
  if (result.ok) invalidate();
  return result;
}

export async function reorderSubjectsAction(input: unknown): Promise<ActionResult> {
  const parsed = reorderSubjectsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstMessage(parsed.error) };

  const result = await subjects.reorderSubjects(parsed.data.orderedIds);
  if (result.ok) invalidate();
  return result;
}

/* ---- Curriculum nodes ------------------------------------------------------ */

export async function createNodeAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  const parsed = createNodeSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstMessage(parsed.error) };

  const result = await curriculum.createNode(parsed.data);
  if (result.ok) invalidate(parsed.data.subjectId);
  return result;
}

export async function updateNodeAction(input: unknown): Promise<ActionResult> {
  const parsed = updateNodeSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstMessage(parsed.error) };

  const { id, ...changes } = parsed.data;
  const result = await curriculum.updateNode(id, changes);
  if (result.ok) revalidatePath("/subjects", "layout");
  return result;
}

export async function moveNodeAction(input: unknown): Promise<ActionResult> {
  const parsed = moveNodeSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstMessage(parsed.error) };

  const result = await curriculum.moveNode(parsed.data.id, parsed.data.newParentId);
  if (result.ok) revalidatePath("/subjects", "layout");
  return result;
}

export async function reorderNodesAction(input: unknown): Promise<ActionResult> {
  const parsed = reorderNodesSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstMessage(parsed.error) };

  const result = await curriculum.reorderSiblings(
    parsed.data.subjectId,
    parsed.data.parentId,
    parsed.data.orderedIds,
  );
  if (result.ok) revalidatePath("/subjects", "layout");
  return result;
}

export async function deleteNodeAction(
  id: string,
  subjectId: string,
): Promise<ActionResult<{ removed: number }>> {
  const result = await curriculum.deleteNode(id);
  if (result.ok) invalidate(subjectId);
  return result;
}
