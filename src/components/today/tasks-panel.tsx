"use client";

import { useState } from "react";
import { Check, Play } from "lucide-react";

import { createTaskAction, setTaskDoneAction } from "@/lib/actions/study";
import { readStartOptionsAction } from "@/lib/actions/study";
import { Button, IconButton } from "@/components/ui/button";
import type { TaskView } from "@/lib/services/tasks";
import { formatShortDate } from "@/lib/dates";
import { useAction } from "@/lib/use-action";
import { useStudyLauncher } from "@/components/study/study-launcher";
import { cn } from "@/lib/utils";

/**
 * Today's tasks: what is due (and overdue, flagged quietly), quick capture,
 * and the two actions a task row exists for — Start (into the session
 * engine, prefilled) and Complete.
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

  return (
    <section>
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-2xs text-ink-500 font-medium tracking-[0.08em] uppercase">Tasks</h2>
        <button
          type="button"
          onClick={openAdd}
          className="text-2xs text-ink-500 decoration-ink-300 hover:text-ink-800 underline underline-offset-4"
        >
          Add task
        </button>
      </div>

      {adding && <QuickTaskForm subjects={subjects ?? []} onDone={() => setAdding(false)} />}

      {due.length === 0 && undated.length === 0 && completedToday.length === 0 && !adding && (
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

      {completedToday.length > 0 && (
        <div className="border-ink-100 mt-3 border-t pt-3">
          <p className="text-2xs text-ink-400 mb-1.5">Completed today</p>
          <ul>
            {completedToday.map((view) => (
              <TaskRow key={view.task.id} view={view} />
            ))}
          </ul>
        </div>
      )}

      {undated.length > 0 && (
        <div className="border-ink-100 mt-3 border-t pt-3">
          <p className="text-2xs text-ink-400 mb-1.5">No date</p>
          <ul>
            {undated.map((view) => (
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
    <li className="group border-ink-100 flex items-center gap-2.5 border-b py-2 last:border-b-0">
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
            "text-ink-900 truncate text-[13px]",
            complete && "text-ink-400 line-through",
          )}
        >
          {view.task.title}
        </p>
        <p className="tnum text-2xs text-ink-500 mt-0.5">
          {view.subject && <span className="font-mono uppercase">{view.subject.code}</span>}
          {view.task.dueAt && (
            <span className={cn(view.overdue && "text-danger-700")}>
              {view.subject ? " · " : ""}
              {view.overdue ? "Overdue — " : "Due "}
              {formatShortDate(view.task.dueAt)}
            </span>
          )}
        </p>
      </div>

      {!complete && (
        <div className="shrink-0 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
          <IconButton
            label={`Start studying for: ${view.task.title}`}
            onClick={() =>
              launcher.open({
                subjectId: view.task.subjectId ?? undefined,
                topicId: view.task.topicId ?? undefined,
                taskId: view.task.id,
              })
            }
          >
            <Play size={12} aria-hidden />
          </IconButton>
        </div>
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
    <div className="border-rule bg-paper-raised mb-3 rounded-sm border p-2.5">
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
        className="border-rule-strong text-ink-950 placeholder:text-ink-400 focus:border-accent-400 bg-paper-raised h-8 w-full rounded-sm border px-2 text-[13px] outline-none"
      />
      <div className="mt-2 flex items-center gap-2">
        <select
          value={due}
          onChange={(event) => setDue(event.target.value as typeof due)}
          aria-label="Due"
          className="border-rule-strong text-ink-800 bg-paper-raised h-7 rounded-sm border px-1.5 text-xs outline-none"
        >
          <option value="today">Due today</option>
          <option value="tomorrow">Due tomorrow</option>
          <option value="none">No date</option>
        </select>
        <select
          value={subjectId}
          onChange={(event) => setSubjectId(event.target.value)}
          aria-label="Subject"
          className="border-rule-strong text-ink-800 bg-paper-raised h-7 min-w-0 flex-1 rounded-sm border px-1.5 text-xs outline-none"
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
      {create.error && <p className="text-2xs text-danger-700 mt-1.5">{create.error}</p>}
    </div>
  );
}
