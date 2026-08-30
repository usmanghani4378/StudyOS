"use client";

import Link from "next/link";
import { ArrowRight, Pause, Play } from "lucide-react";

import { pauseSessionAction, resumeSessionAction } from "@/lib/actions/study";
import { useStudyLauncher } from "@/components/study/study-launcher";
import { Button } from "@/components/ui/button";
import type { SessionView } from "@/lib/services/sessions";
import { useAction } from "@/lib/use-action";
import { formatClockMs, useElapsed } from "@/components/study/use-elapsed";
import { accentText } from "@/components/study/accents";
import { cn } from "@/lib/utils";

/**
 * The "right now" panel: a live readout of the running session, or the
 * fast path to start one. This is the first thing Today answers.
 */
export function ActiveSessionPanel({
  active,
  nextBlockLabel,
}: {
  active: SessionView | null;
  nextBlockLabel: string | null;
}) {
  if (active) {
    return <RunningSession view={active} />;
  }

  return <IdleSession nextBlockLabel={nextBlockLabel} />;
}

function RunningSession({ view }: { view: SessionView }) {
  const pause = useAction(pauseSessionAction);
  const resume = useAction(resumeSessionAction);
  const elapsed = useElapsed(view.session);
  const isPaused = view.session.status === "paused";

  return (
    <div className="border-rule border-l-accent-600 bg-paper-raised flex items-center justify-between gap-6 rounded-md border border-l-2 px-5 py-4">
      <div className="min-w-0">
        <p className="text-2xs flex items-center gap-2">
          <span
            aria-hidden
            className={cn("size-1.5 rounded-full", isPaused ? "bg-warning-600" : "bg-success-600")}
          />
          <span className="text-ink-500 font-medium tracking-[0.08em] uppercase">
            {isPaused ? "Paused" : "Studying now"}
          </span>
        </p>
        <p className="text-ink-900 mt-1 truncate text-sm">
          <span
            className={cn(
              "text-2xs font-mono tracking-wide uppercase",
              accentText(view.subject?.accent),
            )}
          >
            {view.subject?.code ?? "STUDY"}
          </span>
          {view.topic && <span className="ml-2">{view.topic.title}</span>}
          {view.session.objective && (
            <span className="text-ink-500 ml-2">· {view.session.objective}</span>
          )}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <p
          className={cn(
            "tnum font-mono text-2xl font-light tracking-tight tabular-nums",
            isPaused ? "text-ink-600" : "text-ink-950",
          )}
          aria-label={`Elapsed ${formatClockMs(elapsed)}`}
        >
          {formatClockMs(elapsed)}
        </p>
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
          className="text-accent-700 hover:bg-accent-50 inline-flex h-8 items-center gap-1 rounded-sm px-2 text-[13px] font-medium"
        >
          Focus <ArrowRight size={13} aria-hidden />
        </Link>
      </div>
    </div>
  );
}

function IdleSession({ nextBlockLabel }: { nextBlockLabel: string | null }) {
  return (
    <div className="border-rule bg-paper-raised flex items-center justify-between gap-6 rounded-md border px-5 py-4">
      <div className="min-w-0">
        <p className="text-ink-800 text-[13px]">
          {nextBlockLabel ? (
            <>
              Up next · <span className="text-ink-950">{nextBlockLabel}</span>
            </>
          ) : (
            "Nothing is running."
          )}
        </p>
        <p className="text-2xs text-ink-500 mt-0.5">
          {nextBlockLabel
            ? "Start it now or begin something else."
            : "A session records real study time against a subject and topic."}
        </p>
      </div>
      <StartStudyingButton />
    </div>
  );
}

function StartStudyingButton({
  prefill,
}: {
  prefill?: Parameters<ReturnType<typeof useStudyLauncher>["open"]>[0];
}) {
  const launcher = useStudyLauncher();
  return (
    <Button size="sm" variant="primary" onClick={() => launcher.open(prefill)}>
      <Play size={14} aria-hidden /> Start studying
    </Button>
  );
}
