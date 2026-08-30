import type { Metadata } from "next";

import { PlannerView } from "@/components/planner/planner-view";
import { dayKey, parseDayKey } from "@/lib/dates";
import { readDayBlocks, readWeekPlannedMinutes } from "@/lib/services/sessions";
import { readTasksForDay } from "@/lib/services/tasks";
import { planNav } from "@/lib/navigation";

export const metadata: Metadata = {
  title: planNav.label,
};

/**
 * The planner route. Date lives in the URL (?date=yyyy-mm-dd) so a planned
 * day is shareable and the back button works the way students expect.
 */
export default async function PlanPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const params = await searchParams;
  const day = (params.date ? parseDayKey(params.date) : null) ?? new Date();

  const blocks = readDayBlocks(day);
  const weekMinutes = readWeekPlannedMinutes(day);
  const tasks = readTasksForDay(day);

  return (
    <PlannerView
      day={day}
      blocks={blocks}
      weekMinutes={weekMinutes}
      tasks={tasks}
      todayKey={dayKey(new Date())}
      now={new Date()}
    />
  );
}
