import type { TodayOverview } from "@/lib/services/sessions";
import { formatDurationMs } from "@/lib/dates";
import { cn } from "@/lib/utils";

/**
 * Compact study-time representation: this week's total plus one horizontal
 * bar per subject, proportional and single-hued. No donut, no dashboard —
 * a reading, not a chart.
 */
export function StudyTimeSummary({
  weekMs,
  bySubject,
}: {
  weekMs: number;
  bySubject: TodayOverview["bySubject"];
}) {
  const max = Math.max(1, ...bySubject.map((entry) => entry.ms));

  return (
    <section>
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-2xs text-ink-500 font-medium tracking-[0.08em] uppercase">This week</h2>
        <p className="tnum text-ink-900 text-[13px] font-medium">{formatDurationMs(weekMs)}</p>
      </div>

      {bySubject.length === 0 ? (
        <p className="text-ink-500 text-[13px] leading-6">
          No study sessions yet this week. Totals appear here as soon as one is finished.
        </p>
      ) : (
        <ul className="space-y-2.5">
          {bySubject.map((entry) => (
            <li key={entry.subject.id}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-ink-800 truncate text-[13px]">
                  <span className="text-2xs text-ink-500 font-mono tracking-wide uppercase">
                    {entry.subject.code}
                  </span>{" "}
                  {entry.subject.title}
                </span>
                <span className="tnum text-ink-600 shrink-0 text-xs">
                  {formatDurationMs(entry.ms)}
                </span>
              </div>
              <span
                aria-hidden
                className="bg-ink-100 mt-1 block h-[3px] overflow-hidden rounded-sm"
              >
                <span
                  className={cn("block h-full")}
                  style={{
                    width: `${Math.max(2, (entry.ms / max) * 100)}%`,
                    backgroundColor: `var(--color-subject-${entry.subject.accent})`,
                  }}
                />
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
