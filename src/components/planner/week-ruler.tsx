"use client";

import Link from "next/link";

import { dayKey as toDayKey, formatMinutes, weekDays } from "@/lib/dates";
import { cn } from "@/lib/utils";

/**
 * The week as one continuous ruler — not seven cards. Each day is a
 * typographic column on a shared hairline: weekday, date, planned minutes,
 * and a 2px proportional mark. The selected day is ink-strong with an
 * accent underline; today carries a small dot. Blue is selection only.
 */
export function WeekRuler({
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
    <nav aria-label="Week" className="mt-8">
      <ol className="grid grid-cols-7 gap-1">
        {days.map((weekDay, index) => {
          const key = toDayKey(weekDay);
          const selected = key === toDayKey(day);
          const isToday = key === todayKey;
          const minutes = weekMinutes[index] ?? 0;

          return (
            <li key={key} className="min-w-0">
              <Link
                href={`/plan?date=${key}`}
                aria-current={selected ? "date" : undefined}
                className={cn(
                  "group border-rule hover:bg-ink-50 relative flex flex-col items-center gap-0.5 rounded-xs border-t px-1 pt-2.5 pb-2 transition-colors",
                  selected ? "bg-paper-raised" : "border-transparent",
                )}
              >
                {/* Selection marker: a 2px accent underline on the rule */}
                <span
                  aria-hidden
                  className={cn(
                    "bg-accent-600 absolute -top-px left-0 h-[2px] w-full",
                    !selected && "hidden",
                  )}
                />

                <span
                  className={cn(
                    "flex items-center gap-1 text-[11px]",
                    selected ? "text-ink-700 font-medium" : "text-ink-500",
                  )}
                >
                  {weekDay.toLocaleDateString("en-GB", { weekday: "short" })}
                  {isToday && <span aria-hidden className="bg-accent-600 size-1 rounded-full" />}
                </span>

                <span
                  className={cn(
                    "num mt-0.5 text-sm",
                    selected ? "text-ink-950 font-medium" : "text-ink-800",
                  )}
                >
                  {weekDay.getDate()}
                </span>

                <span className="num text-ink-500 mt-0.5 hidden text-[11px] sm:block">
                  {minutes > 0 ? formatMinutes(minutes) : "—"}
                </span>

                <span
                  aria-hidden
                  className="bg-rule mt-1.5 h-[2px] w-full max-w-[44px] overflow-hidden"
                >
                  <span
                    className="bg-ink-700 block h-full"
                    style={{
                      width: minutes > 0 ? `${Math.max(8, (minutes / maxMinutes) * 100)}%` : "0%",
                    }}
                  />
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
