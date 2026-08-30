"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, MoreHorizontal, Play } from "lucide-react";

import { cancelSessionAction, deleteBlockAction, startSessionAction } from "@/lib/actions/study";
import { PlanBlockDialog } from "@/components/study/plan-block-dialog";
import { Button, IconButton } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverItem, PopoverTrigger } from "@/components/ui/popover";
import type { BlockView } from "@/lib/services/sessions";
import { formatDurationMs, formatMinutes, formatTimeRange } from "@/lib/dates";
import { useAction } from "@/lib/use-action";
import { accentText } from "@/components/study/accents";
import { cn } from "@/lib/utils";

/**
 * One planned study block as a timeline row: mono time range, subject code
 * in its accent, topic, objective, then the action the row exists for —
 * Start. Completed blocks state what actually happened (planned vs actual,
 * neutrally). `draggable` adds the reorder handle when used in the planner.
 */
export function BlockRow({
  block,
  handle,
}: {
  block: BlockView;
  /** Drag handle supplied by sortable contexts (the planner). */
  handle?: ReactNode;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const start = useAction(startSessionAction);

  const range = formatTimeRange(block.scheduledAt, block.plannedMinutes ?? 0);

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
    <div className="group border-ink-100 flex items-center gap-3 border-b py-2.5 last:border-b-0">
      {handle}

      <span className="tnum text-ink-600 w-[92px] shrink-0 font-mono text-xs">{range}</span>

      <span
        aria-hidden
        className="size-1.5 shrink-0 rounded-[2px]"
        style={{ backgroundColor: `var(--color-subject-${block.subject?.accent ?? "slate"})` }}
      />

      <div className="min-w-0 flex-1">
        <p className="text-ink-900 truncate text-[13px]">
          <span
            className={cn(
              "text-2xs font-mono tracking-wide uppercase",
              accentText(block.subject?.accent),
            )}
          >
            {block.subject?.code ?? "STUDY"}
          </span>
          {block.topic && <span className="text-ink-800 ml-2">{block.topic.title}</span>}
          {block.objective && <span className="text-ink-500 ml-2">· {block.objective}</span>}
        </p>
        {block.status === "completed" && block.actualMs !== null && (
          <p className="tnum text-2xs text-ink-500 mt-0.5">
            Studied {formatDurationMs(block.actualMs)}
            {block.plannedMinutes !== null && ` of ${formatMinutes(block.plannedMinutes)} planned`}
          </p>
        )}
        {block.status === "cancelled" && <p className="text-2xs text-ink-400 mt-0.5">Cancelled</p>}
      </div>

      {block.status === "planned" && (
        <div className="flex shrink-0 items-center gap-1.5">
          <Button
            size="xs"
            variant="primary"
            onClick={() => void handleStart()}
            loading={start.pending}
          >
            <Play size={12} aria-hidden /> Start
          </Button>
          <BlockMenu
            open={menuOpen}
            onOpenChange={setMenuOpen}
            onEdit={() => setEditing(true)}
            block={block}
          />
        </div>
      )}
      {block.status === "completed" && (
        <span className="tnum text-2xs text-success-700 flex shrink-0 items-center gap-1">
          <Check size={12} aria-hidden /> Done
        </span>
      )}
      {(block.status === "active" || block.status === "paused") && (
        <Link
          href="/focus"
          className="text-2xs text-accent-700 hover:text-accent-800 flex shrink-0 items-center gap-1.5 font-medium"
        >
          <span aria-hidden className="bg-success-600 size-1.5 rounded-full" />
          {block.status === "paused" ? "Paused" : "Running"}
        </Link>
      )}

      {start.error && (
        <p className="text-2xs text-danger-700 shrink-0" role="alert">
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
        <IconButton label="Block actions">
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
