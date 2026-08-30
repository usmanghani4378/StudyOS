"use client";

import { useState } from "react";

import { setDailyTargetAction } from "@/lib/actions/study";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { formatLongDate } from "@/lib/dates";
import { formatDurationMs, formatMinutes } from "@/lib/dates";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";

/**
 * The page's editorial header: date with real hierarchy, today's studied
 * time as the prominent mono figure, target secondary. Progress is a
 * hairline measurement along the page's full width — not a chunky bar.
 */
export function TodayHeader({
  studiedMs,
  targetMinutes,
  now,
}: {
  studiedMs: number;
  targetMinutes: number;
  now: Date;
}) {
  const targetMs = targetMinutes * 60_000;
  const ratio = targetMs > 0 ? Math.min(1, studiedMs / targetMs) : 0;
  const reached = studiedMs >= targetMs && studiedMs > 0;

  return (
    <header>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-ink-950 text-xl font-semibold tracking-tight">Today</h1>
          <p className="text-ink-600 mt-1 text-base">{formatLongDate(now)}</p>
        </div>

        <div className="sm:text-right">
          <p className="num text-ink-950 text-2xl font-light tracking-tight">
            {studiedMs === 0 ? "0 m" : formatDurationMs(studiedMs)}
          </p>
          <p className="text-ink-500 mt-1 text-xs">
            of {formatMinutes(targetMinutes)} target
            <TargetEditor targetMinutes={targetMinutes} />
          </p>
        </div>
      </div>

      {/* Hairline measurement: studied time laid against the target. */}
      <div
        className="bg-rule relative mt-5 h-[2px] w-full"
        role="progressbar"
        aria-label="Studied time against daily target"
        aria-valuemin={0}
        aria-valuemax={targetMs}
        aria-valuenow={Math.round(studiedMs)}
      >
        <span
          aria-hidden
          className={cn(
            "absolute inset-y-0 left-0 transition-[width] duration-500 ease-out",
            reached ? "bg-success-600" : "bg-ink-900",
          )}
          style={{ width: `${ratio * 100}%` }}
        />
        <span aria-hidden className="bg-rule-strong absolute -top-[3px] right-0 h-2 w-px" />
      </div>
    </header>
  );
}

/** Target editing stays in place — one number, one popover. */
function TargetEditor({ targetMinutes }: { targetMinutes: number }) {
  const [draft, setDraft] = useState(String(targetMinutes));
  const save = useAction(setDailyTargetAction);

  return (
    <Popover>
      <PopoverTrigger className="text-ink-400 decoration-ink-300 hover:text-ink-800 ml-1.5 underline underline-offset-4">
        change
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[232px] p-3">
        <p className="section-label mb-2">Daily study target</p>
        <div className="flex items-center gap-2">
          <input
            type="number"
            min={15}
            max={720}
            step={15}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            aria-label="Daily target in minutes"
            className="num border-rule-strong text-ink-900 focus:border-accent-400 bg-paper-raised h-8 w-20 rounded-xs border px-2 text-[13px] outline-none"
          />
          <span className="text-ink-500 text-xs">minutes</span>
          <Button
            size="xs"
            className="ml-auto"
            loading={save.pending}
            disabled={Number(draft) === targetMinutes}
            onClick={() => void save.run({ minutes: Number(draft) })}
          >
            Save
          </Button>
        </div>
        {save.error && (
          <p className="text-2xs text-danger-700 mt-2" role="alert">
            {save.error}
          </p>
        )}
      </PopoverContent>
    </Popover>
  );
}
