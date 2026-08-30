"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MoreHorizontal, Play } from "lucide-react";

import { cancelSessionAction, deleteBlockAction, startSessionAction } from "@/lib/actions/study";
import { PlanBlockDialog } from "@/components/study/plan-block-dialog";
import { Button, IconButton } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverItem, PopoverTrigger } from "@/components/ui/popover";
import type { BlockView } from "@/lib/services/sessions";
import { formatDurationMs, formatMinutes, formatClock } from "@/lib/dates";
import { useAction } from "@/lib/use-action";
import { useMinuteClock } from "@/components/study/use-minute-clock";
import { accentText } from "@/components/study/accents";
import { cn } from "@/lib/utils";

/**
 * Today's plan as a timetable, not a list-in-a-box: a mono time rail
 * against a hairline spine, square rows, one status/action column. The
 * planner keeps its own row renderer (R4 will unify the two).
 */
export function Timetable({ blocks, now }: { blocks: BlockView[]; now: Date }) {
  // Server time seeds the marker; the minute tick keeps it honest on an
  // open tab without re-rendering anything else on the page.
  const liveNow = useMinuteClock(now);

  if (blocks.length === 0) {
    return (
      <p className="text-ink-500 mt-1 text-sm leading-6">
        No blocks planned.{" "}
        <Link
          href="/plan"
          className="text-accent-700 hover:text-accent-800 underline underline-offset-4"
        >
          Open the planner
        </Link>{" "}
        to shape the day, or start studying right away.
      </p>
    );
  }

  const running = blocks.some((block) => block.status === "active" || block.status === "paused");

  // The now-marker: the instrument's current position in the day. Shown
  // only while the schedule is actually "around" now — not at 6 a.m. before
  // a 9 a.m. plan, and never when the running row already marks it.
  const first = blocks[0];
  const last = blocks[blocks.length - 1];
  const firstStart = first ? first.scheduledAt.getTime() : 0;
  const lastEnd = last ? last.scheduledAt.getTime() + (last.plannedMinutes ?? 0) * 60_000 : 0;
  const nearSchedule =
    liveNow.getTime() >= firstStart - 30 * 60_000 && liveNow.getTime() <= lastEnd + 15 * 60_000;
  const showNow = nearSchedule && !running;
  let nowIndex = -1;
  if (showNow) {
    nowIndex = blocks.findIndex((block) => block.scheduledAt.getTime() > liveNow.getTime());
    if (nowIndex === -1) nowIndex = blocks.length;
  }

  return (
    <div>
      {blocks.map((block, index) => (
        <div key={block.id}>
          {showNow && index === nowIndex && <NowMarker now={liveNow} />}
          <TimetableRow block={block} />
        </div>
      ))}
      {showNow && nowIndex === blocks.length && <NowMarker now={liveNow} />}
    </div>
  );
}

function NowMarker({ now }: { now: Date }) {
  return (
    <div aria-hidden className="timetable-row my-1.5 items-center! py-0!">
      <time className="num text-accent-700 text-2xs font-medium">now</time>
      <span className="flex items-center gap-2">
        <span className="bg-accent-200 h-px flex-1" />
        <span className="num text-ink-500 text-2xs">{formatClock(now)}</span>
      </span>
    </div>
  );
}

function TimetableRow({ block }: { block: BlockView }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const start = useAction(startSessionAction);

  const dimmed = block.status === "cancelled";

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
    <div className={cn("timetable-row group", dimmed && "opacity-60")}>
      <time>{formatClock(block.scheduledAt)}</time>

      <div className="flex min-w-0 items-baseline justify-between gap-4">
        <div className="min-w-0">
          <p className="truncate text-[13px]">
            <span
              className={cn(
                "num text-2xs font-medium tracking-wide uppercase",
                accentText(block.subject?.accent),
                dimmed && "text-ink-400!",
              )}
            >
              {block.subject?.code ?? "STUDY"}
            </span>
            {block.topic && (
              <span className={cn("ml-2", dimmed ? "text-ink-400" : "text-ink-800")}>
                {block.topic.title}
              </span>
            )}
            {block.objective && (
              <span className="text-ink-500 text-2xs ml-2 hidden sm:inline">
                · {block.objective}
              </span>
            )}
          </p>
          {block.status === "completed" && block.actualMs !== null && (
            <p className="num text-ink-500 text-2xs mt-0.5">
              studied {formatDurationMs(block.actualMs)}
              {block.plannedMinutes !== null &&
                ` of ${formatMinutes(block.plannedMinutes)} planned`}
            </p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {block.plannedMinutes !== null && block.status === "planned" && (
            <span className="num text-ink-500 text-2xs">{formatMinutes(block.plannedMinutes)}</span>
          )}
          {block.status === "planned" && (
            <>
              <Button
                size="xs"
                variant="ghost"
                className="hover-reveal"
                onClick={() => void handleStart()}
                loading={start.pending}
              >
                <Play size={11} aria-hidden /> Start
              </Button>
              <BlockMenu
                open={menuOpen}
                onOpenChange={setMenuOpen}
                onEdit={() => setEditing(true)}
                block={block}
              />
            </>
          )}
          {(block.status === "active" || block.status === "paused") && (
            <Link
              href="/focus"
              className="text-accent-700 hover:text-accent-800 text-2xs flex items-center gap-1.5 font-medium"
            >
              <span aria-hidden className="bg-success-600 status-dot" />
              {block.status === "paused" ? "Paused" : "Running"}
            </Link>
          )}
          {block.status === "completed" && (
            <span className="num text-success-700 text-2xs flex items-center gap-1.5">
              <span aria-hidden className="bg-success-600 status-dot" />
              done
            </span>
          )}
          {block.status === "cancelled" && <span className="text-ink-400 text-2xs">cancelled</span>}
        </div>
      </div>

      {start.error && (
        <p className="text-2xs text-danger-700" role="alert">
          {start.error}
        </p>
      )}

      <PlanBlockDialog
        open={editing}
        onOpenChange={setEditing}
        draft={{
          id: block.id,
          subjectId: block.subject?.id ?? "",
          subjectCode: block.subject?.code,
          topicId: block.topic?.id ?? null,
          topicTitle: block.topic?.title ?? null,
          scheduledAt: block.scheduledAt,
          plannedMinutes: block.plannedMinutes,
          objective: block.objective,
        }}
      />
    </div>
  );
}

function BlockMenu({
  open,
  onOpenChange,
  onEdit,
  block,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: () => void;
  block: BlockView;
}) {
  const cancel = useAction(cancelSessionAction);
  const remove = useAction(deleteBlockAction);

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <IconButton label="Block actions" className="hover-reveal size-6">
          <MoreHorizontal size={13} aria-hidden />
        </IconButton>
      </PopoverTrigger>
      <PopoverContent align="end">
        <PopoverItem
          onSelect={() => {
            onOpenChange(false);
            onEdit();
          }}
        >
          Edit block
        </PopoverItem>
        <PopoverItem
          destructive
          disabled={cancel.pending || remove.pending}
          onSelect={() => {
            onOpenChange(false);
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
