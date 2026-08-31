"use client";

import { useEffect, useRef, useState } from "react";
import { Volume2 } from "lucide-react";

import { finishSessionAction } from "@/lib/actions/study";
import { Button } from "@/components/ui/button";
import type { SessionDifficulty } from "@/lib/db/schema";
import { formatDurationMs } from "@/lib/dates";
import type { SessionView } from "@/lib/services/sessions";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";

/**
 * The completion flow: quick enough that students use it, specific enough
 * to become evidence. Duration is stated, not entered — the timestamps
 * already know. Everything except saving is optional.
 */
export function SessionCompletion({
  view,
  elapsedMs,
  onDone,
}: {
  view: SessionView;
  elapsedMs: number;
  onDone: () => void;
}) {
  const save = useAction(finishSessionAction);
  const chime = useFinishChime();

  const [notes, setNotes] = useState("");
  const [understanding, setUnderstanding] = useState<number | null>(null);
  const [confidence, setConfidence] = useState<number | null>(null);
  const [difficulty, setDifficulty] = useState<SessionDifficulty | null>(null);
  const [needsRevision, setNeedsRevision] = useState(false);
  const [mistake, setMistake] = useState("");
  const [completeTask, setCompleteTask] = useState(view.task !== null);

  async function handleSave() {
    const result = await save.run({
      id: view.session.id,
      notes: notes.trim() || undefined,
      understanding,
      confidence,
      difficulty,
      needsRevision,
      mistake: mistake.trim() || undefined,
      completeTask: completeTask && view.task !== null,
    });
    if (result.ok) onDone();
  }

  return (
    <div className="animate-fade-in flex flex-1 flex-col items-center justify-center overflow-y-auto px-8 py-10">
      <div className="w-full max-w-[520px]">
        <p className="section-label text-center">Session complete</p>
        <p className="num text-ink-950 mt-3 text-center text-[40px] leading-none font-light tracking-tight">
          {formatDurationMs(elapsedMs)}
          <span className="text-ink-500 mt-2 block text-xs">studied</span>
        </p>
        <p className="text-ink-600 mt-3 text-center text-[13px]">
          <span className="num text-ink-800 text-xs tracking-wide">
            {view.subject?.code ?? "Study"}
          </span>
          {view.topic && <span> · {view.topic.title}</span>}
        </p>

        <div className="mt-8 space-y-5">
          <Field label="What did you accomplish?" hint="Optional">
            <textarea
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              rows={2}
              placeholder="Finished problem set 3.2; derived the first law from the closed-system case."
              aria-label="What did you accomplish"
              className={textInput}
            />
          </Field>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Field label="Understanding">
              <Scale value={understanding} onChange={setUnderstanding} />
            </Field>
            <Field label="Confidence">
              <Scale value={confidence} onChange={setConfidence} />
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Field label="Difficulty">
              <div role="group" aria-label="Difficulty" className="flex gap-1.5">
                {(["easy", "medium", "hard"] as const).map((level) => (
                  <button
                    key={level}
                    type="button"
                    aria-pressed={difficulty === level}
                    onClick={() => setDifficulty(level)}
                    className={cn(
                      "h-8 flex-1 rounded-xs border text-xs capitalize transition-colors",
                      difficulty === level
                        ? "border-accent-600 bg-accent-50 text-accent-800 font-medium"
                        : "border-rule-strong text-ink-700 hover:bg-ink-50 bg-paper-raised",
                    )}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </Field>
            <Field label="Needs revision?">
              <div role="group" aria-label="Needs revision" className="flex gap-1.5">
                {[false, true].map((value) => (
                  <button
                    key={String(value)}
                    type="button"
                    aria-pressed={needsRevision === value}
                    onClick={() => setNeedsRevision(value)}
                    className={cn(
                      "h-8 flex-1 rounded-xs border text-xs transition-colors",
                      needsRevision === value
                        ? "border-accent-600 bg-accent-50 text-accent-800 font-medium"
                        : "border-rule-strong text-ink-700 hover:bg-ink-50 bg-paper-raised",
                    )}
                  >
                    {value ? "Yes" : "No"}
                  </button>
                ))}
              </div>
            </Field>
          </div>

          {needsRevision && (
            <Field label="Mistake or question" hint="Optional">
              <textarea
                value={mistake}
                onChange={(event) => setMistake(event.target.value)}
                rows={2}
                placeholder="Keep getting the sign convention wrong on work done."
                aria-label="Mistake or question"
                className={textInput}
              />
            </Field>
          )}

          {view.task && (
            <label className="border-rule bg-paper-raised flex cursor-pointer items-center gap-2.5 rounded-xs border px-3 py-2.5">
              <input
                type="checkbox"
                checked={completeTask}
                onChange={(event) => setCompleteTask(event.target.checked)}
                className="size-3.5 accent-[var(--color-accent-600)]"
              />
              <span className="text-ink-700 text-[13px]">
                Mark task complete — <span className="text-ink-950">{view.task.title}</span>
              </span>
            </label>
          )}

          {save.error && (
            <p className="text-danger-700 text-xs" role="alert">
              {save.error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-3">
              <p className="text-2xs text-ink-400">Saving records this as permanent evidence.</p>
              <button
                type="button"
                onClick={chime.toggle}
                aria-pressed={chime.enabled}
                className="text-2xs text-ink-500 hover:bg-ink-100 hover:text-ink-900 flex h-7 items-center gap-1.5 rounded-xs px-2 transition-colors"
              >
                <Volume2 size={12} aria-hidden />
                Finish chime · {chime.enabled ? "on" : "off"}
              </button>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="ghost" disabled={save.pending} onClick={onDone}>
                Discard notes
              </Button>
              <Button
                size="sm"
                variant="primary"
                loading={save.pending}
                onClick={() => void handleSave()}
              >
                Save session
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const textInput =
  "w-full resize-y rounded-xs border border-rule-strong bg-paper-raised px-2.5 py-1.5 text-[13px] leading-6 text-ink-900 outline-none placeholder:text-ink-400 focus:border-accent-400";

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <span className="section-label">{label}</span>
        {hint && <span className="text-2xs text-ink-400">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

function Scale({ value, onChange }: { value: number | null; onChange: (next: number) => void }) {
  return (
    <div role="group" aria-label="Rating out of 5" className="flex gap-1.5">
      {[1, 2, 3, 4, 5].map((score) => (
        <button
          key={score}
          type="button"
          aria-label={`Rate ${score} of 5`}
          aria-pressed={value === score}
          onClick={() => onChange(score)}
          className={cn(
            "num h-8 flex-1 rounded-xs border text-xs transition-colors",
            value === score
              ? "border-accent-600 bg-accent-50 text-accent-800 font-medium"
              : "border-rule-strong text-ink-700 hover:bg-ink-50 bg-paper-raised",
          )}
        >
          {score}
        </button>
      ))}
    </div>
  );
}

/*
 * The finish chime: opt-in, persisted locally (no account, no backend
 * field), and synthesized with WebAudio — no audio assets, no libraries.
 * Fade in over 180ms, fade out by 1.25s; two sine partials a fifth apart.
 */
const CHIME_KEY = "studyos.chime";

function playFinishChime() {
  try {
    const Ctx =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    void ctx.resume();
    const t0 = ctx.currentTime + 0.02;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, t0);
    master.gain.exponentialRampToValueAtTime(0.12, t0 + 0.18);
    master.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.25);
    master.connect(ctx.destination);
    for (const frequency of [784, 1174.66]) {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = frequency;
      const oscGain = ctx.createGain();
      oscGain.gain.value = 0.5;
      osc.connect(oscGain).connect(master);
      osc.start(t0);
      osc.stop(t0 + 1.3);
    }
    setTimeout(() => void ctx.close().catch(() => undefined), 1600);
  } catch {
    // Audio unavailable or blocked — the chime is optional by design.
  }
}

function useFinishChime() {
  const [enabled, setEnabled] = useState(false);
  const played = useRef(false);

  useEffect(() => {
    const stored = localStorage.getItem(CHIME_KEY) === "on";
    setEnabled(stored);
    // Fires once, as the completion panel appears — "the block finished".
    if (stored && !played.current) {
      played.current = true;
      playFinishChime();
    }
  }, []);

  function toggle() {
    setEnabled((current) => {
      const next = !current;
      try {
        localStorage.setItem(CHIME_KEY, next ? "on" : "off");
      } catch {
        // Storage unavailable — the choice lasts for this session.
      }
      if (next) playFinishChime(); // preview on enable
      return next;
    });
  }

  return { enabled, toggle };
}
