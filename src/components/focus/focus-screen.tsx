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
 * Focus Mode: a deliberately bare environment. Subject, topic, objective,
 * the elapsed clock in strong tabular type, and the three controls nothing
 * more. Space pauses/resumes. Finishing swaps to the completion panel
 * in place — no navigation while the student reflects.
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

  // Space toggles pause — the one shortcut Focus Mode needs.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.code !== "Space" || completing) return;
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

  return (
    <main className="bg-ink-25 flex h-dvh flex-col">
      {completing ? (
        <SessionCompletion view={view} elapsedMs={elapsed} onDone={() => router.push("/today")} />
      ) : (
        <>
          <div className="flex flex-1 flex-col items-center justify-center px-8">
            <div className="w-full max-w-[520px] text-center">
              {view.subject && (
                <p className="text-2xs text-ink-500 font-mono tracking-[0.12em] uppercase">
                  {view.subject.code}
                </p>
              )}
              {view.topic && <p className="text-ink-800 mt-2 text-sm">{view.topic.title}</p>}
              {view.session.objective ? (
                <p className="text-ink-600 mx-auto mt-1.5 max-w-[44ch] text-[13px] leading-6">
                  {view.session.objective}
                </p>
              ) : (
                <p className="text-ink-400 mt-1.5 text-[13px]">{view.subject?.title}</p>
              )}

              <p
                className={cn(
                  "tnum text-ink-950 mt-10 font-mono text-[64px] leading-none font-light tracking-tight",
                  isPaused && "text-ink-600",
                )}
                aria-label={`Elapsed ${formatClockMs(elapsed)}`}
              >
                {formatClockMs(elapsed)}
              </p>

              <div className="text-2xs text-ink-500 mt-4 flex items-center justify-center gap-3">
                {planned !== null && <span className="tnum">{formatMinutes(planned)} planned</span>}
                {planned !== null && <span aria-hidden>·</span>}
                <span className={cn(isPaused && "text-warning-700")}>
                  {isPaused ? "Paused" : "Studying"}
                </span>
              </div>

              <div className="mt-12 flex items-center justify-center gap-2.5">
                <Button
                  size="sm"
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
                <Button size="sm" variant="primary" onClick={() => setCompleting(true)}>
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
        </>
      )}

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
