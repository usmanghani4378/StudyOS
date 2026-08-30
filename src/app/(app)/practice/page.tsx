import type { Metadata } from "next";

import { DeferredView } from "@/components/common/deferred-view";
import { PageHeader } from "@/components/shell/page-header";
import { practiceNav } from "@/lib/navigation";

export const metadata: Metadata = {
  title: practiceNav.label,
};

export default function PracticePage() {
  return (
    <div className="mx-auto w-full max-w-[960px] px-8 py-10">
      <PageHeader item={practiceNav} />
      <DeferredView
        phase="Phase 4"
        purpose="Practice records scored attempts against topics — question sets, past papers, timed blocks — so weakness is measured from evidence rather than feeling."
        scope={[
          "Question sets and past papers as practice sources",
          "Scored attempts recorded per topic",
          "Accuracy and timing per topic and subject",
          "Weak-topic surfacing from attempt history",
        ]}
        questions={["What am I weak at?"]}
      />
    </div>
  );
}
