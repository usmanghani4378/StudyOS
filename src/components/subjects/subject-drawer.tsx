"use client";

import { useEffect, useState } from "react";

import {
  deleteSubjectAction,
  setSubjectArchivedAction,
  updateSubjectAction,
} from "@/app/(app)/subjects/actions";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { DrawerContent, DrawerRoot } from "@/components/ui/drawer";
import type { Subject, SubjectAccent } from "@/lib/db/schema";
import { useAction } from "@/lib/use-action";
import { SUBJECT_ACCENTS } from "@/lib/validation/subjects";
import { cn } from "@/lib/utils";

/**
 * Subject settings: code, title, accent, notes, archive, delete. Opened
 * from the workspace header. Saving is explicit here (unlike outline
 * renames) because several fields change at once.
 */
export function SubjectDrawer({
  subject,
  topicCount,
  open,
  onOpenChange,
  onDeleted,
}: {
  subject: Subject;
  topicCount: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called after the subject is deleted, to leave its workspace. */
  onDeleted: () => void;
}) {
  const [code, setCode] = useState(subject.code);
  const [title, setTitle] = useState(subject.title);
  const [accent, setAccent] = useState<SubjectAccent>(subject.accent);
  const [notes, setNotes] = useState(subject.notes ?? "");
  const [confirming, setConfirming] = useState(false);

  const save = useAction(updateSubjectAction);
  const archive = useAction(setSubjectArchivedAction);
  const remove = useAction(deleteSubjectAction);

  useEffect(() => {
    if (open) {
      setCode(subject.code);
      setTitle(subject.title);
      setAccent(subject.accent);
      setNotes(subject.notes ?? "");
    }
  }, [open, subject]);

  const dirty =
    code.trim().toUpperCase() !== subject.code ||
    title.trim() !== subject.title ||
    accent !== subject.accent ||
    notes !== (subject.notes ?? "");

  async function handleSave() {
    const result = await save.run({
      id: subject.id,
      code: code.trim().toUpperCase(),
      title: title.trim(),
      accent,
      notes: notes.trim(),
    });
    if (result.ok) onOpenChange(false);
  }

  async function handleArchive() {
    const result = await archive.run(subject.id, subject.status !== "archived");
    if (result.ok) onOpenChange(false);
  }

  async function handleDelete() {
    const result = await remove.run(subject.id);
    if (result.ok) {
      setConfirming(false);
      onOpenChange(false);
      onDeleted();
    }
  }

  return (
    <DrawerRoot open={open} onOpenChange={onOpenChange}>
      <DrawerContent
        title={subject.title}
        kicker="Subject settings"
        footer={
          <div className="flex items-center justify-between">
            <Button
              size="sm"
              variant="ghost"
              className="text-danger-700 hover:bg-danger-50"
              onClick={() => setConfirming(true)}
            >
              Delete subject…
            </Button>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="ghost" onClick={handleArchive} loading={archive.pending}>
                {subject.status === "archived" ? "Restore" : "Archive"}
              </Button>
              <Button
                size="sm"
                variant="primary"
                onClick={() => void handleSave()}
                loading={save.pending}
                disabled={!dirty}
              >
                Save changes
              </Button>
            </div>
          </div>
        }
      >
        <div className="space-y-5">
          <Field label="Code" hint="Letters, digits, hyphens — e.g. PHYS-201">
            <input
              value={code}
              onChange={(event) => setCode(event.target.value.toUpperCase())}
              aria-label="Subject code"
              className="border-rule-strong text-ink-950 focus:border-accent-400 bg-paper-raised h-8 w-full rounded-sm border px-2 font-mono text-xs tracking-wide uppercase outline-none"
            />
          </Field>

          <Field label="Title">
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              aria-label="Subject title"
              className="border-rule-strong text-ink-950 focus:border-accent-400 bg-paper-raised h-8 w-full rounded-sm border px-2 text-[13px] outline-none"
            />
          </Field>

          <Field label="Accent" hint="Used for the index marker and coverage bar">
            <div role="group" aria-label="Accent" className="flex items-center gap-2">
              {SUBJECT_ACCENTS.map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-label={`Accent ${value}`}
                  aria-pressed={accent === value}
                  onClick={() => setAccent(value)}
                  className={cn(
                    "size-5 rounded-full border transition-transform",
                    accent === value
                      ? "border-ink-800 ring-ink-400 ring-1 ring-offset-1"
                      : "border-transparent opacity-70 hover:opacity-100",
                    accentBg(value),
                  )}
                />
              ))}
            </div>
          </Field>

          <Field label="Syllabus notes" hint="Exam board, paper code, weightings">
            <textarea
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              aria-label="Syllabus notes"
              rows={5}
              className="border-rule-strong text-ink-900 focus:border-accent-400 bg-paper-raised w-full resize-y rounded-sm border px-2 py-1.5 text-[13px] leading-6 outline-none"
            />
          </Field>

          {(save.error || archive.error) && (
            <p className="text-danger-700 text-xs">{save.error ?? archive.error}</p>
          )}
        </div>
      </DrawerContent>

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={`Delete ${subject.title}?`}
        body={
          topicCount > 0
            ? `This permanently removes the subject and its curriculum — ${topicCount} ${topicCount === 1 ? "topic" : "topics"} and subtopics. This cannot be undone.`
            : "This permanently removes the subject. This cannot be undone."
        }
        confirmLabel="Delete subject"
        pending={remove.pending}
        onConfirm={() => void handleDelete()}
      />
    </DrawerRoot>
  );
}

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
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <label className="text-2xs text-ink-600 font-medium tracking-[0.08em] uppercase">
          {label}
        </label>
        {hint && <span className="text-2xs text-ink-400">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

function accentBg(accent: SubjectAccent): string {
  switch (accent) {
    case "slate":
      return "bg-subject-slate";
    case "blue":
      return "bg-subject-blue";
    case "green":
      return "bg-subject-green";
    case "plum":
      return "bg-subject-plum";
    case "rust":
      return "bg-subject-rust";
  }
}
