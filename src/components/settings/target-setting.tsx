"use client";

import { useState } from "react";

import { setDailyTargetAction } from "@/lib/actions/study";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { formatMinutes } from "@/lib/dates";
import { useAction } from "@/lib/use-action";

/**
 * The daily-target definition row: the current commitment stated as a
 * mono value, edited in place through the same small popover Today uses.
 * One number, one action — no form chrome.
 */
export function TargetSetting({ targetMinutes }: { targetMinutes: number }) {
  const [draft, setDraft] = useState(String(targetMinutes));
  const save = useAction(setDailyTargetAction);
  const [open, setOpen] = useState(false);

  return (
    <>
      <span className="num text-ink-950 text-[13px] font-medium">
        {formatMinutes(targetMinutes)}
      </span>
      <Popover open={open} onOpenChange={(next) => setOpen(next)}>
        <PopoverTrigger
          className="text-ink-400 decoration-ink-300 hover:text-ink-800 ml-3 text-xs underline underline-offset-4"
          aria-label="Change daily target"
        >
          Change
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
    </>
  );
}
