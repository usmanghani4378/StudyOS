"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";

import { DaySheet } from "@/components/planner/day-sheet";
import { WeekRuler } from "@/components/planner/week-ruler";
import { PlanBlockDialog } from "@/components/study/plan-block-dialog";
import { TaskRow } from "@/components/today/tasks-panel";
import { Button } from "@/components/ui/button";
import type { BlockView } from "@/lib/services/sessions";
import type { TaskView } from "@/lib/services/tasks";
import {
  addDays,
  dayKey as toDayKey,
  formatDurationMs,
  formatMinutes,
  formatShortDate,
} from "@/lib/dates";

/**
 * The planner as a schedule sheet: a week ruler, the selected day as a
 * spatial time map, and the due rail as a quiet secondary column. Planning
 * answers "how is my time arranged?" — so time has geometry here, unlike
 * Today's ledger.
 */
export function PlannerView({
  day,
  blocks,
  weekMinutes,
  tasks,
  todayKey,
  now,
}: {
  day: Date;
  blocks: BlockView[];
  weekMinutes: number[];
  tasks: TaskView[];
  todayKey: string;
  now: Date;
}) {
  const [dialogOpen, setDialogOpen] = useState(false);

  const key = toDayKey(day);
  const isToday = key === todayKey;

  const plannedMinutes = blocks.reduce((sum, block) => sum + (block.plannedMinutes ?? 0), 0);
  const completedMs = blocks.reduce((sum, block) => sum + (block.actualMs ?? 0), 0);
  const remainingMinutes = blocks
    .filter((block) => block.status === "planned")
    .reduce((sum, block) => sum + (block.plannedMinutes ?? 0), 0);

  return (
    <div className="mx-auto w-full max-w-[1060px] px-5 py-10 sm:px-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-ink-500 text-xs">Planner</p>
          <h1 className="text-ink-950 mt-1 text-xl font-semibold tracking-tight">
            {isToday ? "Today" : formatShortDate(day)}
          </h1>
          <p className="text-ink-500 mt-0.5 text-[13px]">
            {blocks.length === 0
              ? "Nothing planned — the day is open."
              : `${formatMinutes(plannedMinutes)} planned across ${blocks.length} ${blocks.length === 1 ? "block" : "blocks"}`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <DayNav day={day} todayKey={todayKey} />
          <Button size="sm" onClick={() => setDialogOpen(true)}>
            <Plus size={13} aria-hidden /> Add block
          </Button>
        </div>
      </header>

      <WeekRuler day={day} weekMinutes={weekMinutes} todayKey={todayKey} />

      <div className="mt-8 grid gap-10 min-[1100px]:grid-cols-[1fr_260px] min-[1100px]:gap-12">
        <section aria-label="Day timeline">
          {blocks.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-24 text-center">
              <p className="text-ink-600 text-sm">No study blocks this day.</p>
              <p className="text-ink-500 max-w-[42ch] text-[13px] leading-6">
                Plan time for a subject — blocks launch straight into Focus Mode.
              </p>
              <Button size="sm" variant="secondary" onClick={() => setDialogOpen(true)}>
                <Plus size={13} aria-hidden /> Add block
              </Button>
            </div>
          ) : (
            <>
              <DaySheet blocks={blocks} dayKey={key} todayKey={todayKey} now={now} />

              <div className="border-rule text-ink-500 mt-5 flex flex-wrap items-center gap-x-6 gap-y-1 border-t pt-3 text-xs">
                <span className="num">Planned {formatMinutes(plannedMinutes)}</span>
                <span className="num">
                  Completed {completedMs > 0 ? formatDurationMs(completedMs) : "0 m"}
                </span>
                <span className="num">Remaining {formatMinutes(remainingMinutes)}</span>
                <span className="text-ink-400 ml-auto hidden sm:inline">
                  Drag a block onto another to swap their times
                </span>
              </div>
            </>
          )}
        </section>

        <aside aria-label="Due around this day" className="min-w-0">
          <h2 className="section-label mb-1">Due around this day</h2>
          {tasks.length === 0 ? (
            <p className="text-ink-500 text-[13px] leading-6">Nothing due. Add tasks from Today.</p>
          ) : (
            <ul>
              {tasks.map((view) => (
                <TaskRow key={view.task.id} view={view} />
              ))}
            </ul>
          )}
        </aside>
      </div>

      <PlanBlockDialog open={dialogOpen} onOpenChange={setDialogOpen} draft={null} />
    </div>
  );
}

function DayNav({ day, todayKey }: { day: Date; todayKey: string }) {
  const prev = toDayKey(addDays(day, -1));
  const next = toDayKey(addDays(day, 1));
  const isToday = toDayKey(day) === todayKey;

  const step =
    "border-rule-strong text-ink-600 hover:bg-ink-50 hover:text-ink-900 bg-paper-raised inline-flex size-8 items-center justify-center rounded-xs border transition-colors";

  return (
    <div className="flex items-center gap-1">
      <Link href={`/plan?date=${prev}`} aria-label="Previous day" className={step}>
        <ChevronLeft size={14} aria-hidden />
      </Link>
      {!isToday && (
        <Link
          href="/plan"
          className="border-rule-strong text-ink-700 hover:bg-ink-50 bg-paper-raised mx-0.5 inline-flex h-8 items-center rounded-xs border px-3 text-[13px] transition-colors"
        >
          Today
        </Link>
      )}
      <Link href={`/plan?date=${next}`} aria-label="Next day" className={step}>
        <ChevronRight size={14} aria-hidden />
      </Link>
    </div>
  );
}
