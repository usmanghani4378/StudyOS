import type { Metadata } from "next";

import { ActiveSessionPanel } from "@/components/today/active-session-panel";
import { StudyTimeSummary } from "@/components/today/study-time-summary";
import { TargetProgress } from "@/components/today/target-progress";
import { TasksPanel } from "@/components/today/tasks-panel";
import { BlockRow } from "@/components/study/block-row";
import { getDailyTargetMinutes } from "@/lib/services/settings";
import { readTodayOverview } from "@/lib/services/sessions";
import { readTodayTasks } from "@/lib/services/tasks";
import { formatMinutes, formatTimeRange } from "@/lib/dates";
import { todayNav } from "@/lib/navigation";

export const metadata: Metadata = {
  title: todayNav.label,
};

/**
 * Today answers one question — "What should I do right now?" — in a strict
 * hierarchy: where the day stands, what is running (or starts next), what
 * is planned, what needs attention, and what the week holds. Different
 * structures for different information; no card grid.
 */
export default function TodayPage() {
  const targetMinutes = getDailyTargetMinutes();
  const overview = readTodayOverview(targetMinutes);
  const tasks = readTodayTasks();

  const nextBlockLabel = overview.nextBlock
    ? `${formatTimeRange(overview.nextBlock.scheduledAt, overview.nextBlock.plannedMinutes ?? 0)} · ${overview.nextBlock.subject?.code ?? "Study"}${overview.nextBlock.topic ? ` — ${overview.nextBlock.topic.title}` : ""}`
    : null;

  return (
    <div className="mx-auto w-full max-w-[960px] px-8 py-10">
      <TargetProgress studiedMs={overview.todayMs} targetMinutes={targetMinutes} />

      <div className="mt-6 space-y-6">
        <ActiveSessionPanel active={overview.active} nextBlockLabel={nextBlockLabel} />

        {(overview.missedBlocks.length > 0 || overview.revisionDueCount > 0) && (
          <AttentionList
            missedCount={overview.missedBlocks.length}
            firstMissed={
              overview.missedBlocks[0]
                ? {
                    label: `${overview.missedBlocks[0].subject?.code ?? "Study"}${overview.missedBlocks[0].topic ? ` — ${overview.missedBlocks[0].topic.title}` : ""}`,
                    planned: overview.missedBlocks[0].plannedMinutes,
                  }
                : null
            }
            revisionCount={overview.revisionDueCount}
          />
        )}

        <section>
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="text-2xs text-ink-500 font-medium tracking-[0.08em] uppercase">
              Planned today
            </h2>
            {overview.blocksToday.length > 0 && (
              <p className="tnum text-2xs text-ink-500">
                {formatMinutes(
                  overview.blocksToday
                    .filter((block) => block.status === "planned")
                    .reduce((sum, block) => sum + (block.plannedMinutes ?? 0), 0),
                )}{" "}
                planned
              </p>
            )}
          </div>

          {overview.blocksToday.length === 0 ? (
            <div className="border-rule-strong bg-paper-raised rounded-md border border-dashed px-5 py-6 text-center">
              <p className="text-ink-700 text-[13px]">Your day is open.</p>
              <p className="text-2xs text-ink-500 mt-0.5">
                Plan study time in the planner, or start studying right away.
              </p>
            </div>
          ) : (
            <div className="border-rule bg-paper-raised rounded-md border px-4">
              {overview.blocksToday.map((block) => (
                <BlockRow key={block.id} block={block} />
              ))}
            </div>
          )}
        </section>

        <div className="grid gap-8 md:grid-cols-2">
          <TasksPanel
            due={tasks.due}
            undated={tasks.undated}
            completedToday={tasks.completedToday}
          />
          <StudyTimeSummary weekMs={overview.weekMs} bySubject={overview.bySubject} />
        </div>

        {overview.todaySessions.length > 0 && (
          <section>
            <h2 className="text-2xs text-ink-500 mb-3 font-medium tracking-[0.08em] uppercase">
              Studied today
            </h2>
            <ul className="border-rule bg-paper-raised rounded-md border px-4">
              {overview.todaySessions.map((view) => (
                <li
                  key={view.session.id}
                  className="border-ink-100 flex items-center justify-between gap-4 border-b py-2.5 last:border-b-0"
                >
                  <span className="text-ink-800 truncate text-[13px]">
                    <span className="text-2xs text-ink-500 font-mono tracking-wide uppercase">
                      {view.subject?.code ?? "STUDY"}
                    </span>
                    {view.topic && <span className="ml-2">{view.topic.title}</span>}
                  </span>
                  <span className="tnum text-ink-600 shrink-0 text-xs">
                    {view.session.startedAt
                      ? view.session.startedAt.toLocaleTimeString("en-GB", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : ""}{" "}
                    · {formatDuration(view.elapsedMs)}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}

function formatDuration(ms: number): string {
  const minutes = Math.max(1, Math.round(ms / 60_000));
  if (minutes < 60) return `${minutes} m`;
  return `${Math.floor(minutes / 60)} h ${minutes % 60} m`;
}

function AttentionList({
  missedCount,
  firstMissed,
  revisionCount,
}: {
  missedCount: number;
  firstMissed: { label: string; planned: number | null } | null;
  revisionCount: number;
}) {
  return (
    <div className="border-warning-100 bg-warning-50/60 space-y-1.5 rounded-md border px-4 py-3">
      {missedCount > 0 && (
        <p className="text-ink-800 text-[13px]">
          <span className="tnum font-medium">{missedCount}</span> planned{" "}
          {missedCount === 1 ? "block was" : "blocks were"} never started
          {firstMissed && (
            <span className="text-ink-600">
              {" "}
              — earliest {firstMissed.label}
              {firstMissed.planned ? ` (${formatMinutes(firstMissed.planned)})` : ""}
            </span>
          )}
          . Reschedule or let them go.
        </p>
      )}
      {revisionCount > 0 && (
        <p className="text-ink-800 text-[13px]">
          <span className="tnum font-medium">{revisionCount}</span>{" "}
          {revisionCount === 1 ? "topic needs" : "topics need"} revision.
        </p>
      )}
    </div>
  );
}
