/**
 * Zod schemas for the study engine: sessions, blocks, and tasks.
 * Normalization happens here AND in the service (ADR-012).
 */

import { z } from "zod";

const id = z.string().min(1);
const text = (max: number, label = "Keep it under") =>
  z.string().trim().max(max, `${label} ${max} characters`);

export const DURATION_CHOICES = [25, 50, 90] as const;

const plannedMinutes = z
  .number()
  .int()
  .min(5, "Plan at least 5 minutes")
  .max(480, "Plan at most 8 hours")
  .nullable();

export const startSessionSchema = z.object({
  subjectId: id,
  topicId: id.nullable().optional(),
  taskId: id.nullable().optional(),
  plannedMinutes: plannedMinutes.optional(),
  objective: text(200).optional(),
  /** Start an existing planned block (planner). */
  blockId: id.nullable().optional(),
});

export const finishSessionSchema = z.object({
  id,
  notes: text(2000).optional(),
  understanding: z.number().int().min(1).max(5).nullable().optional(),
  confidence: z.number().int().min(1).max(5).nullable().optional(),
  difficulty: z.enum(["easy", "medium", "hard"]).nullable().optional(),
  needsRevision: z.boolean().optional(),
  mistake: text(1000).optional(),
  completeTask: z.boolean().optional(),
});

export const createBlockSchema = z.object({
  subjectId: id,
  topicId: id.nullable().optional(),
  taskId: id.nullable().optional(),
  /** Epoch ms — a Date serialized over the server-action boundary. */
  scheduledAt: z.number().int().positive(),
  plannedMinutes: plannedMinutes,
  objective: text(200).optional(),
});

export const updateBlockSchema = z.object({
  id,
  scheduledAt: z.number().int().positive().optional(),
  plannedMinutes: plannedMinutes.optional(),
  topicId: id.nullable().optional(),
  objective: text(200).optional(),
});

export const reorderBlocksSchema = z.object({
  /** yyyy-mm-dd local day the blocks belong to. */
  dayKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Expected a date"),
  orderedIds: z.array(id).min(1),
});

export const quickTaskSchema = z.object({
  title: z.string().trim().min(1, "A title is required").max(160),
  subjectId: id.nullable().optional(),
  /** Epoch ms; null = no due date. */
  dueAt: z.number().int().positive().nullable().optional(),
});

export const setTaskStatusSchema = z.object({
  id,
  done: z.boolean(),
});

export const setDailyTargetSchema = z.object({
  minutes: z.number().int().min(15, "At least 15 minutes").max(720, "At most 12 hours"),
});
