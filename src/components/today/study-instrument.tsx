"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Pause, Play } from "lucide-react";

import { pauseSessionAction, resumeSessionAction } from "@/lib/actions/study";
import { useStudyLauncher } from "@/components/study/study-launcher";
import { Button } from "@/components/ui/button";
import type { BlockView, SessionView } from "@/lib/services/sessions";
import { useAction } from "@/lib/use-action";
import { formatClockMs, useElapsed } from "@/components/study/use-elapsed";
import { accentText } from "@/components/study/accents";
import { formatClock, formatMinutes } from "@/lib/dates";
import { cn } from "@/lib/utils";

/**
 * The one dominant instrument on Today. While a session runs, this module
 * owns the page: identity of the study, a large live clock, the planned
 * duration it is measured against, and the two controls that matter —
 * pause and the route to Focus. When idle, it is a calm, unboxed
 * invitation: what to do next and the single primary action.
 */
export function StudyInstrument({
  view,
  nextBlock,
}: {
  view: SessionView | null;
  nextBlock: BlockView | null;
}) {
  if (view) {
    return <RunningInstrument view={view} />;
  }
  return <ReadyToStudy nextBlock={nextBlock} />;
}

function RunningInstrument({ view }: { view: SessionView }) {
  const pause = useAction(pauseSessionAction);
  const resume = useAction(resumeSessionAction);
  const elapsed = useElapsed(view.session);
  const isPaused = view.session.status === "paused";
  const planned = view.session.plannedMinutes;
  const plannedMs = planned !== null ? planned * 60_000 : 0;
  const plannedRatio = plannedMs > 0 ? Math.min(1, elapsed / plannedMs) : 0;

  return (
    <section
      aria-label="Running session"
      className="border-rule bg-paper-raised animate-fade-in rounded-md border px-6 py-6 md:px-8"
    >
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <p className="section-label flex items-center gap-2">
            <span
              aria-hidden
              className={cn(
                "status-dot transition-colors",
                isPaused ? "bg-warning-600" : "bg-success-600",
              )}
            />
            {isPaused ? "Paused" : "Studying now"}
          </p>

          <p
            className={cn(
              "num mt-3 text-sm font-medium tracking-wide uppercase",
              accentText(view.subject?.accent),
            )}
          >
            {view.subject?.code ?? "STUDY"}
          </p>
          <h2 className="text-ink-950 mt-0.5 truncate text-lg font-medium">
            {view.topic?.title ?? "General study"}
          </h2>
          {view.session.objective && (
            <p className="text-ink-600 mt-1.5 max-w-[52ch] text-sm leading-6">
              {view.session.objective}
            </p>
          )}
          {view.task && (
            <p className="text-ink-500 mt-1 text-xs">
              For task — <span className="text-ink-700">{view.task.title}</span>
            </p>
          )}
        </div>

        {planned !== null ? (
          // Planned session: the clock sits inside a flat progress ring that
          // interpolates with the 1s tick (measurement is ink, not accent).
          <ProgressRing progress={plannedRatio} className="shrink-0">
            <p
              aria-label={`Elapsed ${formatClockMs(elapsed)}`}
              className={cn(
                "num text-2xl font-light tracking-tight transition-colors",
                isPaused ? "text-ink-500" : "text-ink-950",
              )}
            >
              {formatClockMs(elapsed)}
            </p>
            <p className="num text-ink-500 text-2xs mt-1">of {formatMinutes(planned)} planned</p>
          </ProgressRing>
        ) : (
          // Free session: no ring — no invented denominator.
          <div className="shrink-0 md:text-right">
            <p
              aria-label={`Elapsed ${formatClockMs(elapsed)}`}
              className={cn(
                "num text-3xl font-light tracking-tight transition-colors",
                isPaused ? "text-ink-500" : "text-ink-950",
              )}
            >
              {formatClockMs(elapsed)}
            </p>
          </div>
        )}
      </div>

      <div className="border-rule mt-6 flex items-center gap-2 border-t pt-4">
        <Button
          size="sm"
          loading={pause.pending || resume.pending}
          onClick={() => void (isPaused ? resume.run(view.session.id) : pause.run(view.session.id))}
        >
          {isPaused ? (
            <>
              <Play size={14} aria-hidden /> Resume
            </>
          ) : (
            <>
              <Pause size={14} aria-hidden /> Pause
            </>
          )}
        </Button>
        <Link
          href="/focus"
          className="text-accent-700 hover:text-accent-800 ml-1 inline-flex h-8 items-center gap-1 rounded-xs px-2 text-[13px] font-medium transition-colors"
        >
          Open Focus <ArrowRight size={13} aria-hidden />
        </Link>
        {view.subject && (
          <span className="text-ink-500 ml-auto hidden text-xs sm:block">{view.subject.title}</span>
        )}
      </div>
    </section>
  );
}

function ReadyToStudy({ nextBlock }: { nextBlock: BlockView | null }) {
  const launcher = useStudyLauncher();

  return (
    <section
      aria-label="Start studying"
      className="section-rule flex flex-col gap-5 pt-6 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="min-w-0">
        <h2 className="text-ink-950 text-lg font-medium">Ready to study?</h2>
        {nextBlock ? (
          <p className="text-ink-600 mt-1.5 text-sm leading-6">
            Up next <span className="num text-ink-900">{formatClock(nextBlock.scheduledAt)}</span>
            {nextBlock.subject && (
              <>
                {" "}
                · <span className="num text-ink-900 font-medium">{nextBlock.subject.code}</span>
              </>
            )}
            {nextBlock.topic && <> {nextBlock.topic.title}</>}
            {nextBlock.plannedMinutes !== null && (
              <>
                {" "}
                — <span className="num">{formatMinutes(nextBlock.plannedMinutes)}</span> planned
              </>
            )}
          </p>
        ) : (
          <p className="text-ink-600 mt-1.5 max-w-[52ch] text-sm leading-6">
            Nothing scheduled. Start something now, or shape the day in the planner first.
          </p>
        )}
      </div>

      {/* No prefill: a planned block is started from its own row (its Start
          converts the block); this button is the free-start path. */}
      <Button size="sm" variant="primary" className="shrink-0" onClick={() => launcher.open()}>
        <Play size={14} aria-hidden /> Start studying
      </Button>
    </section>
  );
}

/**
 * A flat circular progress ring (Framer Motion): the stroke interpolates
 * toward the new fraction every second — the same 1s linear budget as the
 * Focus ruler — and freezes instantly for reduced-motion users. Track is a
 * hairline rule; the fill is ink. Square line caps keep it strict.
 */
function ProgressRing({
  progress,
  children,
  size = 176,
  className,
}: {
  progress: number;
  children: ReactNode;
  size?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const stroke = 3;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className={cn("relative", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} aria-hidden className="absolute inset-0 -rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--color-rule)"
          strokeWidth={stroke}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--color-ink-900)"
          strokeWidth={stroke}
          strokeLinecap="butt"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: circumference * (1 - progress) }}
          transition={reduce ? { duration: 0 } : { duration: 1, ease: "linear" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {children}
      </div>
    </div>
  );
}
