import { Panel } from "@/components/ui/panel";

/**
 * DeferredView — the honest placeholder for areas whose product phase has
 * not started. It states the area's purpose, the scope it will ship with,
 * and the core questions it answers, then points at the roadmap. No fake
 * data, no empty charts, no decoration.
 */
export function DeferredView({
  phase,
  purpose,
  scope,
  questions,
}: {
  /** Roadmap phase that will deliver this area (e.g. "Phase 4"). */
  phase: string;
  /** What this area is for, in one or two sentences. */
  purpose: string;
  /** Capabilities the area will ship with. */
  scope: readonly string[];
  /** Core product questions this area answers. */
  questions: readonly string[];
}) {
  return (
    <Panel className="p-6">
      <div className="flex items-baseline justify-between gap-4">
        <p className="text-2xs text-ink-500 font-medium tracking-[0.08em] uppercase">
          Not built yet
        </p>
        <p className="text-2xs text-ink-500 font-mono">{phase}</p>
      </div>

      <p className="text-ink-800 mt-3 max-w-[64ch] text-base leading-7">{purpose}</p>

      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <div>
          <h3 className="text-2xs text-ink-500 mb-2.5 font-medium tracking-[0.08em] uppercase">
            In scope
          </h3>
          <ul className="space-y-2">
            {scope.map((entry) => (
              <li key={entry} className="text-ink-700 flex gap-2.5 text-[13px] leading-5">
                <span aria-hidden className="bg-ink-400 mt-[8px] size-[3px] shrink-0" />
                {entry}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="text-2xs text-ink-500 mb-2.5 font-medium tracking-[0.08em] uppercase">
            Answers
          </h3>
          <ul className="space-y-2">
            {questions.map((question) => (
              <li key={question} className="text-ink-700 flex gap-2.5 text-[13px] leading-5">
                <span aria-hidden className="bg-accent-400 mt-[8px] size-[3px] shrink-0" />
                {question}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <p className="border-ink-100 text-2xs text-ink-500 mt-6 border-t pt-4 font-mono">
        Specification: docs/roadmap.md — {phase}
      </p>
    </Panel>
  );
}
