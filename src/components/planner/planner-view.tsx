"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ChevronLeft, ChevronRight, GripVertical, Plus } from "lucide-react";

import { reorderBlocksAction } from "@/lib/actions/study";
import { BlockRow } from "@/components/study/block-row";
import { PlanBlockDialog } from "@/components/study/plan-block-dialog";
import { TaskRow } from "@/components/today/tasks-panel";
import { IconButton } from "@/components/ui/button";
import type { BlockView } from "@/lib/services/sessions";
import type { TaskView } from "@/lib/services/tasks";
import {
  addDays,
  dayKey as toDayKey,
  formatDurationMs,
  formatMinutes,
  formatShortDate,
  weekDays,
} from "@/lib/dates";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";

/**
 * The planner: day-focused, not a calendar clone. A week strip shows where
 * study time is allocated; the selected day is a timeline of blocks that
 * can be dragged (or keyboard-reordered) to reshuffle the day's time slots.
 * Beside it, the tasks that are due — planning is about work, not dates.
 */
export function PlannerView({
  day,
  blocks: serverBlocks,
  weekMinutes,
  tasks,
  todayKey,
}: {
  day: Date;
  blocks: BlockView[];
  weekMinutes: number[];
  tasks: TaskView[];
  todayKey: string;
}) {
  const [blocks, setBlocks] = useState(serverBlocks);
  const [dialogOpen, setDialogOpen] = useState(false);
  const reorder = useAction(reorderBlocksAction);

  /* Optimistic mirror; server refresh confirms. */
  useEffect(() => {
    setBlocks(serverBlocks);
  }, [serverBlocks]);

  const key = toDayKey(day);
  const isToday = key === todayKey;

  const plannedMinutes = blocks.reduce((sum, block) => sum + (block.plannedMinutes ?? 0), 0);
  const completedMs = blocks.reduce((sum, block) => sum + (block.actualMs ?? 0), 0);
  const remaining = blocks.filter((block) => block.status === "planned");

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const from = blocks.findIndex((block) => block.id === active.id);
    const to = blocks.findIndex((block) => block.id === over.id);
    if (from === -1 || to === -1) return;

    const ordered = arrayMove(blocks, from, to);
    setBlocks(ordered);
    void reorder.run({ dayKey: key, orderedIds: ordered.map((block) => block.id) });
  }

  return (
    <div className="mx-auto w-full max-w-[1060px] px-8 py-10">
      <header className="flex items-start justify-between gap-6">
        <div>
          <p className="text-2xs text-ink-500 font-medium tracking-[0.08em] uppercase">Planner</p>
          <h1 className="text-ink-950 mt-1.5 text-xl font-semibold tracking-tight">
            {isToday ? "Today" : formatShortDate(day)}
          </h1>
          <p className="text-ink-500 mt-0.5 text-[13px]">
            {blocks.length === 0
              ? "Nothing planned — the day is open."
              : `${formatMinutes(plannedMinutes)} planned across ${blocks.length} ${blocks.length === 1 ? "block" : "blocks"}`}
          </p>
        </div>
        <DayNav day={day} todayKey={todayKey} />
      </header>

      <WeekStrip day={day} weekMinutes={weekMinutes} todayKey={todayKey} />

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_300px]">
        <section>
          {blocks.length === 0 ? (
            <div className="border-rule-strong bg-paper-raised rounded-md border border-dashed px-5 py-8 text-center">
              <p className="text-ink-700 text-[13px]">No study blocks this day.</p>
              <p className="text-2xs text-ink-500 mt-0.5">
                Plan time for a subject — blocks launch straight into Focus Mode.
              </p>
              <PlanBlockButton onOpen={setDialogOpen} />
            </div>
          ) : (
            <>
              <div className="border-rule bg-paper-raised rounded-md border px-4">
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragEnd={handleDragEnd}
                >
                  <SortableContext
                    items={blocks.map((block) => block.id)}
                    strategy={verticalListSortingStrategy}
                  >
                    {blocks.map((block) => (
                      <SortableBlockRow key={block.id} block={block} />
                    ))}
                  </SortableContext>
                </DndContext>
                <div className="border-ink-100 border-t pt-1">
                  <PlanBlockButton onOpen={setDialogOpen} quiet />
                </div>
              </div>

              {reorder.error && (
                <p className="text-danger-700 mt-3 text-xs" role="alert">
                  {reorder.error}
                </p>
              )}

              <div className="border-rule text-2xs text-ink-500 mt-4 flex flex-wrap items-center gap-x-6 gap-y-1 border-t pt-3">
                <span className="tnum">Planned {formatMinutes(plannedMinutes)}</span>
                <span className="tnum">
                  Completed {completedMs > 0 ? formatDurationMs(completedMs) : "0 m"}
                </span>
                <span className="tnum">
                  Remaining{" "}
                  {formatMinutes(
                    remaining.reduce((sum, block) => sum + (block.plannedMinutes ?? 0), 0),
                  )}
                </span>
              </div>
            </>
          )}
        </section>

        <aside>
          <h2 className="text-2xs text-ink-500 mb-3 font-medium tracking-[0.08em] uppercase">
            Due around this day
          </h2>
          {tasks.length === 0 ? (
            <p className="text-ink-500 text-[13px] leading-6">No tasks due. Add them from Today.</p>
          ) : (
            <ul className="border-rule bg-paper-raised rounded-md border px-3">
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

function PlanBlockButton({
  onOpen,
  quiet = false,
}: {
  onOpen: (open: boolean) => void;
  quiet?: boolean;
}) {
  return (
    <div className={quiet ? "py-1" : "mt-5"}>
      <button
        type="button"
        onClick={() => onOpen(true)}
        className={cn(
          "text-ink-500 hover:bg-ink-50 hover:text-ink-800 flex h-8 w-full items-center gap-2 rounded-sm px-1 text-left text-[13px] transition-colors",
          quiet && "h-7 text-xs",
        )}
      >
        <Plus size={13} aria-hidden className="text-ink-400" />
        Plan study time
      </button>
    </div>
  );
}

function SortableBlockRow({ block }: { block: BlockView }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: block.id,
  });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(isDragging && "opacity-60")}
    >
      <BlockRow
        block={block}
        handle={
          block.status === "planned" ? (
            <IconButton
              label={`Reorder ${block.subject?.code ?? "block"}`}
              className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
              {...attributes}
              {...listeners}
            >
              <GripVertical size={13} aria-hidden />
            </IconButton>
          ) : (
            <span aria-hidden className="w-7 shrink-0" />
          )
        }
      />
    </div>
  );
}

function DayNav({ day, todayKey }: { day: Date; todayKey: string }) {
  const prev = toDayKey(addDays(day, -1));
  const next = toDayKey(addDays(day, 1));
  const isToday = toDayKey(day) === todayKey;

  return (
    <div className="flex items-center gap-1">
      <Link
        href={`/plan?date=${prev}`}
        aria-label="Previous day"
        className="border-rule-strong text-ink-600 hover:bg-ink-50 bg-paper-raised inline-flex size-8 items-center justify-center rounded-sm border"
      >
        <ChevronLeft size={14} aria-hidden />
      </Link>
      {!isToday && (
        <Link
          href="/plan"
          className="border-rule-strong text-ink-700 hover:bg-ink-50 bg-paper-raised mx-1 inline-flex h-8 items-center rounded-sm border px-3 text-[13px]"
        >
          Today
        </Link>
      )}
      <Link
        href={`/plan?date=${next}`}
        aria-label="Next day"
        className="border-rule-strong text-ink-600 hover:bg-ink-50 bg-paper-raised inline-flex size-8 items-center justify-center rounded-sm border"
      >
        <ChevronRight size={14} aria-hidden />
      </Link>
    </div>
  );
}

function WeekStrip({
  day,
  weekMinutes,
  todayKey,
}: {
  day: Date;
  weekMinutes: number[];
  todayKey: string;
}) {
  const days = weekDays(day);
  const maxMinutes = Math.max(60, ...weekMinutes);

  return (
    <div className="mt-6 grid grid-cols-7 gap-1.5" role="group" aria-label="Week">
      {days.map((weekDay, index) => {
        const key = toDayKey(weekDay);
        const selected = key === toDayKey(day);
        const isToday = key === todayKey;
        const minutes = weekMinutes[index] ?? 0;
        return (
          <Link
            key={key}
            href={`/plan?date=${key}`}
            aria-current={selected ? "date" : undefined}
            className={cn(
              "rounded-md border px-2 py-2.5 text-center transition-colors",
              selected
                ? "border-accent-600 bg-accent-50"
                : "border-rule hover:bg-ink-50 bg-paper-raised",
            )}
          >
            <p className="text-2xs text-ink-500 tracking-wide uppercase">
              {weekDay.toLocaleDateString("en-GB", { weekday: "short" })}
              {isToday && (
                <span aria-hidden className="text-accent-600 ml-1">
                  ·
                </span>
              )}
            </p>
            <p
              className={cn(
                "tnum mt-0.5 text-sm",
                selected ? "text-ink-950 font-semibold" : "text-ink-800",
              )}
            >
              {weekDay.getDate()}
            </p>
            <p className="tnum text-2xs text-ink-500 mt-1">
              {minutes > 0 ? formatMinutes(minutes) : "—"}
            </p>
            <span
              aria-hidden
              className="bg-ink-100 mt-1.5 block h-[3px] overflow-hidden rounded-sm"
            >
              <span
                className="bg-accent-400 block h-full"
                style={{ width: `${minutes > 0 ? Math.max(6, (minutes / maxMinutes) * 100) : 0}%` }}
              />
            </span>
          </Link>
        );
      })}
    </div>
  );
}
