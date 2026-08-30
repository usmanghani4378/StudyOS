"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { readStartOptionsAction, startSessionAction } from "@/lib/actions/study";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useAction } from "@/lib/use-action";
import { DURATION_CHOICES } from "@/lib/validation/sessions";
import { cn } from "@/lib/utils";

export interface SessionPrefill {
  subjectId?: string;
  topicId?: string;
  taskId?: string;
  plannedMinutes?: number | null;
  objective?: string;
}

/**
 * The fast path into Focus Mode. Opens with whatever context the caller
 * knows; the student fills at most subject/topic/duration and presses
 * Enter. One dialog for every entry point — there is no second start form.
 */
export function StartSessionDialog({
  open,
  prefill,
  onOpenChange,
}: {
  open: boolean;
  prefill: SessionPrefill | null;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [options, setOptions] = useState<{
    subjects: { id: string; code: string; title: string }[];
    topics: { id: string; title: string; subjectId: string; unitTitle: string | null }[];
    tasks: { id: string; title: string; subjectId: string | null }[];
  } | null>(null);
  const [subjectId, setSubjectId] = useState("");
  const [topicId, setTopicId] = useState("");
  const [taskId, setTaskId] = useState("");
  const [plannedMinutes, setPlannedMinutes] = useState<number | null>(50);
  const [objective, setObjective] = useState("");

  const { run, pending, error } = useAction(startSessionAction);

  // Load options once per open; prefill from context.
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    void readStartOptionsAction().then((loaded) => {
      if (cancelled) return;
      setOptions(loaded);
      const p = prefill ?? {};
      const subject = p.subjectId ?? loaded.subjects[0]?.id ?? "";
      setSubjectId(subject);
      setTopicId(p.topicId ?? "");
      setTaskId(p.taskId ?? "");
      setPlannedMinutes(p.plannedMinutes !== undefined ? p.plannedMinutes : 50);
      setObjective(p.objective ?? "");
    });
    return () => {
      cancelled = true;
    };
  }, [open, prefill]);

  const topicChoices = useMemo(
    () => (options?.topics ?? []).filter((topic) => topic.subjectId === subjectId),
    [options, subjectId],
  );
  const taskChoices = useMemo(
    () =>
      (options?.tasks ?? []).filter(
        (task) => !subjectId || !task.subjectId || task.subjectId === subjectId,
      ),
    [options, subjectId],
  );

  async function start() {
    if (!subjectId) return;
    const result = await run({
      subjectId,
      topicId: topicId || null,
      taskId: taskId || null,
      plannedMinutes,
      objective: objective.trim() || undefined,
    });
    if (result.ok) {
      onOpenChange(false);
      router.push("/focus");
    }
  }

  const noSubjects = options !== null && options.subjects.length === 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title="Start studying"
        description={
          noSubjects ? undefined : "Choose the context; everything except the subject is optional."
        }
        className="max-w-[480px]"
      >
        {noSubjects ? (
          <div>
            <p className="text-ink-700 text-[13px] leading-6">
              There is nothing to study yet — add your first subject, then start a session from it.
            </p>
            <div className="mt-4 flex justify-end">
              <Button
                size="sm"
                variant="primary"
                onClick={() => {
                  onOpenChange(false);
                  router.push("/subjects");
                }}
              >
                Add your first subject
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <SelectField label="Subject" required>
              <select
                value={subjectId}
                onChange={(event) => {
                  setSubjectId(event.target.value);
                  setTopicId("");
                  setTaskId("");
                }}
                aria-label="Subject"
                className={inputClass}
              >
                {(options?.subjects ?? []).map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.code} — {subject.title}
                  </option>
                ))}
              </select>
            </SelectField>

            <SelectField label="Topic">
              <select
                value={topicId}
                onChange={(event) => setTopicId(event.target.value)}
                aria-label="Topic"
                className={inputClass}
              >
                <option value="">No specific topic</option>
                {topicChoices.map((topic) => (
                  <option key={topic.id} value={topic.id}>
                    {topic.unitTitle ? `${topic.unitTitle} — ` : ""}
                    {topic.title}
                  </option>
                ))}
              </select>
            </SelectField>

            {taskChoices.length > 0 && (
              <SelectField label="Task">
                <select
                  value={taskId}
                  onChange={(event) => setTaskId(event.target.value)}
                  aria-label="Task"
                  className={inputClass}
                >
                  <option value="">Not for a task</option>
                  {taskChoices.map((task) => (
                    <option key={task.id} value={task.id}>
                      {task.title}
                    </option>
                  ))}
                </select>
              </SelectField>
            )}

            <SelectField label="Planned duration">
              <div role="group" aria-label="Planned duration" className="flex gap-1.5">
                {DURATION_CHOICES.map((minutes) => (
                  <button
                    key={minutes}
                    type="button"
                    aria-pressed={plannedMinutes === minutes}
                    onClick={() => setPlannedMinutes(minutes)}
                    className={cn(
                      "h-8 rounded-sm border px-3 text-[13px] transition-colors",
                      plannedMinutes === minutes
                        ? "border-accent-600 bg-accent-50 text-accent-800 font-medium"
                        : "border-rule-strong text-ink-700 hover:bg-ink-50 bg-paper-raised",
                    )}
                  >
                    {minutes} m
                  </button>
                ))}
                <button
                  type="button"
                  aria-pressed={plannedMinutes === null}
                  onClick={() => setPlannedMinutes(null)}
                  className={cn(
                    "h-8 rounded-sm border px-3 text-[13px] transition-colors",
                    plannedMinutes === null
                      ? "border-accent-600 bg-accent-50 text-accent-800 font-medium"
                      : "border-rule-strong text-ink-700 hover:bg-ink-50 bg-paper-raised",
                  )}
                >
                  Open-ended
                </button>
              </div>
            </SelectField>

            <SelectField label="Objective" hint="Optional — becomes Focus Mode's headline">
              <input
                value={objective}
                onChange={(event) => setObjective(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    void start();
                  }
                }}
                placeholder="e.g. Work through §3.2 problems"
                aria-label="Objective"
                className={inputClass}
              />
            </SelectField>

            {error && (
              <p className="text-danger-700 text-xs" role="alert">
                {error}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <Button size="sm" variant="ghost" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button
                size="sm"
                variant="primary"
                loading={pending || options === null}
                disabled={!subjectId}
                onClick={() => void start()}
              >
                Start session
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

const inputClass =
  "h-8 w-full rounded-sm border border-rule-strong bg-paper-raised px-2 text-[13px] text-ink-900 outline-none focus:border-accent-400";

function SelectField({
  label,
  required = false,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <span className="text-2xs text-ink-600 font-medium tracking-[0.08em] uppercase">
          {label}
          {required && <span className="text-danger-600"> *</span>}
        </span>
        {hint && <span className="text-2xs text-ink-400">{hint}</span>}
      </div>
      {children}
    </div>
  );
}
