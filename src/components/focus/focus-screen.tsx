"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Pause, Play } from "lucide-react";

import { SessionCompletion } from "@/components/focus/session-completion";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { cancelSessionAction, pauseSessionAction, resumeSessionAction } from "@/lib/actions/study";
import { formatMinutes } from "@/lib/dates";
import type { SessionView } from "@/lib/services/sessions";
import { useAction } from "@/lib/use-action";
import { formatClockMs, useElapsed } from "@/components/study/use-elapsed";
import { cn } from "@/lib/utils";

/**
 * Focus Mode is a study room, not a page: one subject, one objective, one
 * clock. The clock is the largest figure in the product; everything else
 * is secondary text on paper. Space pauses/resumes; Finish opens the
 * completion reflection in place. The timer is server truth — this view
 * only displays it (useElapsed → elapsedMsOf), so refreshes and throttling
 * cannot corrupt it.
 */
export function FocusScreen({ view }: { view: SessionView }) {
  const router = useRouter();
  const [completing, setCompleting] = useState(false);
  const [confirmingCancel, setConfirmingCancel] = useState(false);

  const pause = useAction(pauseSessionAction);
  const resume = useAction(resumeSessionAction);
  const cancel = useAction(cancelSessionAction);

  const isPaused = view.session.status === "paused";
  const elapsed = useElapsed(view.session);
  const planned = view.session.plannedMinutes;
  const plannedMs = planned !== null ? planned * 60_000 : 0;
  const plannedRatio = plannedMs > 0 ? Math.min(1, elapsed / plannedMs) : 0;

  // Space toggles pause — the one shortcut Focus Mode needs.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.code !== "Space" || completing) return;
      // Ctrl/Cmd/Alt+Space belongs to the OS and IMEs (e.g. input-source
      // switching) — never to us.
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(target.tagName)) return;
      event.preventDefault();
      if (isPaused) {
        void resume.run(view.session.id);
      } else {
        void pause.run(view.session.id);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isPaused, completing, pause, resume, view.session.id]);

  async function handleCancel() {
    const result = await cancel.run(view.session.id);
    setConfirmingCancel(false);
    if (result.ok) router.push("/today");
  }

  if (completing) {
    return (
      <main className="bg-paper flex h-dvh flex-col">
        <RoomLabel />
        <SessionCompletion view={view} elapsedMs={elapsed} onDone={() => router.push("/today")} />
      </main>
    );
  }

  return (
    <main className="bg-paper flex h-dvh flex-col">
      <RoomLabel />

      <div className="flex flex-1 flex-col items-center justify-center px-6 pb-20 sm:px-8">
        <div className="animate-fade-in w-full max-w-[560px] text-center">
          {/* What is being studied */}
          <p className="num text-ink-500 text-xs tracking-wide">
            {view.subject?.code ?? "STUDY"}
            {view.subject && <span className="text-ink-400"> · {view.subject.title}</span>}
          </p>
          <h1 className="text-ink-950 mt-3 text-2xl font-medium tracking-tight">
            {view.topic?.title ?? "General study"}
          </h1>
          {view.session.objective ? (
            <p className="text-ink-600 mx-auto mt-3 max-w-[46ch] text-sm leading-6">
              {view.session.objective}
            </p>
          ) : (
            view.subject && <p className="text-ink-500 mt-2 text-xs">{view.subject.title}</p>
          )}
          {view.task && (
            <p className="text-ink-500 mt-2 text-xs">
              For task — <span className="text-ink-700">{view.task.title}</span>
            </p>
          )}

          {/* The instrument */}
          <p
            aria-live="polite"
            className={cn(
              "mt-14 flex items-center justify-center gap-2 text-xs transition-colors",
              isPaused ? "text-ink-500" : "text-ink-600",
            )}
          >
            <span
              aria-hidden
              className={cn(
                "status-dot transition-colors",
                isPaused ? "bg-warning-600" : "bg-success-600",
              )}
            />
            {isPaused ? "Paused" : "Studying"}
          </p>

          <p
            className={cn(
              "num text-[clamp(64px,17vw,96px)] leading-none font-light tracking-tight transition-colors xl:text-[112px]",
              isPaused ? "text-ink-600" : "text-ink-950",
            )}
            aria-label={`Elapsed ${formatClockMs(elapsed)}`}
            role="timer"
          >
            {formatClockMs(elapsed)}
          </p>

          {/* Planned duration — a restrained ruler, never a bar */}
          {planned !== null ? (
            <div className="mt-7">
              <p className="num text-ink-500 text-xs">{formatMinutes(planned)} planned</p>
              <span
                aria-hidden
                className="bg-rule mx-auto mt-3 block h-[2px] w-full max-w-[300px] overflow-hidden"
              >
                <span
                  className="bg-ink-900 block h-full transition-[width] duration-1000 ease-linear"
                  style={{ width: `${plannedRatio * 100}%` }}
                />
              </span>
            </div>
          ) : (
            <p className="text-ink-500 mt-7 text-xs">Free session</p>
          )}

          {/* Controls */}
          <div aria-hidden className="border-rule mx-auto mt-14 w-full max-w-[300px] border-t" />
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            <Button
              size="sm"
              aria-keyshortcuts="Space"
              onClick={() =>
                void (isPaused ? resume.run(view.session.id) : pause.run(view.session.id))
              }
              loading={pause.pending || resume.pending}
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
            <Button size="sm" variant="accent" onClick={() => setCompleting(true)}>
              Finish session
            </Button>
          </div>
        </div>
      </div>

      <div className="pb-6 text-center">
        <button
          type="button"
          onClick={() => setConfirmingCancel(true)}
          className="text-2xs text-ink-400 decoration-ink-300 hover:text-danger-700 underline underline-offset-4"
        >
          Cancel this session
        </button>
        <p className="text-2xs text-ink-400 mt-2">
          Space pauses and resumes. The timer keeps real time even if you leave this page.
        </p>
      </div>

      <ConfirmDialog
        open={confirmingCancel}
        onOpenChange={setConfirmingCancel}
        title="Cancel this session?"
        body="The time studied so far will be discarded — a cancelled session does not count toward any totals."
        confirmLabel="Cancel session"
        pending={cancel.pending}
        onConfirm={() => void handleCancel()}
      />
    </main>
  );
}

/** The room's label — quiet, top-left, nothing more. */
function RoomLabel() {
  return (
    <header className="flex items-baseline justify-between px-6 pt-5 sm:px-8">
      <p className="text-ink-400 text-xs font-medium">Focus</p>
    </header>
  );
}
