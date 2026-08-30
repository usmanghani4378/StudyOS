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
 * The subjects index: a typographic navigation rail, not a card list.
 * One line per subject — mono code, title, honest fraction — separated by
 * hairlines. Selection is ink strength plus the subject's own accent
 * marker; blue stays out of it. Rendered twice from one state: a vertical
 * pane at lg+, a horizontal rail below it.
 */
export function SubjectIndex({ subjects }: { subjects: IndexSubject[] }) {
  const pathname = usePathname();
  const [adding, setAdding] = useState(false);

  const active = subjects.filter((subject) => !subject.archived);
  const archived = subjects.filter((subject) => subject.archived);
  const [showArchived, setShowArchived] = useState(false);

  return (
    <>
      {/* Vertical pane (lg+) */}
      <div className="border-rule hidden h-full flex-col lg:flex lg:w-[300px] lg:shrink-0 lg:border-r">
        <div className="flex items-baseline justify-between px-4 pt-5 pb-2">
          <p className="section-label">Subjects</p>
          <p className="num text-2xs text-ink-500">{active.length}</p>
        </div>

        <nav aria-label="Subjects" className="min-h-0 flex-1 overflow-y-auto pb-3">
          <ul>
            {active.map((subject) => (
              <li key={subject.id}>
                <IndexItem subject={subject} pathname={pathname} />
              </li>
            ))}
          </ul>

          {archived.length > 0 && (
            <div className="mt-4 px-3">
              <button
                type="button"
                onClick={() => setShowArchived((value) => !value)}
                aria-expanded={showArchived}
                className="text-ink-500 hover:text-ink-800 flex w-full items-center gap-2 py-1.5 text-xs"
              >
                Archived <span className="num">({archived.length})</span>
              </button>
              {showArchived && (
                <ul className="border-rule mt-1 border-t">
                  {archived.map((subject) => (
                    <li key={subject.id}>
                      <IndexItem subject={subject} pathname={pathname} quiet />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </nav>

        <div className="border-rule border-t px-3 py-2.5">
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="text-ink-500 hover:bg-ink-50 hover:text-ink-800 flex h-8 w-full items-center gap-2 rounded-xs px-1 text-left text-[13px] transition-colors"
          >
            <span aria-hidden className="text-ink-400">
              +
            </span>
            Add subject
          </button>
          {adding && (
            <div className="mt-2">
              <AddSubjectForm open onOpenChange={setAdding} />
            </div>
          )}
        </div>
      </div>

      {/* Horizontal rail (below lg) */}
      <div className="border-rule border-b lg:hidden">
        <nav aria-label="Subjects" className="flex items-center gap-1 overflow-x-auto px-2 py-1.5">
          {active.map((subject) => {
            const selected = pathname === `/subjects/${subject.id}`;
            return (
              <Link
                key={subject.id}
                href={`/subjects/${subject.id}`}
                aria-current={selected ? "page" : undefined}
                className={cn(
                  "flex shrink-0 items-baseline gap-1.5 border-b-2 px-2.5 py-2 text-[13px] whitespace-nowrap transition-colors",
                  selected
                    ? accentBorder(subject.accent)
                    : "text-ink-600 hover:text-ink-900 border-transparent",
                )}
              >
                <span className="num text-ink-500 text-[11px] tracking-wide">{subject.code}</span>
                <span className={cn(selected && "text-ink-950 font-medium")}>{subject.title}</span>
                {subject.total > 0 && (
                  <span className="num text-ink-400 text-[11px]">
                    {subject.covered}/{subject.total}
                  </span>
                )}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="text-ink-500 hover:text-ink-800 shrink-0 px-2.5 py-2 text-[13px]"
          >
            + Add
          </button>
        </nav>
        {adding && (
          <div className="border-rule border-t px-3 py-2.5">
            <AddSubjectForm open onOpenChange={setAdding} />
          </div>
        )}
      </div>
    </>
  );
}

function IndexItem({
  subject,
  pathname,
  quiet = false,
}: {
  subject: IndexSubject;
  pathname: string;
  quiet?: boolean;
}) {
  const selected = pathname === `/subjects/${subject.id}`;
  return (
    <Link
      href={`/subjects/${subject.id}`}
      aria-current={selected ? "page" : undefined}
      className={cn(
        "group border-rule relative flex items-baseline gap-2.5 border-b px-3 py-2.5 pr-2 transition-colors last:border-b-0",
        selected ? "bg-transparent" : "hover:bg-ink-50",
      )}
    >
      {selected && (
        <span
          aria-hidden
          className={cn(
            "absolute top-1/2 left-0 h-6 w-[2px] -translate-y-1/2",
            accentBg(subject.accent),
          )}
        />
      )}
      <span
        aria-hidden
        className={cn(
          "mt-1 size-1.5 shrink-0 self-start rounded-[2px]",
          quiet ? "bg-ink-300" : accentBg(subject.accent),
        )}
      />
      <span
        className={cn(
          "num w-16 shrink-0 truncate text-[11px] tracking-wide",
          quiet ? "text-ink-400" : "text-ink-500",
        )}
        title={subject.code}
      >
        {subject.code}
      </span>
      <span
        className={cn(
          "min-w-0 flex-1 truncate text-[13px]",
          selected ? "text-ink-950 font-medium" : quiet ? "text-ink-500" : "text-ink-700",
        )}
      >
        {subject.title}
      </span>
      <span className={cn("num shrink-0 text-xs", quiet ? "text-ink-400" : "text-ink-500")}>
        {subject.total > 0 ? `${subject.covered}/${subject.total}` : "—"}
      </span>
    </Link>
  );
}

/**
 * Subject creation, inline where the subject will live. Opened by the
 * index's quiet "+ Add subject" affordance (pane footer or rail).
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

  if (!open) return null;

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
          className="border-rule-strong text-ink-950 placeholder:text-ink-400 focus:border-accent-400 bg-paper-raised h-8 w-24 shrink-0 rounded-xs border px-2 font-mono text-xs tracking-wide uppercase outline-none"
        />
        <input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          onKeyDown={(event) => event.key === "Enter" && void submit()}
          placeholder="Subject title"
          aria-label="Subject title"
          className="border-rule-strong text-ink-950 placeholder:text-ink-400 focus:border-accent-400 bg-paper-raised h-8 min-w-0 flex-1 rounded-xs border px-2 text-[13px] outline-none"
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
                "size-3.5 rounded-[2px] border transition-colors",
                accent === value
                  ? "border-ink-800 ring-ink-400 ring-1 ring-offset-1"
                  : "border-transparent opacity-70 hover:opacity-100",
                accentBg(value),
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
      {error && (
        <p className="text-2xs text-danger-700" role="alert">
          {error}
        </p>
      )}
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

function accentBorder(accent: SubjectAccent): string {
  switch (accent) {
    case "slate":
      return "border-subject-slate text-ink-950";
    case "blue":
      return "border-subject-blue text-ink-950";
    case "green":
      return "border-subject-green text-ink-950";
    case "plum":
      return "border-subject-plum text-ink-950";
    case "rust":
      return "border-subject-rust text-ink-950";
  }
}
