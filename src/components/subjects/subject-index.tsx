"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

import { createSubjectAction } from "@/app/(app)/subjects/actions";
import { Button } from "@/components/ui/button";
import { useAction } from "@/lib/use-action";
import type { SubjectAccent } from "@/lib/db/schema";
import { SUBJECT_ACCENTS } from "@/lib/validation/subjects";
import { cn } from "@/lib/utils";

export interface IndexSubject {
  id: string;
  code: string;
  title: string;
  accent: SubjectAccent;
  covered: number;
  total: number;
  archived?: boolean;
}

/**
 * The subjects index pane. A dense list, not a card grid: accent marker,
 * code, title, and one honest fraction per subject. Selection follows the
 * route so the workspace is deep-linkable.
 */
export function SubjectIndex({ subjects }: { subjects: IndexSubject[] }) {
  const pathname = usePathname();
  const [adding, setAdding] = useState(false);

  const active = subjects.filter((subject) => !subject.archived);
  const archived = subjects.filter((subject) => subject.archived);
  const [showArchived, setShowArchived] = useState(false);

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-baseline justify-between px-4 pt-5 pb-2">
        <p className="text-2xs text-ink-500 font-medium tracking-[0.08em] uppercase">Subjects</p>
        <p className="tnum text-2xs text-ink-500">{active.length}</p>
      </div>

      <nav aria-label="Subjects" className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        <ul>
          {active.map((subject) => {
            const selected = pathname === `/subjects/${subject.id}`;
            return (
              <li key={subject.id}>
                <Link
                  href={`/subjects/${subject.id}`}
                  aria-current={selected ? "page" : undefined}
                  className={cn(
                    "relative flex items-center gap-3 rounded-md px-2 py-2.5 transition-colors",
                    selected ? "bg-ink-100" : "hover:bg-ink-50",
                  )}
                >
                  {selected && (
                    <span
                      aria-hidden
                      className={cn(
                        "absolute top-1/2 left-0 h-7 w-[3px] -translate-y-1/2 rounded-full",
                        accentClass(subject.accent),
                      )}
                    />
                  )}
                  <span
                    aria-hidden
                    className={cn("size-2 shrink-0 rounded-[2px]", accentClass(subject.accent))}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="text-2xs text-ink-500 block font-mono tracking-wide uppercase">
                      {subject.code}
                    </span>
                    <span
                      className={cn(
                        "text-ink-900 block truncate text-[13px]",
                        selected && "font-medium",
                      )}
                    >
                      {subject.title}
                    </span>
                  </span>
                  <span className="tnum text-ink-500 shrink-0 text-xs">
                    {subject.total > 0 ? `${subject.covered}/${subject.total}` : "—"}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>

        {archived.length > 0 && (
          <div className="border-ink-100 mt-3 border-t pt-3">
            <button
              type="button"
              onClick={() => setShowArchived((value) => !value)}
              aria-expanded={showArchived}
              className="text-ink-500 hover:text-ink-800 flex w-full items-center gap-2 px-2 py-1.5 text-xs"
            >
              <span className="tnum">Archived ({archived.length})</span>
            </button>
            {showArchived && (
              <ul className="mt-1">
                {archived.map((subject) => (
                  <li key={subject.id}>
                    <Link
                      href={`/subjects/${subject.id}`}
                      className="hover:bg-ink-50 flex items-center gap-3 rounded-md px-2 py-2 transition-colors"
                    >
                      <span aria-hidden className="bg-ink-300 size-2 shrink-0 rounded-[2px]" />
                      <span className="min-w-0 flex-1">
                        <span className="text-2xs text-ink-400 block font-mono tracking-wide uppercase">
                          {subject.code}
                        </span>
                        <span className="text-ink-600 block truncate text-[13px]">
                          {subject.title}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </nav>

      <div className="border-rule border-t p-3">
        <AddSubjectForm open={adding} onOpenChange={setAdding} />
      </div>
    </div>
  );
}

/**
 * Subject creation, inline where the subject will live. Shared by the
 * index footer and the empty-state guidance.
 */
export function AddSubjectForm({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [title, setTitle] = useState("");
  const [accent, setAccent] = useState<SubjectAccent>("slate");
  const { run, pending, error } = useAction(createSubjectAction);

  if (!open) {
    return (
      <Button size="sm" className="w-full" onClick={() => onOpenChange(true)}>
        Add subject
      </Button>
    );
  }

  async function submit() {
    if (!code.trim() || !title.trim()) return;
    const result = await run({ code: code.trim(), title: title.trim(), accent });
    if (result.ok && result.data.id) {
      setCode("");
      setTitle("");
      onOpenChange(false);
      router.push(`/subjects/${result.data.id}`);
    }
  }

  return (
    <div className="space-y-2.5">
      <div className="flex gap-2">
        <input
          value={code}
          onChange={(event) => setCode(event.target.value.toUpperCase())}
          onKeyDown={(event) => event.key === "Enter" && void submit()}
          placeholder="CODE"
          aria-label="Subject code"
          className="border-rule-strong text-ink-950 placeholder:text-ink-400 focus:border-accent-400 bg-paper-raised h-8 w-24 shrink-0 rounded-sm border px-2 font-mono text-xs tracking-wide uppercase outline-none"
        />
        <input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          onKeyDown={(event) => event.key === "Enter" && void submit()}
          placeholder="Subject title"
          aria-label="Subject title"
          className="border-rule-strong text-ink-950 placeholder:text-ink-400 focus:border-accent-400 bg-paper-raised h-8 min-w-0 flex-1 rounded-sm border px-2 text-[13px] outline-none"
        />
      </div>
      <div className="flex items-center justify-between">
        <div role="group" aria-label="Accent" className="flex items-center gap-1.5">
          {SUBJECT_ACCENTS.map((value) => (
            <button
              key={value}
              type="button"
              aria-label={`Accent ${value}`}
              aria-pressed={accent === value}
              onClick={() => setAccent(value)}
              className={cn(
                "size-4 rounded-full border transition-transform",
                accent === value
                  ? "border-ink-800 ring-ink-400 ring-1 ring-offset-1"
                  : "border-transparent opacity-70 hover:opacity-100",
                accentClass(value),
              )}
            />
          ))}
        </div>
        <div className="flex items-center gap-2">
          <Button size="xs" variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button size="xs" variant="primary" loading={pending} onClick={() => void submit()}>
            Create
          </Button>
        </div>
      </div>
      {error && <p className="text-2xs text-danger-700">{error}</p>}
    </div>
  );
}

function accentClass(accent: SubjectAccent): string {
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
