"use client";

import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

/**
 * Click-to-edit text — the rename mechanism across the outline. Enter
 * commits, Escape cancels, blur commits. Empty input cancels rather than
 * saving a nameless node.
 */
export function InlineText({
  value,
  onCommit,
  label,
  className,
  inputClassName,
}: {
  value: string;
  onCommit: (next: string) => Promise<void> | void;
  /** Announced to assistive tech, e.g. "Rename Thermal Physics". */
  label: string;
  className?: string;
  inputClassName?: string;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editing]);

  function cancel() {
    setDraft(value);
    setEditing(false);
  }

  async function commit() {
    const next = draft.trim();
    setEditing(false);
    if (!next || next === value) {
      setDraft(value);
      return;
    }
    setDraft(next);
    await onCommit(next);
  }

  if (!editing) {
    return (
      <button
        type="button"
        onClick={() => {
          setDraft(value);
          setEditing(true);
        }}
        aria-label={`${label} (rename)`}
        className={cn(
          "hover:bg-ink-100 truncate rounded-xs px-1 py-0.5 text-left transition-colors",
          className,
        )}
        title={value}
      >
        {value}
      </button>
    );
  }

  return (
    <input
      ref={inputRef}
      value={draft}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={() => void commit()}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          void commit();
        }
        if (event.key === "Escape") {
          event.preventDefault();
          cancel();
        }
      }}
      aria-label={label}
      className={cn(
        "border-accent-400 text-ink-950 bg-paper-raised w-full min-w-0 rounded-xs border px-1 py-0.5 outline-none",
        inputClassName ?? className,
      )}
    />
  );
}
