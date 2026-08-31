"use server";

/**
 * Server actions for the study engine — shared by Today, Planner, Focus,
 * Subjects, and the sidebar, so every surface drives the same engine.
 * Validate with Zod, delegate to services, revalidate the affected views.
 */

import { revalidatePath } from "next/cache";
import type { z } from "zod";

import {
  createBlockSchema,
  finishSessionSchema,
  quickTaskSchema,
  reorderBlocksSchema,
  setDailyTargetSchema,
  setTaskStatusSchema,
  startSessionSchema,
  updateBlockSchema,
} from "@/lib/validation/sessions";
import * as sessions from "@/lib/services/sessions";
import * as taskService from "@/lib/services/tasks";
import { getDailyTargetMinutes, setDailyTargetMinutes } from "@/lib/services/settings";
import type { ServiceResult } from "@/lib/services/result";

function firstMessage(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Check the entered values";
}

/** Views that derive from sessions; refreshed after every mutation. */
function invalidateStudyViews() {
  revalidatePath("/today");
  revalidatePath("/plan");
  revalidatePath("/focus");
  revalidatePath("/subjects", "layout");
  revalidatePath("/settings");
}

/* ---- Reads for client dialogs ------------------------------------------------ */

/** Blocks in [startMs, endMs) for the planner calendar (read-only). */
export async function readBlocksAction(
  startMs: number,
  endMs: number,
): Promise<sessions.BlockView[]> {
  return sessions.readBlocksInRange(new Date(startMs), new Date(endMs));
}

export async function readStartOptionsAction(): Promise<sessions.StartOptions> {
  return sessions.readStartOptions();
}

/* ---- Session lifecycle ---------------------------------------------------------- */

export async function startSessionAction(input: unknown): Promise<ServiceResult<{ id: string }>> {
  const parsed = startSessionSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstMessage(parsed.error) };

  const { blockId, ...rest } = parsed.data;
  const result = await sessions.startSession({
    ...rest,
    topicId: rest.topicId ?? null,
    taskId: rest.taskId ?? null,
    plannedMinutes: rest.plannedMinutes ?? null,
    objective: rest.objective ?? null,
    blockId: blockId ?? null,
  });
  if (result.ok) invalidateStudyViews();
  return result;
}

export async function pauseSessionAction(id: string): Promise<ServiceResult> {
  const result = await sessions.pauseSession(id);
  if (result.ok) invalidateStudyViews();
  return result;
}

export async function resumeSessionAction(id: string): Promise<ServiceResult> {
  const result = await sessions.resumeSession(id);
  if (result.ok) invalidateStudyViews();
  return result;
}

export async function finishSessionAction(
  input: unknown,
): Promise<ServiceResult<sessions.FinishResult>> {
  const parsed = finishSessionSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstMessage(parsed.error) };

  const { id, ...reflection } = parsed.data;
  const result = await sessions.finishSession(id, {
    ...reflection,
    understanding: reflection.understanding ?? null,
    confidence: reflection.confidence ?? null,
    difficulty: reflection.difficulty ?? null,
    mistake: reflection.mistake,
    notes: reflection.notes,
  });
  if (result.ok) invalidateStudyViews();
  return result;
}

export async function cancelSessionAction(id: string): Promise<ServiceResult> {
  const result = await sessions.cancelSession(id);
  if (result.ok) invalidateStudyViews();
  return result;
}

/* ---- Planned blocks -------------------------------------------------------------- */

export async function createBlockAction(input: unknown): Promise<ServiceResult<{ id: string }>> {
  const parsed = createBlockSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstMessage(parsed.error) };

  const result = await sessions.createBlock({
    ...parsed.data,
    topicId: parsed.data.topicId ?? null,
    taskId: parsed.data.taskId ?? null,
    scheduledAt: new Date(parsed.data.scheduledAt),
    plannedMinutes: parsed.data.plannedMinutes,
    objective: parsed.data.objective ?? null,
  });
  if (result.ok) revalidatePath("/plan");
  return result;
}

export async function updateBlockAction(input: unknown): Promise<ServiceResult> {
  const parsed = updateBlockSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstMessage(parsed.error) };

  const { id, ...changes } = parsed.data;
  const result = await sessions.updateBlock(id, {
    ...changes,
    scheduledAt: changes.scheduledAt ? new Date(changes.scheduledAt) : undefined,
    topicId: changes.topicId ?? undefined,
    plannedMinutes: changes.plannedMinutes ?? undefined,
  });
  if (result.ok) revalidatePath("/plan");
  return result;
}

export async function deleteBlockAction(id: string): Promise<ServiceResult> {
  const result = await sessions.deleteBlock(id);
  if (result.ok) revalidatePath("/plan");
  return result;
}

export async function reorderBlocksAction(input: unknown): Promise<ServiceResult> {
  const parsed = reorderBlocksSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstMessage(parsed.error) };

  const { dayKey, orderedIds } = parsed.data;
  const [year, month, day] = dayKey.split("-").map(Number);
  if (year === undefined || month === undefined || day === undefined) {
    return { ok: false, error: "Invalid date" };
  }
  const result = await sessions.reorderDayBlocks(new Date(year, month - 1, day), orderedIds);
  if (result.ok) revalidatePath("/plan");
  return result;
}

/* ---- Tasks -------------------------------------------------------------------------- */

export async function createTaskAction(input: unknown): Promise<ServiceResult<{ id: string }>> {
  const parsed = quickTaskSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstMessage(parsed.error) };

  const result = await taskService.createTask({
    title: parsed.data.title,
    subjectId: parsed.data.subjectId ?? null,
    dueAt: parsed.data.dueAt ? new Date(parsed.data.dueAt) : null,
  });
  if (result.ok) {
    revalidatePath("/today");
    revalidatePath("/plan");
  }
  return result;
}

export async function setTaskDoneAction(input: unknown): Promise<ServiceResult> {
  const parsed = setTaskStatusSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstMessage(parsed.error) };

  const result = await taskService.setTaskDone(parsed.data.id, parsed.data.done);
  if (result.ok) {
    revalidatePath("/today");
    revalidatePath("/plan");
  }
  return result;
}

/* ---- Preferences ---------------------------------------------------------------------- */

export async function setDailyTargetAction(input: unknown): Promise<ServiceResult> {
  const parsed = setDailyTargetSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstMessage(parsed.error) };

  await setDailyTargetMinutes(parsed.data.minutes);
  revalidatePath("/today");
  revalidatePath("/settings");
  return { ok: true, data: undefined };
}

export async function getDailyTargetAction(): Promise<number> {
  return getDailyTargetMinutes();
}
