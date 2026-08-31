"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Plus } from "lucide-react";

import { PlanBlockDialog, type BlockDraft } from "@/components/study/plan-block-dialog";
import { TaskRow } from "@/components/today/tasks-panel";
import { Button } from "@/components/ui/button";
import type { BlockView } from "@/lib/services/sessions";
import type { TaskView } from "@/lib/services/tasks";

const PlannerCalendar = dynamic(
  () => import("@/components/planner/planner-calendar").then((m) => m.PlannerCalendar),
  {
    ssr: false,
    loading: () => (
      <div className="studyos-calendar bg-ink-25 border-rule h-[640px] rounded-md border min-[1100px]:h-[720px]" />
    ),
  },
);

/**
 * The planner: a time-grid calendar of study blocks beside the due rail.
 * Drag a planned block to reschedule it, drag its edge to change duration,
 * click it to edit, click an empty slot to plan there — all through the
 * existing block actions. Running/completed/cancelled blocks render as
 * read-only evidence.
 */
export function PlannerView({
  day,
  blocks,
  tasks,
}: {
  day: Date;
  blocks: BlockView[];
  tasks: TaskView[];
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<BlockDraft | null>(null);

  function openPlainCreate() {
    setDraft(null);
    setOpen(true);
  }
  function openCreateAt(start: Date) {
    setDraft({ subjectId: "", scheduledAt: start, plannedMinutes: null });
    setOpen(true);
  }
  function openEdit(block: BlockView) {
    setDraft({
      id: block.id,
      subjectId: block.subject?.id ?? "",
      subjectCode: block.subject?.code,
      topicId: block.topic?.id ?? null,
      topicTitle: block.topic?.title ?? null,
      scheduledAt: block.scheduledAt,
      plannedMinutes: block.plannedMinutes,
      objective: block.objective,
    });
    setOpen(true);
  }

  return (
    <div className="flex h-full flex-col">
      <header className="border-rule flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4 sm:px-8">
        <div>
          <p className="section-label">Planner</p>
          <p className="text-ink-500 mt-0.5 hidden text-xs sm:block">
            Drag a block to reschedule · drag an edge to resize · click a slot to plan there
          </p>
        </div>
        <Button size="sm" onClick={openPlainCreate}>
          <Plus size={13} aria-hidden /> Add block
        </Button>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-1 min-[1100px]:grid-cols-[1fr_260px]">
        <div className="min-w-0 px-5 py-5 sm:px-8">
          <PlannerCalendar
            initialBlocks={blocks}
            initialDate={toIsoDay(day)}
            onEditBlock={openEdit}
            onCreateAt={openCreateAt}
          />
        </div>

        <aside
          aria-label="Due around this day"
          className="border-rule min-w-0 border-t px-5 py-5 min-[1100px]:border-t-0 min-[1100px]:border-l min-[1100px]:px-6"
        >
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

      <PlanBlockDialog open={open} onOpenChange={(next) => !next && setOpen(false)} draft={draft} />
    </div>
  );
}

function toIsoDay(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}
