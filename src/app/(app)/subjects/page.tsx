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
        <div className="border-rule bg-paper-raised rounded-md border px-6 py-6">
          <h2 className="text-ink-950 text-sm font-semibold">Select a subject</h2>
          <p className="text-ink-600 mt-1.5 max-w-[52ch] text-[13px] leading-6">
            The workspace opens a subject&apos;s syllabus as a living outline: units, topics, and
            subtopics with progress marked as you cover them.
          </p>
        </div>
      ) : (
        <div className="border-rule bg-paper-raised rounded-md border px-6 py-10">
          <h2 className="text-ink-950 text-sm font-semibold">Start with one subject</h2>
          <ol className="mt-4 space-y-3">
            {[
              "Create a subject — its code and title, e.g. PHYS-201 Thermal Physics.",
              "Add units: the chapters or modules the syllabus is divided into.",
              "Break units into topics; add subtopics where a topic is large.",
            ].map((step, index) => (
              <li key={step} className="text-ink-700 flex gap-3 text-[13px] leading-6">
                <span className="tnum text-2xs text-ink-400 mt-px font-mono">
                  {String(index + 1).padStart(2, "0")}
                </span>
                {step}
              </li>
            ))}
          </ol>
          <p className="border-ink-100 text-ink-600 mt-5 border-t pt-4 text-[13px] leading-6">
            Use <span className="text-ink-800 font-medium">Add subject</span> in the left pane to
            begin.
          </p>
        </div>
      )}
    </div>
  );
}
