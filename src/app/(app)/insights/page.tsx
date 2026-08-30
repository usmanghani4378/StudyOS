import type { Metadata } from "next";

import { DeferredView } from "@/components/common/deferred-view";
import { PageHeader } from "@/components/shell/page-header";
import { insightsNav } from "@/lib/navigation";

export const metadata: Metadata = {
  title: insightsNav.label,
};

export default function InsightsPage() {
  return (
    <div className="mx-auto w-full max-w-[960px] px-8 py-10">
      <PageHeader item={insightsNav} />
      <DeferredView
        phase="Phase 6"
        purpose="Insights converts recorded work into answers: where time actually went, which topics are weak, and whether goals are on pace. Numbers that inform a decision, nothing else."
        scope={[
          "Time distribution by subject and topic",
          "Coverage and mastery against the syllabus",
          "Accuracy trends from practice attempts",
          "Goal pacing: planned versus actual",
        ]}
        questions={["What am I weak at?", "Am I on track for my goal?"]}
      />
    </div>
  );
}
