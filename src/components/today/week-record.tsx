import { formatDurationMs } from "@/lib/dates";
import { cn } from "@/lib/utils";

export interface WeekDay {
  /** "Mon" … "Sun" */
  label: string;
  ms: number;
  isToday: boolean;
  isFuture: boolean;
}

/**
 * The week as a study record: seven ledger lines — day, a proportional
 * hairline mark, the honest duration. No chart, no bars, no color theater;
 * today is named, future days are open.
 */
export function WeekRecord({ days, weekMs }: { days: WeekDay[]; weekMs: number }) {
  const max = Math.max(1, ...days.map((day) => day.ms));
  const hasWeek = weekMs > 0;

  return (
    <section className="section-rule pt-5">
      <div className="mb-1 flex items-baseline justify-between gap-4">
        <h2 className="section-label">This week</h2>
        <p className="num text-ink-900 text-[13px] font-medium">
          {weekMs === 0 ? "0 m" : formatDurationMs(weekMs)}
        </p>
      </div>

      {!hasWeek ? (
        <p className="text-ink-500 text-[13px] leading-6">
          No study recorded yet this week. A line appears for each day as sessions finish.
        </p>
      ) : (
        <ul>
          {days.map((day) => (
            <li
              key={day.label}
              className="border-rule flex items-baseline gap-3 border-b py-1.5 last:border-b-0"
            >
              <span
                className={cn(
                  "text-2xs w-8",
                  day.isToday ? "text-accent-700 font-medium" : "text-ink-500",
                )}
              >
                {day.label}
              </span>

              <span aria-hidden className="bg-rule mt-1 h-[2px] min-w-0 flex-1">
                <span
                  className={cn(
                    "block h-full",
                    day.isToday ? "bg-ink-950" : "bg-ink-800",
                    day.ms === 0 && "bg-transparent",
                  )}
                  style={{ width: `${Math.max(day.ms > 0 ? 2 : 0, (day.ms / max) * 100)}%` }}
                />
              </span>

              <span
                className={cn(
                  "num w-20 text-right text-xs",
                  day.isFuture ? "text-ink-300" : day.ms === 0 ? "text-ink-400" : "text-ink-700",
                )}
              >
                {day.isFuture ? "—" : day.ms === 0 ? "0 m" : formatDurationMs(day.ms)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
