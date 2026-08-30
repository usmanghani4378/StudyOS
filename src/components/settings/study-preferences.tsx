"use client";

import { useState } from "react";

import { setDailyTargetAction } from "@/lib/actions/study";
import { Button } from "@/components/ui/button";
import { useAction } from "@/lib/use-action";

/**
 * The one preference that shapes Today: the daily study target. It is a
 * personal commitment, not a gamified streak — a number the day's progress
 * bar is measured against.
 */
export function StudyPreferences({ targetMinutes }: { targetMinutes: number }) {
  const [draft, setDraft] = useState(String(targetMinutes));
  const save = useAction(setDailyTargetAction);

  const dirty = Number(draft) !== targetMinutes;

  return (
    <div className="px-5 py-4">
      <div className="flex items-center gap-3">
        <input
          type="number"
          min={15}
          max={720}
          step={15}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          aria-label="Daily study target in minutes"
          className="tnum border-rule-strong text-ink-900 focus:border-accent-400 bg-paper-raised h-8 w-24 rounded-sm border px-2 text-[13px] outline-none"
        />
        <span className="text-ink-600 text-[13px]">minutes per day</span>
        <Button
          size="xs"
          variant="primary"
          className="ml-auto"
          loading={save.pending}
          disabled={!dirty}
          onClick={() => void save.run({ minutes: Number(draft) })}
        >
          Save
        </Button>
      </div>
      <p className="text-2xs text-ink-500 mt-2 leading-5">
        Today measures studied time against this target. Currently{" "}
        {Math.floor(targetMinutes / 60) > 0
          ? `${Math.floor(targetMinutes / 60)} h${targetMinutes % 60 ? ` ${targetMinutes % 60} m` : ""}`
          : `${targetMinutes} m`}
        .
      </p>
      {save.error && <p className="text-danger-700 mt-2 text-xs">{save.error}</p>}
    </div>
  );
}
