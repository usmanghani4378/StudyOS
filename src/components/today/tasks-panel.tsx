"use client";

import { useState } from "react";
import { Check, Play } from "lucide-react";

import { createTaskAction, setTaskDoneAction } from "@/lib/actions/study";
import { readStartOptionsAction } from "@/lib/actions/study";
import { Button } from "@/components/ui/button";
import type { TaskView } from "@/lib/services/tasks";
import { formatShortDate } from "@/lib/dates";
import { useAction } from "@/lib/use-action";
import { useStudyLauncher } from "@/components/study/study-launcher";
import { cn } from "@/lib/utils";

/**
 * Tasks as a structured working list: section label, hairline rows,
 * metadata under the title, and the two acts a row exists for — Complete
 * (the checkbox) and Start (into the session engine, prefilled). Completed
 * tasks stay visible as evidence, subordinate.
 */
export function TasksPanel({
  due,
  undated,
  completedToday = [],
}: {
  due: TaskView[];
  undated: TaskView[];
  completedToday?: TaskView[];
}) {
  const [adding, setAdding] = useState(false);
  const [subjects, setSubjects] = useState<{ id: string; code: string; title: string }[] | null>(
    null,
  );

  function openAdd() {
    if (subjects === null) {
      void readStartOptionsAction().then((options) => setSubjects(options.subjects));
    }
    setAdding(true);
  }

  const empty = due.length === 0 && undated.length === 0 && completedToday.length === 0 && !adding;

  return (
    <section className="section-rule pt-5">
      <div className="mb-1 flex items-baseline justify-between gap-4">
        <h2 className="section-label">Tasks</h2>
        <button
          type="button"
          onClick={openAdd}
          className="text-ink-500 decoration-ink-300 hover:text-ink-800 text-xs underline underline-offset-4"
        >
          Add task
        </button>
      </div>

      {adding && <QuickTaskForm subjects={subjects ?? []} onDone={() => setAdding(false)} />}

      {empty && (
        <p className="text-ink-500 text-[13px] leading-6">
          No open tasks. Anything worth doing can wait for the planner.
        </p>
      )}

      {due.length > 0 && (
        <ul>
          {due.map((view) => (
            <TaskRow key={view.task.id} view={view} />
          ))}
        </ul>
      )}

      {undated.length > 0 && (
        <div className="border-rule mt-2 border-t pt-2">
          <p className="text-2xs text-ink-400 mb-0.5">No date</p>
          <ul>
            {undated.map((view) => (
              <TaskRow key={view.task.id} view={view} />
            ))}
          </ul>
        </div>
      )}

      {completedToday.length > 0 && (
        <div className="border-rule mt-2 border-t pt-2">
          <p className="text-2xs text-ink-400 mb-0.5">Completed today</p>
          <ul>
            {completedToday.map((view) => (
              <TaskRow key={view.task.id} view={view} />
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

export function TaskRow({ view }: { view: TaskView }) {
  const done = useAction(setTaskDoneAction);
  const launcher = useStudyLauncher();
  const [complete, setComplete] = useState(view.task.status === "done");

  async function toggle() {
    const next = !complete;
    setComplete(next);
    const result = await done.run({ id: view.task.id, done: next });
    if (!result.ok) setComplete(!next);
  }

  return (
    <li className="group border-rule flex items-center gap-3 border-b py-2 last:border-b-0">
      <button
        type="button"
        onClick={() => void toggle()}
        aria-label={complete ? `Reopen ${view.task.title}` : `Complete ${view.task.title}`}
        aria-pressed={complete}
        className={cn(
          "flex size-4 shrink-0 items-center justify-center rounded-xs border transition-colors",
          complete
            ? "border-success-600 bg-success-600 text-white"
            : "border-rule-strong hover:border-ink-500 bg-paper-raised",
        )}
      >
        {complete && <Check size={10} aria-hidden />}
      </button>

      <div className="min-w-0 flex-1">
        <p
          className={cn(
            "text-ink-900 truncate text-[13px] transition-colors",
            complete && "text-ink-400 line-through",
          )}
        >
          {view.task.title}
        </p>
        <p className="num text-2xs text-ink-500 mt-0.5">
          {view.subject && <span className="tracking-wide uppercase">{view.subject.code}</span>}
          {view.task.dueAt && (
            <span className={cn(view.subject && "ml-2", view.overdue && "text-danger-700")}>
              {view.overdue ? "overdue — " : "due "}
              {formatShortDate(view.task.dueAt)}
            </span>
          )}
        </p>
      </div>

      {!complete && (
        <button
          type="button"
          onClick={() =>
            launcher.open({
              subjectId: view.task.subjectId ?? undefined,
              topicId: view.task.topicId ?? undefined,
              taskId: view.task.id,
            })
          }
          className="text-ink-400 hover:text-ink-900 group-hover:text-ink-600 flex h-6 shrink-0 items-center gap-1 rounded-xs px-1 text-xs transition-colors"
        >
          <Play size={11} aria-hidden /> Start
        </button>
      )}
    </li>
  );
}

function QuickTaskForm({
  subjects,
  onDone,
}: {
  subjects: { id: string; code: string; title: string }[];
  onDone: () => void;
}) {
  const [title, setTitle] = useState("");
  const [due, setDue] = useState<"today" | "tomorrow" | "none">("today");
  const [subjectId, setSubjectId] = useState("");
  const create = useAction(createTaskAction);

  async function submit() {
    const trimmed = title.trim();
    if (!trimmed) {
      onDone();
      return;
    }
    const base = new Date();
    const dueAt =
      due === "today"
        ? new Date(base.getFullYear(), base.getMonth(), base.getDate(), 23, 59)
        : due === "tomorrow"
          ? new Date(base.getFullYear(), base.getMonth(), base.getDate() + 1, 23, 59)
          : null;
    const result = await create.run({
      title: trimmed,
      subjectId: subjectId || null,
      dueAt: dueAt ? dueAt.getTime() : null,
    });
    if (result.ok) onDone();
  }

  return (
    <div className="border-rule bg-paper-raised mt-2 mb-2 rounded-xs border p-2.5">
      <input
        value={title}
        autoFocus
        placeholder="What needs doing?"
        aria-label="Task title"
        onChange={(event) => setTitle(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            void submit();
          }
          if (event.key === "Escape") {
            event.preventDefault();
            onDone();
          }
        }}
        className="border-rule-strong text-ink-950 placeholder:text-ink-400 focus:border-accent-400 bg-paper-raised h-8 w-full rounded-xs border px-2 text-[13px] outline-none"
      />
      <div className="mt-2 flex items-center gap-2">
        <select
          value={due}
          onChange={(event) => setDue(event.target.value as typeof due)}
          aria-label="Due"
          className="border-rule-strong text-ink-800 bg-paper-raised h-7 rounded-xs border px-1.5 text-xs outline-none"
        >
          <option value="today">Due today</option>
          <option value="tomorrow">Due tomorrow</option>
          <option value="none">No date</option>
        </select>
        <select
          value={subjectId}
          onChange={(event) => setSubjectId(event.target.value)}
          aria-label="Subject"
          className="border-rule-strong text-ink-800 bg-paper-raised h-7 min-w-0 flex-1 rounded-xs border px-1.5 text-xs outline-none"
        >
          <option value="">No subject</option>
          {subjects.map((subject) => (
            <option key={subject.id} value={subject.id}>
              {subject.code}
            </option>
          ))}
        </select>
        <Button size="xs" variant="ghost" onClick={onDone}>
          Cancel
        </Button>
        <Button size="xs" variant="primary" loading={create.pending} onClick={() => void submit()}>
          Add
        </Button>
      </div>
      {create.error && (
        <p className="text-2xs text-danger-700 mt-1.5" role="alert">
          {create.error}
        </p>
      )}
    </div>
  );
}
