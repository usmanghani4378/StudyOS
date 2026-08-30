"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Check, MoreHorizontal, Play } from "lucide-react";

import {
  cancelSessionAction,
  deleteBlockAction,
  reorderBlocksAction,
  startSessionAction,
} from "@/lib/actions/study";
import { PlanBlockDialog, type BlockDraft } from "@/components/study/plan-block-dialog";
import { Button, IconButton } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverItem, PopoverTrigger } from "@/components/ui/popover";
import type { BlockView } from "@/lib/services/sessions";
import { formatClock, formatDurationMs, formatMinutes } from "@/lib/dates";
import { useAction } from "@/lib/use-action";
import { accentText } from "@/components/study/accents";
import { cn } from "@/lib/utils";

/**
 * The day as a time map. Blocks occupy vertical space proportional to
 * their duration at their actual time; hours rule the sheet, half-hours
 * whisper; the now-line marks the instrument's position when the selected
 * day is today.
 *
 * Dragging a planned block onto another planned block swaps their time
 * slots through the existing reorder service — the scheduling contract
 * (reassigning the day's existing planned slots) is exactly the one the
 * service already enforces, expressed as a permutation. Precise time
 * changes stay in the block menu's Edit dialog.
 */

const PX_PER_HOUR = 64;
const PX_PER_MIN = PX_PER_HOUR / 60;
const GUTTER = 56;

type Placed = {
  block: BlockView;
  start: number; // minutes from midnight
  minutes: number;
  lane: number;
  lanes: number;
};

export function DaySheet({
  blocks: serverBlocks,
  dayKey,
  todayKey,
  now,
}: {
  blocks: BlockView[];
  dayKey: string;
  todayKey: string;
  now: Date;
}) {
  const [blocks, setBlocks] = useState(serverBlocks);
  const [editing, setEditing] = useState<BlockView | null>(null);

  useEffect(() => setBlocks(serverBlocks), [serverBlocks]);

  const reorder = useAction(reorderBlocksAction);
  const placed = useMemo(() => place(blocks), [blocks]);

  // Axis range: the day's own blocks padded an hour, floored to whole
  // hours; a quiet 8:00–20:00 for open days.
  const { axisStart, axisEnd } = useMemo(() => {
    if (placed.length === 0) return { axisStart: 8 * 60, axisEnd: 20 * 60 };
    const first = Math.min(...placed.map((item) => item.start));
    const last = Math.max(...placed.map((item) => item.start + item.minutes));
    const start = Math.max(0, Math.floor((first - 60) / 60) * 60);
    const end = Math.min(24 * 60, Math.ceil((last + 60) / 60) * 60);
    return { axisStart: start, axisEnd: Math.max(start + 6 * 60, end) };
  }, [placed]);

  const hours = useMemo(() => {
    const list: number[] = [];
    for (let m = axisStart; m < axisEnd; m += 60) list.push(m);
    return list;
  }, [axisStart, axisEnd]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  // Only planned blocks join the sortable set — exactly the population the
  // reorder service accepts. (Registered everything before, which made the
  // service refuse days that also held completed blocks.)
  const plannedIds = useMemo(
    () =>
      blocks
        .filter((block) => block.status === "planned")
        .sort((a, b) => a.scheduledAt.getTime() - b.scheduledAt.getTime())
        .map((block) => block.id),
    [blocks],
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const from = plannedIds.indexOf(String(active.id));
    const to = plannedIds.indexOf(String(over.id));
    if (from === -1 || to === -1) return;

    // Slot swap: exchange two entries of the time-ordered id list. The
    // service assigns slots in list order, so the pair trades times and
    // every other block keeps its own.
    const ordered = [...plannedIds];
    const fromId = ordered[from];
    const toId = ordered[to];
    if (!fromId || !toId) return;
    ordered[from] = toId;
    ordered[to] = fromId;
    const slotTimes = plannedIds.map(
      (id) => blocks.find((block) => block.id === id)?.scheduledAt.getTime() ?? 0,
    );

    setBlocks((current) =>
      current.map((block) => {
        const index = ordered.indexOf(block.id);
        return index === -1 || !slotTimes[index]
          ? block
          : { ...block, scheduledAt: new Date(slotTimes[index]) };
      }),
    );
    void reorder.run({ dayKey, orderedIds: ordered });
  }

  const isToday = dayKey === todayKey;

  return (
    <div>
      <div
        className="relative"
        style={{ height: (axisEnd - axisStart) * PX_PER_MIN }}
        role="group"
        aria-label="Day timeline"
      >
        {/* Hour rules with mono labels; half-hour whispers between */}
        {hours.map((minute) => (
          <div key={minute}>
            <div
              aria-hidden
              className="border-rule absolute right-0 border-t"
              style={{ left: GUTTER, top: (minute - axisStart) * PX_PER_MIN }}
            />
            <span
              className="num text-ink-500 absolute w-10 text-right text-[11px]"
              style={{ left: 0, top: (minute - axisStart) * PX_PER_MIN - 7 }}
            >
              {minuteLabel(minute)}
            </span>
            {minute + 30 < axisEnd && (
              <div
                aria-hidden
                className="border-rule/60 absolute right-0 border-t border-dashed"
                style={{ left: GUTTER, top: (minute + 30 - axisStart) * PX_PER_MIN }}
              />
            )}
          </div>
        ))}

        {isToday && <NowLine axisStart={axisStart} axisEnd={axisEnd} initial={now} />}

        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={plannedIds}>
            <div className="absolute top-0 right-2 bottom-0 left-14">
              {placed.map((item) =>
                item.block.status === "planned" ? (
                  <SortableBlock
                    key={item.block.id}
                    item={item}
                    axisStart={axisStart}
                    onEdit={() => setEditing(item.block)}
                  />
                ) : (
                  <SheetBlock
                    key={item.block.id}
                    item={item}
                    axisStart={axisStart}
                    onEdit={() => setEditing(item.block)}
                  />
                ),
              )}
            </div>
          </SortableContext>
        </DndContext>
      </div>

      {reorder.error && (
        <p className="text-danger-700 mt-3 text-xs" role="alert">
          {reorder.error}
        </p>
      )}

      <PlanBlockDialog
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        draft={
          editing
            ? ({
                id: editing.id,
                subjectId: editing.subject?.id ?? "",
                subjectCode: editing.subject?.code,
                topicId: editing.topic?.id ?? null,
                topicTitle: editing.topic?.title ?? null,
                scheduledAt: editing.scheduledAt,
                plannedMinutes: editing.plannedMinutes,
                objective: editing.objective,
              } satisfies BlockDraft)
            : null
        }
      />
    </div>
  );
}

/** Greedy lane assignment so overlapping blocks split the width honestly. */
function place(blocks: BlockView[]): Placed[] {
  const items = blocks
    .map((block) => {
      const start = block.scheduledAt.getHours() * 60 + block.scheduledAt.getMinutes();
      const minutes =
        block.plannedMinutes ??
        (block.actualMs !== null ? Math.max(15, Math.round(block.actualMs / 60_000)) : 30);
      return { block, start, end: start + minutes, minutes, lane: 0, lanes: 1 };
    })
    .sort((a, b) => a.start - b.start || a.end - b.end);

  const clusters: (typeof items)[] = [];
  let cluster: typeof items = [];
  let clusterEnd = -1;
  for (const item of items) {
    if (cluster.length > 0 && item.start >= clusterEnd) {
      clusters.push(cluster);
      cluster = [];
    }
    cluster.push(item);
    clusterEnd = Math.max(clusterEnd, item.end);
  }
  if (cluster.length > 0) clusters.push(cluster);

  for (const group of clusters) {
    const laneEnds: number[] = [];
    for (const item of group) {
      let lane = laneEnds.findIndex((end) => end <= item.start);
      if (lane === -1) lane = laneEnds.length;
      laneEnds[lane] = item.end;
      item.lane = lane;
    }
    for (const item of group) item.lanes = Math.max(1, laneEnds.length);
  }
  return items;
}

function minuteLabel(minute: number): string {
  return `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
}

/**
 * The now line. Position established from the server clock, then ticked
 * once a minute inside this component only — nothing else re-renders.
 * Hidden when outside the sheet's range.
 */
function NowLine({
  axisStart,
  axisEnd,
  initial,
}: {
  axisStart: number;
  axisEnd: number;
  initial: Date;
}) {
  const [now, setNow] = useState(initial);

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(interval);
  }, []);

  const minute = now.getHours() * 60 + now.getMinutes();
  if (minute < axisStart || minute > axisEnd) return null;
  const top = (minute - axisStart) * PX_PER_MIN;

  return (
    <div aria-hidden className="absolute right-0 left-0" style={{ top }}>
      <span className="num text-accent-700 absolute left-0 w-10 -translate-y-1/2 text-right text-[11px] font-medium">
        {formatClock(now)}
      </span>
      <span className="bg-accent-600 absolute right-0 left-14 h-[2px]" />
      <span className="border-paper bg-accent-600 absolute left-14 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2" />
    </div>
  );
}

/** A planned block: draggable (slot-swap), startable, editable. */
function SortableBlock({
  item,
  axisStart,
  onEdit,
}: {
  item: Placed;
  axisStart: number;
  onEdit: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging, isOver } =
    useSortable({ id: item.block.id });

  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }}>
      <SheetBlock
        item={item}
        axisStart={axisStart}
        onEdit={onEdit}
        dragging={isDragging}
        swapTarget={isOver}
        dragHandleProps={{ ...attributes, ...listeners }}
      />
    </div>
  );
}

function SheetBlock({
  item,
  axisStart,
  onEdit,
  dragging = false,
  swapTarget = false,
  dragHandleProps,
}: {
  item: Placed;
  axisStart: number;
  onEdit: () => void;
  dragging?: boolean;
  swapTarget?: boolean;
  dragHandleProps?: Record<string, unknown>;
}) {
  const router = useRouter();
  const { block } = item;
  const start = useAction(startSessionAction);

  const top = (item.start - axisStart) * PX_PER_MIN;
  const height = Math.max(40, item.minutes * PX_PER_MIN - 3);
  const widthPct = 100 / item.lanes;

  const status = block.status;
  const isDone = status === "completed";
  const isCancelled = status === "cancelled";
  const isRunning = status === "active" || status === "paused";
  const quiet = isDone || isCancelled;

  async function handleStart() {
    const result = await start.run({
      subjectId: block.subject?.id ?? "",
      blockId: block.id,
      topicId: block.topic?.id ?? null,
      taskId: block.task?.id ?? null,
    });
    if (result.ok) router.push("/focus");
  }

  return (
    <div
      {...(dragHandleProps as object)}
      style={{
        position: "absolute",
        top,
        height,
        left: `${item.lane * widthPct}%`,
        width: `calc(${widthPct}% - 6px)`,
      }}
      className={cn(
        "group overflow-hidden rounded-xs border px-3 py-1.5 select-none",
        dragHandleProps && "cursor-grab active:cursor-grabbing",
        isCancelled
          ? "border-rule border-dashed opacity-60"
          : isDone
            ? "border-rule"
            : isRunning
              ? "border-accent-600 bg-accent-50 z-30"
              : "bg-paper-raised border-rule hover:border-rule-strong",
        dragging && "border-rule-strong z-40 opacity-80",
        swapTarget && "border-accent-600 border-dashed",
      )}
    >
      {/* Subject accent spine */}
      <span
        aria-hidden
        className={cn("absolute inset-y-0 left-0 w-[2px]", quiet && "opacity-40")}
        style={{ backgroundColor: `var(--color-subject-${block.subject?.accent ?? "slate"})` }}
      />

      <div className="flex h-full flex-col justify-center">
        <p className="truncate text-[13px] leading-tight">
          <span
            className={cn(
              "num text-[11px] font-medium tracking-wide uppercase",
              accentText(block.subject?.accent),
              quiet && "text-ink-400!",
            )}
          >
            {block.subject?.code ?? "STUDY"}
          </span>
          {block.topic && (
            <span className={cn("ml-1.5", quiet ? "text-ink-400" : "text-ink-950 font-medium")}>
              {block.topic.title}
            </span>
          )}
        </p>

        <p
          className={cn("num mt-0.5 truncate text-[11px]", quiet ? "text-ink-400" : "text-ink-500")}
        >
          {formatClock(block.scheduledAt)}
          {block.plannedMinutes !== null && ` · ${formatMinutes(block.plannedMinutes)}`}
          {isDone && block.actualMs !== null && (
            <>
              {" · "}
              <span className="text-success-700 inline-flex items-center gap-0.5">
                <Check size={10} aria-hidden /> {formatDurationMs(block.actualMs)}
              </span>
            </>
          )}
          {isCancelled && " · cancelled"}
        </p>

        {block.objective && !quiet && height > 58 && (
          <p className="text-ink-500 mt-0.5 truncate text-[11px]">{block.objective}</p>
        )}
      </div>

      {status === "planned" && (
        <div className="absolute top-1 right-1 flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
          <Button
            size="xs"
            variant="ghost"
            className="h-6 px-1.5 text-[11px]"
            onClick={() => void handleStart()}
            loading={start.pending}
          >
            <Play size={10} aria-hidden /> Start
          </Button>
          <SheetMenu onEdit={onEdit} block={block} />
        </div>
      )}
      {isRunning && (
        <Link
          href="/focus"
          className="text-accent-700 absolute top-1 right-2 flex items-center gap-1.5 text-[11px] font-medium"
        >
          <span aria-hidden className="bg-success-600 status-dot" />
          {status === "paused" ? "Paused" : "Running"}
        </Link>
      )}

      {start.error && (
        <p className="text-danger-700 absolute bottom-0.5 left-3 text-[10px]" role="alert">
          {start.error}
        </p>
      )}
    </div>
  );
}

function SheetMenu({ onEdit, block }: { onEdit: () => void; block: BlockView }) {
  const [open, setOpen] = useState(false);
  const cancel = useAction(cancelSessionAction);
  const remove = useAction(deleteBlockAction);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <IconButton label="Block actions" className="size-6">
          <MoreHorizontal size={12} aria-hidden />
        </IconButton>
      </PopoverTrigger>
      <PopoverContent align="end">
        <PopoverItem
          onSelect={() => {
            setOpen(false);
            onEdit();
          }}
        >
          Edit block
        </PopoverItem>
        <PopoverItem
          destructive
          disabled={cancel.pending || remove.pending}
          onSelect={() => {
            setOpen(false);
            void (block.plannedMinutes !== null && block.status === "planned"
              ? remove.run(block.id)
              : cancel.run(block.id));
          }}
        >
          Delete block
        </PopoverItem>
      </PopoverContent>
    </Popover>
  );
}
