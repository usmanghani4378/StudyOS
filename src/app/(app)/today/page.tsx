import type { Metadata } from "next";
import Link from "next/link";

import { StudyInstrument } from "@/components/today/study-instrument";
import { TodayHeader } from "@/components/today/today-header";
import { Timetable } from "@/components/today/timetable";
import { TasksPanel } from "@/components/today/tasks-panel";
import { WeekRecord, type WeekDay } from "@/components/today/week-record";
import { getDailyTargetMinutes } from "@/lib/services/settings";
import { readTodayOverview, readWeekDailyMs } from "@/lib/services/sessions";
import { readTodayTasks } from "@/lib/services/tasks";
import { formatClock, formatDurationMs, formatMinutes, isSameDay, weekDays } from "@/lib/dates";
import { accentText } from "@/components/study/accents";
import { todayNav } from "@/lib/navigation";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: todayNav.label,
};

/**
 * Today is a daily ledger, not a dashboard. One question — "what should I
 * do right now?" — answered in strict order: where the day stands (header),
 * the running session as the dominant instrument, what needs attention,
 * the day's timetable, the working lists (tasks, week), and finally the
 * study log. Sections appear only when they have something to say.
 */
export default function TodayPage() {
  const now = new Date();
  const targetMinutes = getDailyTargetMinutes();
  const overview = readTodayOverview(targetMinutes);
  const tasks = readTodayTasks();
  const weekDailyMs = readWeekDailyMs(now);

  const days: WeekDay[] = weekDays(now).map((date, index) => ({
    label: date.toLocaleDateString("en-GB", { weekday: "short" }),
    ms: weekDailyMs[index] ?? 0,
    isToday: isSameDay(date, now),
    isFuture: startKey(date) > startKey(now),
  }));

  const plannedTotal = overview.blocksToday
    .filter((block) => block.status === "planned")
    .reduce((sum, block) => sum + (block.plannedMinutes ?? 0), 0);

  const studiedLog = [...overview.todaySessions].sort(
    (a, b) => (a.session.startedAt?.getTime() ?? 0) - (b.session.startedAt?.getTime() ?? 0),
  );

  return (
    <div className="mx-auto w-full max-w-[880px] px-5 py-10 sm:px-8">
      <TodayHeader studiedMs={overview.todayMs} targetMinutes={targetMinutes} now={now} />

      <div className="mt-8">
        <StudyInstrument view={overview.active} nextBlock={overview.nextBlock} />
      </div>

      {(overview.missedBlocks.length > 0 || overview.revisionDueCount > 0) && (
        <Attention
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

      <section className="section-rule mt-10 pt-5" aria-label="Planned today">
        <div className="mb-1 flex items-baseline justify-between gap-4">
          <h2 className="section-label">Planned today</h2>
          {plannedTotal > 0 && (
            <p className="num text-ink-500 text-xs">{formatMinutes(plannedTotal)} planned</p>
          )}
        </div>
        <Timetable blocks={overview.blocksToday} now={now} />
      </section>

      <div className="mt-10 grid gap-10 lg:grid-cols-2 lg:gap-12">
        <TasksPanel due={tasks.due} undated={tasks.undated} completedToday={tasks.completedToday} />
        <WeekRecord days={days} weekMs={overview.weekMs} />
      </div>

      {studiedLog.length > 0 && (
        <section className="section-rule mt-10 pt-5" aria-label="Studied today">
          <h2 className="section-label mb-1">Studied today</h2>
          <div>
            {studiedLog.map((view) => (
              <div key={view.session.id} className="timetable-row">
                <time>{view.session.startedAt ? formatClock(view.session.startedAt) : "—"}</time>
                <div className="flex min-w-0 items-baseline justify-between gap-4">
                  <p className="text-ink-800 truncate text-[13px]">
                    <span
                      className={cn(
                        "num text-2xs font-medium tracking-wide uppercase",
                        accentText(view.subject?.accent),
                      )}
                    >
                      {view.subject?.code ?? "STUDY"}
                    </span>
                    {view.topic && <span className="ml-2">{view.topic.title}</span>}
                  </p>
                  <p className="num text-ink-600 shrink-0 text-xs">
                    {formatDurationMs(view.elapsedMs)}
                    {view.session.plannedMinutes !== null && (
                      <span className="text-ink-500">
                        {" "}
                        of {formatMinutes(view.session.plannedMinutes)} planned
                      </span>
                    )}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function startKey(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

/**
 * Attention is earned, not reserved: the section exists only when there is
 * something to say, and it states facts — no alarm colors beyond the one
 * warning marker.
 */
function Attention({
  missedCount,
  firstMissed,
  revisionCount,
}: {
  missedCount: number;
  firstMissed: { label: string; planned: number | null } | null;
  revisionCount: number;
}) {
  return (
    <section className="section-rule mt-10 pt-5" aria-label="Needs attention">
      <h2 className="section-label mb-1.5 flex items-center gap-2">
        <span aria-hidden className="bg-warning-600 status-dot" />
        Needs attention
      </h2>
      <ul className="text-ink-800 space-y-1 text-[13px] leading-6">
        {missedCount > 0 && (
          <li>
            <span className="num font-medium">{missedCount}</span> planned{" "}
            {missedCount === 1 ? "block was" : "blocks were"} never started
            {firstMissed && (
              <span className="text-ink-600">
                {" "}
                — earliest {firstMissed.label}
                {firstMissed.planned ? ` (${formatMinutes(firstMissed.planned)})` : ""}
              </span>
            )}
            .{" "}
            <Link
              href="/plan"
              className="text-accent-700 hover:text-accent-800 underline underline-offset-4"
            >
              Open the planner
            </Link>{" "}
            to reschedule, or let them go.
          </li>
        )}
        {revisionCount > 0 && (
          <li>
            <span className="num font-medium">{revisionCount}</span>{" "}
            {revisionCount === 1 ? "topic needs" : "topics need"} revision.
          </li>
        )}
      </ul>
    </section>
  );
}
