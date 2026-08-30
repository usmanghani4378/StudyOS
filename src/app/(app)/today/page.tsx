import type { Metadata } from "next";

import { DeferredView } from "@/components/common/deferred-view";
import { PageHeader } from "@/components/shell/page-header";
import { todayNav } from "@/lib/navigation";

export const metadata: Metadata = {
  title: todayNav.label,
};

export default function TodayPage() {
  return (
    <div className="mx-auto w-full max-w-[960px] px-8 py-10">
      <PageHeader item={todayNav} />
      <DeferredView
        phase="Phase 3"
        purpose="Today is the operating surface of StudyOS: a single ordered list of what to do now, assembled from the plan, the review queue, and practice priorities — never a motivational feed."
        scope={[
          "Today's tasks, ordered by priority and deadline",
          "Active session controls: start, pause, and stop with a live timer",
          "Review items falling due today",
          "Practice recommended for weak topics",
          "Time studied today against the day's target",
        ]}
        questions={["What should I do right now?", "What have I actually completed?"]}
      />
    </div>
  );
}
