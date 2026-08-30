import type { Metadata } from "next";

import { PageHeader } from "@/components/shell/page-header";
import { listSubjectsWithProgress } from "@/lib/services/subjects";
import { subjectsNav } from "@/lib/navigation";

export const metadata: Metadata = {
  title: subjectsNav.label,
};

/**
 * The Subjects index right pane. With a selection it is replaced by the
 * workspace route; without one it either guides the first run or explains
 * what the workspace holds. Honest in both states — no empty furniture.
 */
export default function SubjectsPage() {
  const { active, archived } = listSubjectsWithProgress();
  const hasSubjects = active.length + archived.length > 0;

  return (
    <div className="mx-auto w-full max-w-[720px] px-10 py-10">
      <PageHeader item={subjectsNav} />

      {hasSubjects ? (
        <div>
          <h2 className="text-ink-950 text-base font-medium">Select a subject</h2>
          <p className="text-ink-600 mt-2 max-w-[52ch] text-sm leading-7">
            The workspace opens a subject&apos;s syllabus as a living outline: units, topics, and
            subtopics with progress marked as you cover them.
          </p>
        </div>
      ) : (
        <div>
          <h2 className="text-ink-950 text-base font-medium">Start with one subject</h2>
          <ol className="mt-4 space-y-2.5">
            {[
              "Create a subject — its code and title, e.g. PHYS-201 Thermal Physics.",
              "Add units: the chapters or modules the syllabus is divided into.",
              "Break units into topics; add subtopics where a topic is large.",
            ].map((step, index) => (
              <li key={step} className="text-ink-700 flex gap-3 text-sm leading-7">
                <span className="num text-ink-400 mt-px text-xs">
                  {String(index + 1).padStart(2, "0")}
                </span>
                {step}
              </li>
            ))}
          </ol>
          <p className="section-rule text-ink-600 mt-6 pt-4 text-sm leading-7">
            Use <span className="text-ink-900 font-medium">Add subject</span> in the index to begin.
          </p>
        </div>
      )}
    </div>
  );
}
