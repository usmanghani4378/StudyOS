/**
 * Zod schemas for the Subjects feature. Every server action validates its
 * input here before touching the database. Shared shapes:
 *
 *  - Subject code: canonical form is uppercase, digits, and hyphens
 *    (e.g. MATH-201). Normalization happens before validation.
 *  - Titles are plain single-line strings, trimmed, length-capped.
 */

import { z } from "zod";

export const SUBJECT_ACCENTS = ["slate", "blue", "green", "plum", "rust"] as const;

export const TOPIC_STATUSES = ["not_started", "in_progress", "covered"] as const;

export const subjectCodeSchema = z
  .string()
  .trim()
  .min(2, "Code needs at least 2 characters")
  .max(12, "Code is limited to 12 characters")
  .regex(/^[A-Z0-9][A-Z0-9-]*$/, "Use letters A-Z, digits, and hyphens");

/** Normalize free user input toward the canonical code form. */
export function normalizeSubjectCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, "-");
}

const title = z
  .string()
  .trim()
  .min(1, "A title is required")
  .max(160, "Keep titles under 160 characters");

const notes = z.string().trim().max(4000, "Notes are limited to 4000 characters");

const syllabusRef = z.string().trim().max(60, "Keep the reference under 60 characters");

const id = z.string().min(1);

export const createSubjectSchema = z.object({
  code: z.preprocess(normalizeSubjectCode, subjectCodeSchema),
  title,
  accent: z.enum(SUBJECT_ACCENTS),
});

export const updateSubjectSchema = z.object({
  id,
  code: z.preprocess(normalizeSubjectCode, subjectCodeSchema).optional(),
  title: title.optional(),
  accent: z.enum(SUBJECT_ACCENTS).optional(),
  notes: notes.optional(),
});

export const createNodeSchema = z.object({
  subjectId: id,
  /** Null parent creates a unit. */
  parentId: id.nullable(),
  kind: z.enum(["unit", "topic", "subtopic"]),
  title,
});

export const updateNodeSchema = z.object({
  id,
  title: title.optional(),
  syllabusRef: syllabusRef.optional(),
  notes: notes.optional(),
  status: z.enum(TOPIC_STATUSES).optional(),
});

export const moveNodeSchema = z.object({
  id,
  /** Target parent; null promotes a topic to a unit-level slot? No —
   * null is only valid for units. Rules live in the service. */
  newParentId: id.nullable(),
});

export const reorderNodesSchema = z.object({
  subjectId: id,
  parentId: id.nullable(),
  orderedIds: z.array(id).min(1),
});

export const reorderSubjectsSchema = z.object({
  orderedIds: z.array(id).min(1),
});

export type CreateSubjectInput = z.infer<typeof createSubjectSchema>;
export type UpdateSubjectInput = z.infer<typeof updateSubjectSchema>;
export type CreateNodeInput = z.infer<typeof createNodeSchema>;
export type UpdateNodeInput = z.infer<typeof updateNodeSchema>;
