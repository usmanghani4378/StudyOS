"use client";

import { useRef, useState } from "react";

import { createNodeAction } from "@/app/(app)/subjects/actions";
import { useAction } from "@/lib/use-action";
import type { CurriculumKind } from "@/lib/db/schema";
import { cn } from "@/lib/utils";

/**
 * The inline creation row at the end of a sibling group. Enter creates and
 * the form stays open with a cleared input — entering a whole syllabus is
 * a rapid, keyboard-only run. Escape or empty Enter closes.
 */
export function AddNodeForm({
  subjectId,
  parentId,
  kind,
  noun,
  open,
  onOpenChange,
  quiet = false,
}: {
  subjectId: string;
  parentId: string | null;
  kind: CurriculumKind;
  /** Display word: "unit", "topic", "subtopic". */
  noun: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Render as the quiet "+ Add …" row instead of an opened input. */
  quiet?: boolean;
}) {
  const [title, setTitle] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const { run, pending, error } = useAction(createNodeAction);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => onOpenChange(true)}
        className={cn(
          "text-ink-500 hover:bg-ink-50 hover:text-ink-800 flex h-8 w-full items-center gap-2 rounded-xs px-1 text-left text-[13px] transition-colors",
          quiet && "h-7 text-xs",
        )}
      >
        <span aria-hidden className="text-ink-400">
          +
        </span>
        Add {noun}
      </button>
    );
  }

  function close() {
    setTitle("");
    onOpenChange(false);
  }

  async function submit() {
    const next = title.trim();
    if (!next) {
      close();
      return;
    }
    const result = await run({ subjectId, parentId, kind, title: next });
    if (result.ok) {
      setTitle("");
      inputRef.current?.focus();
    }
  }

  return (
    <div className="py-1">
      <div className="flex items-center gap-2">
        <span aria-hidden className="border-rule-strong size-1.5 shrink-0 rounded-full border" />
        <input
          ref={inputRef}
          value={title}
          autoFocus
          disabled={pending}
          placeholder={`${noun[0]?.toUpperCase()}${noun.slice(1)} name…`}
          aria-label={`New ${noun} name`}
          onChange={(event) => setTitle(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              void submit();
            }
            if (event.key === "Escape") {
              event.preventDefault();
              close();
            }
          }}
          onBlur={() => {
            if (!title.trim()) close();
          }}
          className="border-rule-strong text-ink-950 placeholder:text-ink-400 bg-paper-raised h-7 w-full min-w-0 rounded-xs border px-2 text-[13px] outline-none disabled:opacity-60"
        />
      </div>
      {error && <p className="text-2xs text-danger-700 mt-1.5 pl-[14px]">{error}</p>}
    </div>
  );
}
