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
    <section className="section-rule pt-5">
      <div className="flex items-baseline justify-between gap-4">
        <p className="section-label">Not built yet — {phase}</p>
      </div>

      <p className="text-ink-800 mt-3 max-w-[64ch] text-base leading-7">{purpose}</p>

      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <div>
          <h3 className="section-label mb-2.5">In scope</h3>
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
          <h3 className="section-label mb-2.5">Answers</h3>
          <ul className="space-y-2">
            {questions.map((question) => (
              <li key={question} className="text-ink-700 flex gap-2.5 text-[13px] leading-5">
                <span aria-hidden className="bg-ink-400 mt-[8px] size-[3px] shrink-0" />
                {question}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <p className="num text-ink-500 section-rule mt-6 pt-4 text-xs">
        Specification: docs/roadmap.md — {phase}
      </p>
    </section>
  );
}
