import type { Metadata } from "next";

import { DeferredView } from "@/components/common/deferred-view";
import { PageHeader } from "@/components/shell/page-header";
import { planNav } from "@/lib/navigation";

export const metadata: Metadata = {
  title: planNav.label,
};

export default function PlanPage() {
  return (
    <div className="mx-auto w-full max-w-[960px] px-8 py-10">
      <PageHeader item={planNav} />
      <DeferredView
        phase="Phase 2"
        purpose="Plan turns a syllabus into scheduled work: semesters, weeks, and concrete tasks tied to topics, so study time is allocated deliberately instead of reactively."
        scope={[
          "Semester dates and enrolled subjects",
          "Task breakdown linked to subjects and topics",
          "Deadline and workload view across the week",
          "Rescheduling when reality diverges from the plan",
          "Goal definition with target dates",
        ]}
        questions={["What should I study?", "Am I on track for my goal?"]}
      />
    </div>
  );
}
