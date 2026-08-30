import type { Metadata } from "next";

import { DeferredView } from "@/components/common/deferred-view";
import { PageHeader } from "@/components/shell/page-header";
import { reviewNav } from "@/lib/navigation";

export const metadata: Metadata = {
  title: reviewNav.label,
};

export default function ReviewPage() {
  return (
    <div className="mx-auto w-full max-w-[960px] px-8 py-10">
      <PageHeader item={reviewNav} />
      <DeferredView
        phase="Phase 5"
        purpose="Review resurfaces topics on a schedule set by recall performance, using a simplified SM-2 algorithm. Revision is queued by evidence of forgetting, not by guesswork."
        scope={[
          "Due queue ordered by urgency and subject weight",
          "Recall grading per review session",
          "Interval scheduling with lapse handling",
          "Review history per topic",
        ]}
        questions={["What needs revision?"]}
      />
    </div>
  );
}
