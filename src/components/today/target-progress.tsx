"use client";

import { useState } from "react";

import { setDailyTargetAction } from "@/lib/actions/study";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { formatDurationMs, formatMinutes } from "@/lib/dates";
import { useAction } from "@/lib/use-action";

/**
 * Date line + today's honest progress: studied time against the target.
 * The target itself is editable in place — one number, one popover.
 */
export function TargetProgress({
  studiedMs,
  targetMinutes,
}: {
  studiedMs: number;
  targetMinutes: number;
}) {
  const [draft, setDraft] = useState(String(targetMinutes));
  const save = useAction(setDailyTargetAction);

  const targetMs = targetMinutes * 60_000;
  const ratio = targetMs > 0 ? Math.min(1, studiedMs / targetMs) : 0;
  const reached = studiedMs >= targetMs && studiedMs > 0;

  return (
    <div className="flex items-end justify-between gap-6">
      <div>
        <h1 className="text-ink-950 text-xl font-semibold tracking-tight">Today</h1>
        <p className="text-ink-500 mt-0.5 text-[13px]">{dateLine(new Date())}</p>
      </div>

      <div className="text-right">
        <p className="tnum text-ink-800 text-[13px]">
          <span className="text-ink-950 font-medium">{formatDurationMs(studiedMs)}</span>
          <span className="text-ink-500">
            {" "}
            of {formatMinutes(targetMinutes)} target
          </span>
        </p>
        <div className="mt-1.5 flex items-center justify-end gap-2.5">
          <span aria-hidden className="bg-ink-200 h-[3px] w-40 overflow-hidden rounded-sm">
            <span
              className={reached ? "bg-success-600 block h-full" : "bg-accent-600 block h-full"}
              style={{ width: `${ratio * 100}%` }}
            />
          </span>
          <Popover>
            <PopoverTrigger
              className="text-2xs text-ink-400 decoration-ink-300 hover:text-ink-700 underline underline-offset-4"
              aria-label="Change daily target"
            >
              Change target
            </PopoverTrigger>
            <PopoverContent align="end" className="w-[240px] p-3">
              <p className="text-2xs text-ink-600 mb-2 font-medium tracking-[0.08em] uppercase">
                Daily study target
              </p>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={15}
                  max={720}
                  step={15}
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  aria-label="Daily target in minutes"
                  className="tnum border-ink-300 text-ink-900 focus:border-accent-400 h-8 w-20 rounded-sm border bg-white px-2 text-[13px] outline-none"
                />
                <span className="text-ink-500 text-xs">minutes</span>
                <Button
                  size="xs"
                  variant="primary"
                  className="ml-auto"
                  loading={save.pending}
                  disabled={Number(draft) === targetMinutes}
                  onClick={() => void save.run({ minutes: Number(draft) })}
                >
                  Save
                </Button>
              </div>
              {save.error && <p className="text-2xs text-danger-700 mt-2">{save.error}</p>}
            </PopoverContent>
          </Popover>
        </div>
      </div>
    </div>
  );
}

function dateLine(date: Date): string {
  return date.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}
