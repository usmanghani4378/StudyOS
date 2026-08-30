/**
 * StudyOS core data model.
 *
 * The model maps directly onto the product loop:
 *   Plan    -> goals, tasks
 *   Study   -> subjects, topics, study_sessions
 *   Practice-> practice_attempts
 *   Review  -> review_state (one row per tracked topic)
 *   Measure -> derived by querying the tables above (no vanity counters)
 *
 * Conventions:
 *  - IDs are text UUIDs generated in the client layer.
 *  - Timestamps are epoch milliseconds (`timestamp_ms` mode).
 *  - Every table carries created_at; mutable tables carry updated_at.
 *  - Enums are TEXT columns constrained in TypeScript unions (see
 *    docs/data-model.md for rationale). Integrity beyond FKs is enforced in
 *    the service layer, where it can be validated with Zod.
 */

import { relations } from "drizzle-orm";
import { index, integer, real, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

/* ---- Shared column builders -------------------------------------------- */

function id() {
  return text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());
}

function created() {
  return integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date());
}

function updated() {
  return integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date())
    .$onUpdate(() => new Date());
}

/* ---- Type unions (documented in docs/data-model.md) --------------------- */

export type SubjectStatus = "active" | "archived";
/** Fixed palette keys, not free hex values — see docs/design-system.md. */
export type SubjectAccent = "slate" | "blue" | "green" | "plum" | "rust";

/**
 * The three levels of the curriculum hierarchy. Units contain topics;
 * topics contain subtopics. Enforced in the service layer, which makes
 * depth queries and rollups trivial compared to unconstrained nesting.
 */
export type CurriculumKind = "unit" | "topic" | "subtopic";

/**
 * Declared progress, set by the student. Measured progress (sessions,
 * reviews, practice) arrives in later phases and lives alongside this,
 * never over it.
 */
export type TopicStatus = "not_started" | "in_progress" | "covered";

export type TaskKind = "study" | "practice" | "review" | "admin";
export type TaskStatus = "planned" | "active" | "done" | "dropped";
export type TaskPriority = "low" | "normal" | "high";

export type GoalStatus = "active" | "achieved" | "retired";

/**
 * One lifecycle for one row: a planned block becomes the recorded
 * session. See docs/flows/study-sessions.md and ADR-013.
 */
export type SessionStatus = "planned" | "active" | "paused" | "completed" | "cancelled";

/** Completion-flow difficulty report. */
export type SessionDifficulty = "easy" | "medium" | "hard";

export type ReviewStage = "new" | "learning" | "review" | "lapsed";

/* ---- Tables -------------------------------------------------------------- */

/**
 * A subject being studied in the current semester (e.g. "MATH-201 Linear
 * Algebra"). The curriculum root; everything measurable hangs off it.
 */
export const subjects = sqliteTable(
  "subjects",
  {
    id: id(),
    /** Short canonical code, e.g. "MATH-201". Unique, uppercase on write. */
    code: text("code").notNull(),
    title: text("title").notNull(),
    accent: text("accent").$type<SubjectAccent>().notNull().default("slate"),
    status: text("status").$type<SubjectStatus>().notNull().default("active"),
    /** Free-text syllabus note (exam board, paper code, weightings). */
    notes: text("notes"),
    /** Manual ordering in the subjects index; lower comes first. */
    position: integer("position").notNull().default(0),
    createdAt: created(),
    updatedAt: updated(),
  },
  (table) => [uniqueIndex("subjects_code_unique").on(table.code)],
);

/**
 * A unit, topic, or subtopic within a subject (`kind`). Topics are the
 * unit of mastery: practice, review, and measurement resolve to them.
 */
export const topics = sqliteTable(
  "topics",
  {
    id: id(),
    subjectId: text("subject_id")
      .notNull()
      .references(() => subjects.id, { onDelete: "cascade" }),
    /** Parent node; null for units. */
    parentId: text("parent_id"),
    kind: text("kind").$type<CurriculumKind>().notNull().default("topic"),
    title: text("title").notNull(),
    /** Syllabus reference, e.g. "§3.2 Eigenvalues". */
    syllabusRef: text("syllabus_ref"),
    /** Declared progress; units derive theirs from descendants. */
    status: text("status").$type<TopicStatus>().notNull().default("not_started"),
    /** Student notes for this node (mistakes, landmarks, references). */
    notes: text("notes"),
    /** Manual ordering within the parent; lower comes first. */
    position: integer("position").notNull().default(0),
    createdAt: created(),
    updatedAt: updated(),
  },
  (table) => [
    index("topics_subject_idx").on(table.subjectId),
    index("topics_parent_idx").on(table.parentId),
  ],
);

/**
 * A unit of planned work. Tasks are the planning currency; sessions and
 * attempts record what was actually done against them.
 */
export const tasks = sqliteTable(
  "tasks",
  {
    id: id(),
    title: text("title").notNull(),
    notes: text("notes"),
    subjectId: text("subject_id").references(() => subjects.id, {
      onDelete: "set null",
    }),
    topicId: text("topic_id").references(() => topics.id, {
      onDelete: "set null",
    }),
    kind: text("kind").$type<TaskKind>().notNull().default("study"),
    status: text("status").$type<TaskStatus>().notNull().default("planned"),
    priority: text("priority").$type<TaskPriority>().notNull().default("normal"),
    dueAt: integer("due_at", { mode: "timestamp_ms" }),
    completedAt: integer("completed_at", { mode: "timestamp_ms" }),
    createdAt: created(),
    updatedAt: updated(),
  },
  (table) => [
    index("tasks_status_idx").on(table.status),
    index("tasks_due_idx").on(table.dueAt),
    index("tasks_subject_idx").on(table.subjectId),
  ],
);

/**
 * A study session — and a planned study block: the same record at
 * different lifecycle stages (ADR-013). A planned block carries
 * scheduledAt + plannedMinutes; starting it stamps startedAt and the row
 * becomes the recorded session, so planned-vs-actual is one row.
 *
 * Duration truth is timestamps: elapsed is computed as
 * (paused ? lastPausedAt : endedAt ?? now) - startedAt - pausedMs.
 * Nothing is accumulated client-side.
 */
export const studySessions = sqliteTable(
  "study_sessions",
  {
    id: id(),
    subjectId: text("subject_id").references(() => subjects.id, {
      onDelete: "set null",
    }),
    topicId: text("topic_id").references(() => topics.id, {
      onDelete: "set null",
    }),
    taskId: text("task_id").references(() => tasks.id, {
      onDelete: "set null",
    }),
    status: text("status").$type<SessionStatus>().notNull().default("active"),
    /** One-line intent, shown as the headline in Focus Mode. */
    objective: text("objective"),
    plannedMinutes: integer("planned_minutes"),
    /** When a planned block is scheduled to begin; null for ad-hoc. */
    scheduledAt: integer("scheduled_at", { mode: "timestamp_ms" }),
    startedAt: integer("started_at", { mode: "timestamp_ms" }),
    endedAt: integer("ended_at", { mode: "timestamp_ms" }),
    /** Accumulated paused time in ms (timestamps stay the truth). */
    pausedMs: integer("paused_ms").notNull().default(0),
    /** Set while paused; folded into pausedMs on resume. */
    lastPausedAt: integer("last_paused_at", { mode: "timestamp_ms" }),
    /* ---- Completion reflection (set when finishing) ---- */
    /** What was accomplished. */
    notes: text("notes"),
    understanding: integer("understanding"),
    confidence: integer("confidence"),
    difficulty: text("difficulty").$type<SessionDifficulty>(),
    needsRevision: integer("needs_revision", { mode: "boolean" }),
    /** A mistake or question worth revisiting. */
    mistake: text("mistake"),
    createdAt: created(),
  },
  (table) => [
    index("study_sessions_status_idx").on(table.status),
    index("study_sessions_scheduled_idx").on(table.scheduledAt),
    index("study_sessions_started_idx").on(table.startedAt),
    index("study_sessions_subject_idx").on(table.subjectId),
  ],
);

/**
 * Spaced-repetition state for one topic. Exactly one row per tracked topic.
 * Scheduling fields follow a simplified SM-2 (see docs/data-model.md);
 * ease is a multiplier, intervalDays grows on success.
 */
export const reviewState = sqliteTable(
  "review_state",
  {
    id: id(),
    topicId: text("topic_id")
      .notNull()
      .references(() => topics.id, { onDelete: "cascade" }),
    stage: text("stage").$type<ReviewStage>().notNull().default("new"),
    ease: real("ease").notNull().default(2.5),
    intervalDays: real("interval_days").notNull().default(0),
    repetitions: integer("repetitions").notNull().default(0),
    lapses: integer("lapses").notNull().default(0),
    dueAt: integer("due_at", { mode: "timestamp_ms" }),
    lastReviewedAt: integer("last_reviewed_at", { mode: "timestamp_ms" }),
    createdAt: created(),
    updatedAt: updated(),
  },
  (table) => [
    uniqueIndex("review_state_topic_unique").on(table.topicId),
    index("review_state_due_idx").on(table.dueAt),
  ],
);

/**
 * One scored practice attempt (a set, a paper, or a timed block) against a
 * subject and optionally a topic. Individual question items are Phase 4
 * scope; the aggregate lands here first.
 */
export const practiceAttempts = sqliteTable(
  "practice_attempts",
  {
    id: id(),
    subjectId: text("subject_id").references(() => subjects.id, {
      onDelete: "set null",
    }),
    topicId: text("topic_id").references(() => topics.id, {
      onDelete: "set null",
    }),
    /** Where this came from, e.g. "Past paper — June 2023". */
    source: text("source"),
    totalItems: integer("total_items").notNull(),
    correctItems: integer("correct_items").notNull(),
    durationSeconds: integer("duration_seconds"),
    takenAt: integer("taken_at", { mode: "timestamp_ms" }).notNull(),
    notes: text("notes"),
    createdAt: created(),
  },
  (table) => [
    index("practice_attempts_taken_idx").on(table.takenAt),
    index("practice_attempts_subject_idx").on(table.subjectId),
  ],
);

/**
 * A goal with a deadline — the "am I on track?" anchor. Metrics attach to
 * goals in a later phase; the core shape lands now.
 */
export const goals = sqliteTable(
  "goals",
  {
    id: id(),
    title: text("title").notNull(),
    description: text("description"),
    targetDate: integer("target_date", { mode: "timestamp_ms" }),
    status: text("status").$type<GoalStatus>().notNull().default("active"),
    createdAt: created(),
    updatedAt: updated(),
  },
  (table) => [index("goals_status_idx").on(table.status)],
);

/**
 * Application preferences as a key-value store. Local-first settings
 * (e.g. the daily study target) without a user table.
 */
export const appSettings = sqliteTable("app_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

/* ---- Relations (for Drizzle's relational query API) ---------------------- */

export const subjectsRelations = relations(subjects, ({ many }) => ({
  topics: many(topics),
}));

export const topicsRelations = relations(topics, ({ one }) => ({
  subject: one(subjects, {
    fields: [topics.subjectId],
    references: [subjects.id],
  }),
  reviewState: one(reviewState, {
    fields: [topics.id],
    references: [reviewState.topicId],
  }),
}));

export const tasksRelations = relations(tasks, ({ one }) => ({
  subject: one(subjects, {
    fields: [tasks.subjectId],
    references: [subjects.id],
  }),
  topic: one(topics, { fields: [tasks.topicId], references: [topics.id] }),
}));

export const studySessionsRelations = relations(studySessions, ({ one }) => ({
  subject: one(subjects, {
    fields: [studySessions.subjectId],
    references: [subjects.id],
  }),
  topic: one(topics, {
    fields: [studySessions.topicId],
    references: [topics.id],
  }),
  task: one(tasks, { fields: [studySessions.taskId], references: [tasks.id] }),
}));

export const reviewStateRelations = relations(reviewState, ({ one }) => ({
  topic: one(topics, {
    fields: [reviewState.topicId],
    references: [topics.id],
  }),
}));

export const practiceAttemptsRelations = relations(practiceAttempts, ({ one }) => ({
  subject: one(subjects, {
    fields: [practiceAttempts.subjectId],
    references: [subjects.id],
  }),
  topic: one(topics, {
    fields: [practiceAttempts.topicId],
    references: [topics.id],
  }),
}));

/* ---- Inferred types ------------------------------------------------------ */

export type Subject = typeof subjects.$inferSelect;
export type Topic = typeof topics.$inferSelect;
export type Task = typeof tasks.$inferSelect;
export type StudySession = typeof studySessions.$inferSelect;
export type ReviewState = typeof reviewState.$inferSelect;
export type PracticeAttempt = typeof practiceAttempts.$inferSelect;
export type Goal = typeof goals.$inferSelect;
