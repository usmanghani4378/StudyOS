"use client";

import { useEffect, useState } from "react";

import { createBlockAction, updateBlockAction } from "@/lib/actions/study";
import { readStartOptionsAction } from "@/lib/actions/study";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { atTime, dayKey, parseDayKey, timeInputValue } from "@/lib/dates";
import { useAction } from "@/lib/use-action";
import { DURATION_CHOICES } from "@/lib/validation/sessions";
import { cn } from "@/lib/utils";

export interface BlockDraft {
  id?: string;
  subjectId: string;
  subjectCode?: string;
  topicId?: string | null;
  topicTitle?: string | null;
  scheduledAt: Date;
  plannedMinutes: number | null;
  objective?: string | null;
}

/**
 * Create or edit a planned study block. Date + time + duration + academic
 * context; Enter adds. Editing keeps it honest: only planned blocks open
 * here (the service refuses the rest).
 */
export function PlanBlockDialog({
  open,
  onOpenChange,
  draft,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Null creates a new block from scratch. */
  draft: BlockDraft | null;
}) {
  const create = useAction(createBlockAction);
  const update = useAction(updateBlockAction);

  const [dateValue, setDateValue] = useState("");
  const [timeValue, setTimeValue] = useState("");
  const [minutes, setMinutes] = useState<number | null>(50);
  const [subjectId, setSubjectId] = useState("");
  const [topicId, setTopicId] = useState("");
  const [objective, setObjective] = useState("");
  const [subjects, setSubjects] = useState<{ id: string; code: string; title: string }[]>([]);
  const [topics, setTopics] = useState<
    { id: string; title: string; subjectId: string; unitTitle: string | null }[]
  >([]);

  useEffect(() => {
    if (!open) return;
    void readStartOptionsAction().then((options) => {
      setSubjects(options.subjects);
      setTopics(options.topics);
      if (draft) {
        // Create-prefill drafts (no id) may carry a slot time without a
        // subject — fall back to the first option, like a blank create.
        setSubjectId(draft.id ? draft.subjectId : draft.subjectId || options.subjects[0]?.id || "");
        setTopicId(draft.topicId ?? "");
      } else {
        setSubjectId((current) => current || options.subjects[0]?.id || "");
        setTopicId("");
      }
    });
    if (draft) {
      setDateValue(dayKey(draft.scheduledAt));
      setTimeValue(timeInputValue(draft.scheduledAt));
      setMinutes(draft.plannedMinutes);
      setObjective(draft.objective ?? "");
    } else {
      setDateValue(dayKey(new Date()));
      setTimeValue("19:00");
      setMinutes(50);
      setObjective("");
    }
  }, [open, draft]);

  const topicChoices = topics.filter((topic) => topic.subjectId === subjectId);

  async function submit() {
    if (!draft) return;
    const day = parseDayKey(dateValue);
    const at = day ? atTime(day, timeValue) : null;
    if (!at) return;

    if (!subjectId) return;

    if (draft?.id) {
      const result = await update.run({
        id: draft.id,
        scheduledAt: at.getTime(),
        plannedMinutes: minutes,
        topicId: topicId || null,
        objective: objective.trim() || undefined,
      });
      if (result.ok) onOpenChange(false);
    } else {
      const result = await create.run({
        subjectId,
        topicId: topicId || null,
        scheduledAt: at.getTime(),
        plannedMinutes: minutes,
        objective: objective.trim() || undefined,
      });
      if (result.ok) onOpenChange(false);
    }
  }

  const error = create.error ?? update.error;
  const pending = create.pending || update.pending;
  const editing = Boolean(draft?.id);
  const needsSubject = !editing;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={editing ? "Edit study block" : "Plan a study block"}
        description={
          draft?.id && draft.subjectCode
            ? `For ${draft.subjectCode}${draft.topicTitle ? ` — ${draft.topicTitle}` : ""}.`
            : "A block reserves time; starting it records the session."
        }
        className="max-w-[440px]"
      >
        <div className="space-y-4">
          {needsSubject && (
            <Field label="Subject">
              <select
                value={subjectId}
                onChange={(event) => {
                  setSubjectId(event.target.value);
                  setTopicId("");
                }}
                aria-label="Subject"
                className={inputClass}
              >
                {subjects.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.code} — {subject.title}
                  </option>
                ))}
              </select>
            </Field>
          )}

          <div className="grid grid-cols-2 gap-3">
            <Field label="Date">
              <input
                type="date"
                value={dateValue}
                onChange={(event) => setDateValue(event.target.value)}
                aria-label="Date"
                className={inputClass}
              />
            </Field>
            <Field label="Start time">
              <input
                type="time"
                value={timeValue}
                onChange={(event) => setTimeValue(event.target.value)}
                aria-label="Start time"
                className={inputClass}
              />
            </Field>
          </div>

          <Field label="Duration">
            <div role="group" aria-label="Duration" className="flex gap-1.5">
              {DURATION_CHOICES.map((choice) => (
                <button
                  key={choice}
                  type="button"
                  aria-pressed={minutes === choice}
                  onClick={() => setMinutes(choice)}
                  className={cn(
                    "h-8 rounded-sm border px-3 text-[13px] transition-colors",
                    minutes === choice
                      ? "border-accent-600 bg-accent-50 text-accent-800 font-medium"
                      : "border-rule-strong text-ink-700 hover:bg-ink-50 bg-paper-raised",
                  )}
                >
                  {choice} m
                </button>
              ))}
              <input
                type="number"
                min={5}
                max={480}
                step={5}
                value={minutes ?? ""}
                placeholder="Custom"
                onChange={(event) =>
                  setMinutes(event.target.value === "" ? null : Number(event.target.value))
                }
                aria-label="Custom duration in minutes"
                className="tnum border-rule-strong text-ink-900 focus:border-accent-400 bg-paper-raised h-8 w-24 rounded-sm border px-2 text-[13px] outline-none"
              />
            </div>
          </Field>

          <Field label="Topic">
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
          </Field>

          <Field label="Objective" hint="Optional">
            <input
              value={objective}
              onChange={(event) => setObjective(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  void submit();
                }
              }}
              placeholder="What this block is for"
              aria-label="Objective"
              className={inputClass}
            />
          </Field>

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
              loading={pending}
              disabled={needsSubject && !subjectId}
              onClick={() => void submit()}
            >
              {editing ? "Save block" : "Add block"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

const inputClass =
  "h-8 w-full rounded-sm border border-rule-strong bg-paper-raised px-2 text-[13px] text-ink-900 outline-none focus:border-accent-400";

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <span className="section-label mb-1.5 block">
        {label}
        {hint && <span className="text-ink-400 ml-2 font-normal">{hint}</span>}
      </span>
      {children}
    </div>
  );
}
